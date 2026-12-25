// build-time layout for the topology graphs, one per breakpoint variant: layers sit in aligned columns (rows on
// narrow screens), and nodes are ordered inside a layer to keep edges short and uncrossed. same output on every build

import { DEPTH } from "./iso";
import type { Graph, TopoNode, TopoLink, LinkKind } from "../data/topology";

export const NODE_H = 34;
const ARROW = 3;

export const VARIANTS = [
  { id: "narrow", width: 328, vertical: true, char: 7.2, padX: 14 },
  { id: "mid", width: 720, vertical: false, char: 7.2, padX: 32 },
  { id: "wide", width: 1040, vertical: false, char: 7.8, padX: 42 },
] as const;
export type Variant = (typeof VARIANTS)[number];

type Slot = { x: number; y: number };
export type Placed = TopoNode & Slot & { w: number };
export type LaidOut = {
  id: string;
  W: number;
  H: number;
  nodes: Placed[];
  links: (TopoLink & { d: string; main: boolean })[];
};

// telemetry and deploy edges touch everything, so they'd only add noise to the ordering
const weightOf = (kind: LinkKind) => (kind === "telemetry" || kind === "deploy" ? 0 : 1);
export const isMain = (graph: Graph, l: TopoLink) => graph.main.some(([s, t]) => s === l.source && t === l.target);

export function layout(graph: Graph, v: Variant): LaidOut {
  const layers = Array.from({ length: Math.max(...graph.nodes.map((n) => n.col)) + 1 }, (_, c) =>
    graph.nodes.filter((n) => n.col === c)
  );
  const widthOf = (n: TopoNode) => Math.round(n.label.length * v.char + v.padX);
  const { slots, widths, H } = v.vertical ? rowSlots(layers, widthOf, v.width) : columnSlots(layers, widthOf, v.width);

  const order = arrange(graph, layers, slots, widths, v.vertical);
  const nodes: Placed[] = order.flatMap((layer, c) => layer.map((n, i) => ({ ...n, ...slots[c][i], w: widths[c] })));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const paired = new Set(graph.links.map((l) => `${l.source}>${l.target}`));

  return {
    id: v.id,
    W: v.width,
    H,
    nodes,
    links: graph.links.map((l) => ({
      ...l,
      main: isMain(graph, l),
      d:
        (v.vertical && isMain(graph, l) && aroundBoxes(byId.get(l.source)!, byId.get(l.target)!, nodes, v.width)) ||
        edgePath(byId.get(l.source)!, byId.get(l.target)!, v, paired.has(`${l.target}>${l.source}`)),
    })),
  };
}

// one column per layer, equal gaps between them, nodes spread over the full height
function columnSlots(layers: TopoNode[][], widthOf: (n: TopoNode) => number, W: number) {
  const pad = 8;
  const H = Math.max(...layers.map((l) => l.length), 5) * 68;
  const widths = layers.map((l) => Math.max(...l.map(widthOf)));
  const gap = (W - 2 * pad - widths.reduce((a, b) => a + b, 0)) / (layers.length - 1);
  let left = pad;
  const slots = layers.map((l, c) => {
    const x = Math.round(left + widths[c] / 2);
    left += widths[c] + gap;
    return l.map((_, i) => ({ x, y: Math.round((H * (i + 0.5)) / l.length) }));
  });
  return { slots, widths, H };
}

// layers stack top to bottom, at most three boxes to a row
function rowSlots(layers: TopoNode[][], widthOf: (n: TopoNode) => number, W: number) {
  let y = NODE_H / 2 + 6;
  const slots = layers.map((l) => {
    const rows = Math.ceil(l.length / 3);
    const out: Slot[] = [];
    for (let r = 0, left = l.length; r < rows; r++) {
      const n = Math.ceil(left / (rows - r));
      left -= n;
      for (let i = 0; i < n; i++) out.push({ x: Math.round(((W - DEPTH) * (i + 0.5)) / n), y });
      y += r < rows - 1 ? 62 : 92;
    }
    return out;
  });
  return { slots, widths: layers.map((l) => Math.max(...l.map(widthOf))), H: y - 92 + NODE_H / 2 + DEPTH + 4 };
}

// swaps nodes inside a layer while that makes the drawing cheaper
function arrange(graph: Graph, layers: TopoNode[][], slots: Slot[][], widths: number[], vertical: boolean) {
  const order = layers.map((l) => [...l]);
  const links = graph.links.filter((l) => weightOf(l.kind));
  const cost = () => {
    const at = new Map<string, Slot & { w: number }>();
    order.forEach((l, c) => l.forEach((n, i) => at.set(n.id, { ...slots[c][i], w: widths[c] })));
    const segs = links.map((l) => ({ l, a: at.get(l.source)!, b: at.get(l.target)!, w: isMain(graph, l) ? 3 : 1 }));
    let sum = 0;
    segs.forEach((s, i) => {
      sum += (s.w * Math.hypot(s.a.x - s.b.x, s.a.y - s.b.y)) / 100;
      // in columns, the main path should run as level as it can
      if (!vertical && s.w > 1) sum += Math.abs(s.a.y - s.b.y) / 12;
      for (let j = i + 1; j < segs.length; j++) if (crosses(s.a, s.b, segs[j].a, segs[j].b)) sum += 1;
      for (const [id, n] of at) {
        if (id === s.l.source || id === s.l.target) continue;
        const [p, q] = [{ x: n.x - n.w / 2, y: n.y }, { x: n.x + n.w / 2, y: n.y }];
        if (crosses(s.a, s.b, p, q) || crosses(s.a, s.b, { x: n.x, y: n.y - NODE_H / 2 }, { x: n.x, y: n.y + NODE_H / 2 })) sum += s.w > 1 ? 12 : 1.5;
      }
    });
    return sum;
  };
  let best = cost();
  for (let improved = true; improved; ) {
    improved = false;
    for (const l of order) {
      for (let i = 0; i < l.length; i++) {
        for (let j = i + 1; j < l.length; j++) {
          [l[i], l[j]] = [l[j], l[i]];
          const c = cost();
          if (c < best - 1e-6) {
            best = c;
            improved = true;
          } else [l[i], l[j]] = [l[j], l[i]];
        }
      }
    }
  }
  return order;
}

function crosses(a: Slot, b: Slot, c: Slot, d: Slot) {
  const side = (p: Slot, q: Slot, r: Slot) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

// takes a downward edge through the gaps of every row between its ends, turning only between rows.
// null when no row is in the way
function aroundBoxes(s: Placed, t: Placed, nodes: Placed[], W: number): string | null {
  const ys = [...new Set(nodes.map((n) => n.y))].filter((y) => y > s.y && y < t.y).sort((a, b) => a - b);
  if (!ys.length) return null;
  const clear = 6;
  const xs = [s.x];
  for (const y of ys) {
    const row = nodes.filter((n) => n.y === y).sort((a, b) => a.x - b.x);
    const edges = [0, ...row.flatMap((n) => [n.x - n.w / 2, n.x + n.w / 2 + DEPTH]), W];
    const from = xs[xs.length - 1];
    let best = { x: from, cost: Infinity };
    for (let i = 0; i < edges.length; i += 2) {
      const [lo, hi] = [edges[i] + clear, edges[i + 1] - clear];
      if (lo > hi) continue;
      for (const want of [from, t.x, (lo + hi) / 2]) {
        const x = Math.min(hi, Math.max(lo, want));
        const cost = Math.abs(x - from) + Math.abs(x - t.x);
        if (cost < best.cost - 1e-6) best = { x, cost };
      }
    }
    xs.push(Math.round(best.x));
  }
  xs.push(t.x);

  const rows = [s.y, ...ys, t.y];
  let d = `M${s.x},${s.y + NODE_H / 2}`;
  for (let i = 1; i < xs.length; i++) {
    const [x0, x1, turn] = [xs[i - 1], xs[i], (rows[i - 1] + rows[i]) / 2 - ARROW];
    const r = Math.min(6, Math.abs(x1 - x0) / 2);
    const side = Math.sign(x1 - x0);
    if (side) d += `V${turn - r}Q${x0},${turn} ${x0 + side * r},${turn}H${x1 - side * r}Q${x1},${turn} ${x1},${turn + r}`;
  }
  return `${d}V${t.y - NODE_H / 2 - ARROW}`;
}

// joins the facing sides of two boxes. a pair with edges both ways gets one a little above the other
function edgePath(s: Placed, t: Placed, v: Variant, twoWay: boolean) {
  if (v.vertical) {
    const dir = Math.sign(t.y - s.y);
    if (!dir) {
      const y = s.y + NODE_H / 2;
      return `M${s.x},${y}C${s.x},${y + 24} ${t.x},${y + 24} ${t.x},${y + DEPTH + ARROW}`;
    }
    const o = twoWay ? dir * 7 : 0;
    const [y0, y1] = [s.y + (dir * NODE_H) / 2, t.y - dir * (NODE_H / 2 + ARROW + (dir < 0 ? DEPTH : 0))];
    const my = Math.round((y0 + y1) / 2);
    return `M${s.x + o},${y0}C${s.x + o},${my} ${t.x + o},${my} ${t.x + o},${y1}`;
  }
  const dir = Math.sign(t.x - s.x);
  if (!dir) {
    // around the right side, or the left one in the last column
    const side = s.x + s.w / 2 + 34 > v.width ? -1 : 1;
    const x = s.x + (side * s.w) / 2;
    return `M${x},${s.y}C${x + side * 34},${s.y} ${x + side * 34},${t.y} ${x + side * ARROW + (side > 0 ? DEPTH : 0)},${t.y}`;
  }
  const o = twoWay ? dir * 6 : 0;
  const [x0, x1] = [s.x + (dir * s.w) / 2, t.x - dir * (t.w / 2 + ARROW + (dir < 0 ? DEPTH : 0))];
  const mx = Math.round((x0 + x1) / 2);
  return `M${x0},${s.y + o}C${mx},${s.y + o} ${mx},${t.y + o} ${x1},${t.y + o}`;
}
