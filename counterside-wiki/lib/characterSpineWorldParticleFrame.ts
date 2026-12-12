import type { CharacterSpineEffectPrefabCatalog } from './characterSpineEffectPrefab';
import { characterEffectSpriteFrame, characterEffectWorldMatrix, type CharacterEffectRigBoneGetter } from './characterSpineEffectPose';
import type { CharacterEffectMeshAssets, CharacterEffectFrame } from './characterSpineEffectMesh';
import type { CharacterSpineParticleSimulation, CharacterSpineWorldParticlePlayback } from './characterSpineWorldParticlePlayback';
import type { CharacterFxmFrame } from './characterSpineEffectFxm';
import { characterUiParticlePmaShader, usesCharacterParticleMaskAtlasStreams, usesCharacterParticleMaskMeshStreams, straightMain, characterParticleLegacyRampShader, characterParticleMainShader, characterParticlePmaDisplacedMaskShader, characterParticlePmaMaskShader, characterParticleSubDissolveShader, characterParticleMaskDissolveShader, isCharacterParticleDissolveShader } from './characterSpineEffectShaders';

const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Source-only combined END draw commands using the verified viewer camera basis. */
export function characterSpineWorldParticleFrame(catalog: CharacterSpineEffectPrefabCatalog & CharacterEffectMeshAssets,
  playback: CharacterSpineWorldParticlePlayback, time: number, worldToCamera?: number[],
  rigBone?: CharacterEffectRigBoneGetter, viewWidth?: number): CharacterEffectFrame {
  const pose = playback.snapshot();
  const frame = characterEffectSpriteFrame({ ...catalog, nodes: playback.prefab.source.nodes }, pose, time, undefined, rigBone);
  appendCharacterSpineParticleDraws(catalog, playback, playback.prefab.source.nodes, frame, pose, {}, worldToCamera, viewWidth);
  return worldToCamera ? { ...frame, sortWorldToCamera: worldToCamera } : frame;
}

export function appendCharacterSpineParticleDraws(catalog: CharacterSpineEffectPrefabCatalog & CharacterEffectMeshAssets,
  playback: CharacterSpineParticleSimulation, nodes: CharacterSpineEffectPrefabCatalog['nodes'],
  frame: CharacterEffectFrame, pose: CharacterFxmFrame,
  rootParents: Readonly<Record<string, ArrayLike<number>>>, worldToCamera?: number[], viewWidth?: number) {
  if (!playback.localSpace && !worldToCamera) throw new Error('World particle frame needs the viewer camera');
  const renderers = catalog.otherComponents.filter(row => row.type === 'ParticleSystemRenderer');
  const rendererIds = new Set([...renderers.map(row => row.id), ...nodes.flatMap(row => row.renderers?.map(renderer => renderer.id) ?? [])]);
  const rendererOrder = nodes.flatMap(row => row.componentIds).filter(id => rendererIds.has(id));
  const groups = new Map(catalog.otherComponents.filter(row => row.type === 'SortingGroup' && row.fields.m_Enabled === 1)
    .map(row => [row.nodePath, row]));
  const matrix = characterEffectWorldMatrix(pose, rootParents);
  for (const state of playback.particleStates(worldToCamera, pose, rootParents, viewWidth)) {
    const mesh = state.mesh, node = pose.nodes[state.path];
    if ((!mesh?.positions.length && !state.trail?.positions.length) || !node.activeInHierarchy) continue;
    const component = renderers.find(row => row.nodePath === state.path);
    if (!component) throw new Error('Missing original particle renderer');
    if (!component.fields.m_Enabled) continue;
    const sortingGroups: NonNullable<CharacterEffectFrame['draws'][number]['sortingGroups']> = [];
    for (let parent: string | null = state.path; parent; parent = pose.nodes[parent].parentPath) {
      const group = groups.get(parent);
      if (!group) continue;
      if (group.fields.m_SortAtRoot)
        throw new Error('Particle SortingGroup integration requires original verification');
      sortingGroups.unshift({ path: parent, sortingLayerId: Number(group.fields.m_SortingLayerID),
        sortingOrder: Number(group.fields.m_SortingOrder), depth: matrix(parent)[14], sourceOrder: nodes.findIndex(row => row.path === parent) });
    }
    if (state.trail) {
      const refs = component.references.filter(row => row.field === 'm_Materials[1]' && row.resolved);
      const slots = component.fields.m_Materials;
      const trailOnly = component.fields.m_RenderMode === 5;
      const localBillboard = state.local && component.fields.m_RenderMode === 0 && component.fields.m_RenderAlignment === 2;
      const worldTrail = state.local && state.trailWorldSpace && component.fields.m_RenderMode === 1 && component.fields.m_RenderAlignment === 0;
      const worldBillboard = !state.local && component.fields.m_RenderMode === 0 && component.fields.m_RenderAlignment === 2;
      const worldViewRibbon = state.particleRibbon && !state.local && component.fields.m_RenderMode === 0
        && component.fields.m_RenderAlignment === 0 && component.fields.m_SortMode === 3;
      if ((!trailOnly && !localBillboard && !worldTrail && !worldBillboard && !worldViewRibbon) || refs.length !== 1 || !Array.isArray(slots) || slots.length !== 2
        || (trailOnly && (slots[0]?.m_FileID !== 0 || slots[0]?.m_PathID !== '0')))
        throw new Error('Unverified original particle trail material');
      const materialId = `${refs[0].cab.toLowerCase()}:${refs[0].pathId}`, material = catalog.materials[materialId];
      const texture = material?.textureBindings?._MainTex?.texture;
      const localMaskedSubTrail = localBillboard && material?.shader === 'StudioBside/FX/SB-FX-PMA-Main-Sub-Mask'
        && material.properties._MaskRef === 1 && material.properties._Subblend === 4 && material.properties._SubBlendAlpha === 0
        && ['_UVMain', '_UVSub', '_UVMask'].every(name => material.properties[name] === 0);
      if (!texture || (material?.shader !== 'StudioBside/FX/SB-FX-Main-Mask'
        && !(localBillboard && material?.shader === 'StudioBside/FX/SB-FX-PMA-Main-Mask')
        && !localMaskedSubTrail
        && !(worldBillboard && material?.shader === 'StudioBside/FX/SB-FX-PMA-Main-Dissolve')
        && !(worldViewRibbon && material?.shader === 'StudioBside/FX/SB-FX-PMA-Main-Sub')
        && !(trailOnly && material?.shader === characterParticlePmaMaskShader && material.constantParticleTrailMask)))
        throw new Error('Unsupported original particle trail shader');
      const boundsCenter = [0, 1, 2].map(axis => {
        const values = state.trail!.positions.map(point => localBillboard
          ? point[0] * state.world[axis] + point[1] * state.world[4 + axis] + point[2] * state.world[8 + axis] + state.world[12 + axis]
          : point[axis]);
        return (Math.min(...values) + Math.max(...values)) * .5;
      });
      frame.draws.push({ path: state.path, geometry: '', material: materialId,
        lineGeometry: { ...state.trail, texture }, objectToWorld: localBillboard ? Array.from(state.world) : identity,
        color: [1, 1, 1, 1], flip: [1, 1],
        sortingLayerId: Number(component.fields.m_SortingLayerID), sortingOrder: Number(component.fields.m_SortingOrder),
        boundsCenter, sortingFudge: Number(component.fields.m_SortingFudge), sourceRendererOrder: rendererOrder.indexOf(component.id),
        ...(sortingGroups.length ? { sortingGroups } : {}) });
      if (trailOnly) continue;
    }
    if (!mesh) continue;
    const refs = component.references.filter(row => row.field === 'm_Materials[0]');
    const materials = component.fields.m_Materials;
    // A billboard can carry an empty or populated secondary trail material slot.
    const billboardTrailMaterial = ((component.fields.m_RenderMode === 0 && component.fields.m_RenderAlignment === 2)
      || (state.local && state.trailWorldSpace && component.fields.m_RenderMode === 1 && component.fields.m_RenderAlignment === 0)
      || (state.particleRibbon && !state.local && component.fields.m_RenderMode === 0
        && component.fields.m_RenderAlignment === 0 && component.fields.m_SortMode === 3))
      && state.hasTrail && component.references.some(row => row.field === 'm_Materials[1]' && row.resolved);
    const singleMaterial = Array.isArray(materials) && (materials.length === 1 || (materials.length === 2
      && (billboardTrailMaterial || (materials[1]?.m_FileID === 0 && materials[1]?.m_PathID === '0'))));
    if (refs.length !== 1 || !refs[0].resolved || !singleMaterial)
      throw new Error('Unverified particle material binding');
    const materialId = `${refs[0].cab.toLowerCase()}:${refs[0].pathId}`;
    const material = catalog.materials[materialId];
    const texture = mesh.texture ?? material?.textureBindings?._MainTex?.texture;
    const streamDissolve = isCharacterParticleDissolveShader(material?.shader);
    const legacyRamp = material?.shader === characterParticleLegacyRampShader;
    const displacedMask = material?.shader === characterParticlePmaDisplacedMaskShader;
    const worldMesh = material?.shader === straightMain && component.fields.m_RenderMode === 4
      && component.fields.m_RenderAlignment === 1 && !component.fields.m_UseCustomVertexStreams && !!component.particleMesh;
    const uiParticle = material?.shader === characterUiParticlePmaShader
      && material.properties._ColorMask === 15 && material.properties._StencilComp === 8
      && material.properties._StencilOp === 0 && material.properties._Src === 1 && material.properties._Dst === 10;
    if (!texture || (material?.shader !== 'NKC/NKC_PTC_PMA' && !uiParticle && material?.shader !== characterParticleMainShader
      && !worldMesh && !displacedMask && material?.shader !== characterParticlePmaMaskShader && material?.shader !== characterParticleSubDissolveShader && !streamDissolve && !legacyRamp)
      || ((legacyRamp || (streamDissolve && material?.shader !== characterParticleMaskDissolveShader)) && !mesh.particleData))
      throw new Error('Missing original particle texture/shader streams');
    const fullMask = material && (usesCharacterParticleMaskAtlasStreams(material.shader, material.properties)
      || usesCharacterParticleMaskMeshStreams(material.shader, material.properties));
    if ((displacedMask || fullMask) && (!mesh.particleData || !('particleCustomData' in mesh) || !mesh.particleCustomData))
      throw new Error('Missing original mask particle streams');
    const positions = mesh.positions.map(p => [p.x, p.y, p.z]);
    const world = state.world;
    const localMesh = state.local && !mesh.worldSpace;
    const depths = positions.map(([x, y, z]) => localMesh ? world[2] * x + world[6] * y + world[10] * z + world[14] : z);
    const minimumZ = Math.min(...depths), maximumZ = Math.max(...depths);
    const centerZ = Math.fround(Math.fround(minimumZ + maximumZ) * .5);
    const streamColor = (p: typeof mesh.colors[number]) => [p.r, p.g, p.b, p.a].map(value => Math.fround(value / 255));
    frame.draws.push({ path: state.path, geometry: '', material: materialId,
      particleGeometry: { name: state.path, positions, colors: mesh.colors.map(streamColor),
        uv: mesh.uv0.map(p => [p.x, p.y]), uv1: mesh.uv0.map(p => [p.z, p.w]), indices: mesh.triangles, texture,
        ...(mesh.particleData ? { particleData: mesh.particleData } : {}),
        ...('particleCustomData' in mesh && mesh.particleCustomData ? { particleCustomData: mesh.particleCustomData as number[][] } : {}) },
      objectToWorld: localMesh ? Array.from(world) : identity, color: [1, 1, 1, 1], flip: [1, 1],
      sortingLayerId: Number(component.fields.m_SortingLayerID), sortingOrder: Number(component.fields.m_SortingOrder),
      ...(worldToCamera && !sortingGroups.length ? { sortingFudge: Number(component.fields.m_SortingFudge) } : {}),
      boundsCenter: [0, 0, centerZ],
      ...(sortingGroups.length ? { sortingGroups } : {}),
      sourceRendererOrder: rendererOrder.indexOf(component.id),
    });
  }
}
