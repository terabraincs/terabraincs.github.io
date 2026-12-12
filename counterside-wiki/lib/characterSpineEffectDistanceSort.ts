import { characterEffectQuaternionEuler } from './characterSpineEffectRotation';

export interface CharacterDistanceSortTransform {
  snapshot(node: string): { parent: string | null; localPosition: readonly number[]; worldRotation: readonly number[] };
  hasChanged(node: string): boolean;
  setChanged(node: string, value: boolean): void;
  setPosition(node: string, value: [number, number, number]): void;
}

/** Original NKC_FX_DISTANCE_SORT IL: explicit callbacks on the shared Transform.
 * Automatic component dispatch and destruction remain caller responsibilities.
 */
export class CharacterSpineEffectDistanceSort {
  private enabled: boolean;
  private distance: number;
  private destination: [number, number, number] = [0, 0, 0];
  constructor(private readonly graph: CharacterDistanceSortTransform, private readonly node: string,
    distance: number, enabled: boolean) {
    if (!Number.isFinite(Math.fround(distance))) throw new Error('Original finite DistanceSort distance required');
    graph.snapshot(node); this.distance = Math.fround(distance); this.enabled = enabled;
  }
  setEnabled(value: boolean): void { this.enabled = value; }
  setDistance(value: number): void {
    if (!Number.isFinite(Math.fround(value))) throw new Error('Original finite DistanceSort distance required');
    this.distance = Math.fround(value); this.graph.setChanged(this.node, true);
  }
  setPosition(): void {
    if (!this.enabled) return;
    const pose = this.graph.snapshot(this.node);
    const y = characterEffectQuaternionEuler(pose.worldRotation)[1];
    this.destination = [pose.localPosition[0], pose.localPosition[1], y >= 180 ? Math.fround(-this.distance) : this.distance];
    this.graph.setPosition(this.node, this.destination);
  }
  update(): void {
    if (this.graph.snapshot(this.node).parent === null || !this.graph.hasChanged(this.node)) return;
    this.setPosition(); this.graph.setChanged(this.node, false);
  }
  snapshot() { return { enabled: this.enabled, distance: this.distance, destination: [...this.destination] }; }
}
