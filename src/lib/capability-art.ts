// one small isometric scene per capability, drawn back to front at build time

import type { Capability } from "../data/capabilities";
import { scene } from "./cover-art";

// four services, each holding the same piece of state
function sync() {
  const s = scene();
  for (let i = 0; i < 4; i++) {
    const [x, y] = [i * 104, -i * 104];
    if (i) s.seg([x - 32, y + 104, 17], [x, y + 72, 17], "dash");
    s.box({ x, y, z: 0, w: 72, d: 72, h: 34 });
    s.box({ x: x + 20, y: y + 20, z: 34, w: 32, d: 32, h: 32, accent: true });
  }
  return s;
}

// four kinds of store side by side: documents, rows, a cache, columns. the last one is the pick
function store() {
  const s = scene();
  const at = (i: number) => ({ x: i * 92, y: -i * 92 });
  const a = at(0);
  for (let i = 0; i < 4; i++) s.box({ ...a, z: i * 20, w: 72, d: 72, h: 9 });
  const b = at(1);
  s.box({ ...b, z: 0, w: 72, d: 72, h: 40 });
  for (const k of [18, 36, 54]) {
    s.seg([b.x, b.y + k, 40], [b.x + 72, b.y + k, 40], "line");
    s.seg([b.x + k, b.y, 40], [b.x + k, b.y + 72, 40], "line");
  }
  const c = at(2);
  for (const z of [0, 28, 56]) s.drum(c.x + 36, c.y + 36, z, 38, 22);
  const d = at(3);
  [58, 82, 46, 70].forEach((h, i) => s.box({ x: d.x + i * 19, y: d.y, z: 0, w: 13, d: 72, h, accent: true }));
  return s;
}

// one build, moved up through three environments
function ship() {
  const s = scene();
  const steps = [12, 44, 76];
  steps.forEach((h, i) => s.box({ x: i * 112, y: -i * 112, z: 0, w: 92, d: 92, h }));
  steps.forEach((h, i) => {
    const [x, y] = [i * 112 + 28, -i * 112 + 28];
    // from the right edge of the last build to the left edge of this one
    if (i) s.seg([x - 76, y + 112, steps[i - 1] + 18], [x, y + 36, h + 18], "dash");
    s.box({ x, y, z: h, w: 36, d: 36, h: 36, accent: i === 2 });
  });
  return s;
}

// readings under a threshold, and the one that crosses it
function observe() {
  const s = scene();
  const readings = [30, 42, 34, 50, 40, 56, 46, 122, 60, 44];
  const step = 33;
  const limit = 84;
  s.seg([-12, 36, limit], [readings.length * step - 12, 36 - readings.length * step, limit], "dash");
  readings.forEach((h, i) => s.box({ x: i * step, y: -i * step, z: 0, w: 24, d: 24, h, accent: h > limit }));
  return s;
}

const scenes: Record<Capability["id"], () => ReturnType<typeof scene>> = { sync, store, ship, observe };

export function capabilityArt(id: Capability["id"]) {
  const s = scenes[id]();
  return { shapes: s.shapes, box: s.bounds(3) };
}
