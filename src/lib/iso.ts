// isometric helpers for the line drawings. x runs down-right, y down-left, z up

export type P = [number, number];

export const iso =
  (ox: number, oy: number) =>
  (x: number, y: number, z: number): P => [ox + (x - y) * 0.866, oy + (x + y) * 0.5 - z];

const at = (p: P) => p.map((v) => +v.toFixed(1)).join(",");
export const poly = (pts: P[]) => "M" + pts.map(at).join("L") + "Z";
export const line = (a: P, b: P) => `M${at(a)}L${at(b)}`;
