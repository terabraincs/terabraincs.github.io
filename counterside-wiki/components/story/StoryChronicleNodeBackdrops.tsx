import data from "@/lib/storyChronicleNodeBackdropData.json";

/** Keep the original Image Rect markers; the paint plane draws their meshes. */
export default function StoryChronicleNodeBackdrops({ episodeId, className }: { episodeId: number; className: string }) {
  const node = data.nodes[String(episodeId) as keyof typeof data.nodes];
  if (!node) throw new Error(`Missing original chronicle node ${episodeId}`);
  return <>
    <svg data-story-chronicle-node-mesh-transform="STV-CHR-059" aria-hidden="true" viewBox="0 0 1 1" width="1" height="1"
      style={{ position: "absolute", left: "50%", top: "50%", visibility: "hidden", pointerEvents: "none" }} />
    {node.layers.map(layer => {
    const mesh = data.meshes[layer.kind as keyof typeof data.meshes], width = mesh.rect[2], height = mesh.rect[3];
    return <span key={layer.layer} aria-hidden="true" className={className}
      data-story-chronicle-node-backdrop="STV-CHR-024" data-story-chronicle-node-backdrop-layer={layer.layer}
      data-story-chronicle-node-backdrop-mesh="STV-CHR-059" data-story-chronicle-node-backdrop-kind={layer.kind}
      style={{ left: `calc(50% + ${layer.position[0]}px)`, top: `calc(50% - ${layer.position[1]}px)`, width, height }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, visibility: "hidden", pointerEvents: "none" }} />
    </span>;
  })}
  </>;
}
