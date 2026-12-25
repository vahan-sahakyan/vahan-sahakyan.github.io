// isometric helpers for the line drawings. x runs down-right, y down-left, z up

export type P = [number, number];

export const iso =
  (ox: number, oy: number) =>
  (x: number, y: number, z: number): P => [ox + (x - y) * 0.866, oy + (x + y) * 0.5 - z];

const at = (p: P) => p.map((v) => +v.toFixed(1)).join(",");
export const poly = (pts: P[]) => "M" + pts.map(at).join("L") + "Z";
export const line = (a: P, b: P) => `M${at(a)}L${at(b)}`;

// a flat box with some thickness: its front is a w x h rect around the origin, its sides show DEPTH below and to the right
export const DEPTH = 6;
export function slab(w: number, h: number) {
  const [x, y, d] = [w / 2, h / 2, DEPTH];
  return {
    outline: `M${-x},${-y}H${x}L${x + d},${-y + d}V${y + d}H${-x + d}L${-x},${y}Z`,
    under: `M${-x},${y}H${x}L${x + d},${y + d}H${-x + d}Z`,
    side: `M${x},${-y}L${x + d},${-y + d}V${y + d}L${x},${y}Z`,
  };
}
