// project covers: one isometric scene each, drawn back to front at build time

import type { CaseStudy } from "../data/projects";
import { iso, line, poly, type P } from "./iso";

type Kind = "top" | "left" | "right" | "line" | "dash" | "mark";
export type Shape = { d: string; kind: Kind; accent?: boolean };
type Box = { x: number; y: number; z: number; w: number; d: number; h: number; accent?: boolean; slats?: number };

function scene() {
  const shapes: Shape[] = [];
  const seen: P[] = [];
  const p = (x: number, y: number, z: number) => {
    const q = iso(0, 0)(x, y, z);
    seen.push(q);
    return q;
  };
  type V = [number, number, number];
  const seg = (a: V, b: V, kind: Kind, accent = false) => shapes.push({ d: line(p(...a), p(...b)), kind, accent });
  const face = (pts: V[], kind: Kind, accent = false) => shapes.push({ d: poly(pts.map((v) => p(...v))), kind, accent });

  function box({ x, y, z, w, d, h, accent = false, slats = 0 }: Box) {
    const [X, Y, Z] = [x + w, y + d, z + h];
    face([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], "left", accent);
    face([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], "right", accent);
    face([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], "top", accent);
    for (let i = 1; i < slats; i++) seg([x + (w * i) / slats, Y, z + 4], [x + (w * i) / slats, Y, Z - 4], "line", accent);
    // container doors
    if (slats) seg([X, y + d / 2, z], [X, y + d / 2, Z], "line", accent);
  }

  const viewBox = (pad: number) => {
    const [xs, ys] = [seen.map((q) => q[0]), seen.map((q) => q[1])];
    const [l, t] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
    return [l, t, Math.max(...xs) + pad - l, Math.max(...ys) + pad - t].map(Math.round).join(" ");
  };
  return { shapes, box, seg, face, viewBox };
}

// an append-only log: writers behind it, readers in front, one event copied to each reader
function dsn() {
  const s = scene();
  const [step, len] = [34, 11];
  for (const x of [68, 204]) {
    s.box({ x, y: -118, z: 0, w: 48, d: 48, h: 48 });
    s.seg([x + 24, -70, 0], [x + 24, 0, 0], "dash");
  }
  for (let i = 0; i < len; i++) s.box({ x: i * step, y: 0, z: i === 7 ? 30 : 0, w: step - 6, d: 64, h: 26, accent: i === 7 });
  for (const x of [34, 170, 306]) {
    s.seg([x + 24, 64, 0], [x + 24, 142, 0], "dash");
    s.box({ x: x + 16, y: 94, z: 0, w: 16, d: 16, h: 16, accent: true });
    s.box({ x, y: 142, z: 0, w: 48, d: 48, h: 48 });
  }
  return s;
}

// a container yard, with one shipment cleared and lifted out
function waybill() {
  const s = scene();
  const c = { w: 132, d: 54, h: 54, slats: 11 };
  for (const [x, y, z] of [[0, 0, 0], [0, 0, 54], [140, 0, 0], [280, 0, 0], [0, 62, 0], [140, 62, 0], [280, 62, 0]])
    s.box({ x, y, z, ...c });
  const [x, y, z] = [280, 62, 116];
  for (const [a, b] of [[x, y + c.d], [x + c.w, y + c.d], [x + c.w, y]]) s.seg([a, b, 54], [a, b, z], "dash");
  s.box({ x, y, z, ...c, accent: true });
  return s;
}

// one submission in layers: storage, the event queue, and the code on top with a line under review
function codeInspect() {
  const s = scene();
  const [w, d, h, gap] = [250, 170, 8, 74];
  const posts = (z: number) => {
    for (const [a, b] of [[0, d], [w, d], [w, 0]]) s.seg([a, b, z + h], [a, b, z + gap], "dash");
  };
  s.box({ x: 0, y: 0, z: 0, w, d, h });
  posts(0);
  s.box({ x: 0, y: 0, z: gap, w, d, h });
  posts(gap);
  const top = 2 * gap;
  s.box({ x: 0, y: 0, z: top, w, d, h });
  const z = top + h;
  [[0, 90], [16, 150], [32, 110], [32, 70], [16, 128], [0, 60]].forEach(([indent, len], i) => {
    const y = 24 + i * 24;
    if (i === 2) s.face([[10, y - 11, z], [w - 10, y - 11, z], [w - 10, y + 11, z], [10, y + 11, z]], "mark", true);
    s.seg([22 + indent, y, z], [22 + indent + len, y, z], "line", i === 2);
  });
  s.seg([206, 72, z], [206, 72, z + 34], "dash", true);
  s.box({ x: 184, y: 50, z: z + 34, w: 44, d: 44, h: 14, accent: true });
  return s;
}

const scenes: Record<CaseStudy["id"], () => ReturnType<typeof scene>> = { dsn, waybill, "code-inspect": codeInspect };

export function coverArt(id: CaseStudy["id"]) {
  const s = scenes[id]();
  return { shapes: s.shapes, viewBox: s.viewBox(4) };
}
