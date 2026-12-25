// event-log.ts - simulated redpanda topics under the dsn topology: append at the head, consumer offsets behind,
// lag in between. a poison message retries 3 times with backoff, then goes to the dlq, as in the project.
// each partition has its own consumer, so a retry only holds up the partition it is in

import { visibleLoop, fitCanvas, type Loop } from "./visible-loop";

// [name, color, events per second]. red is left to failures
const TOPICS: [string, string, number][] = [
  ["post", "#3446f0", 1.4],
  ["comment", "#0f8a5f", 1.1],
  ["like", "#e0930f", 2.4],
  ["user", "#2a2a2a", 0.5],
];
const PARTITIONS = 3;
// messages per second, for each partition's consumer
const CONSUME_RATE = 1.5;
const SPIKE = 5;
const POISON = 1 / 120;
const SPEED = 38;
const FONT = '400 12px "Geist Mono", ui-monospace, Menlo, monospace';
const LANE_H = 31;
const LANE_GAP = 11;
const LEFT = 68;
// a topic is one long slab, like the boxes in the diagram above, with a stripe on it for every message,
// at the height of its partition
const SLAB_H = 26;
const SLAB_D = 5;
const STRIPE = 4;
const ROW_H = SLAB_H / PARTITIONS;

type Ev = { t: number; poison: boolean; tries: number; done: boolean };
type Partition = { ev: Ev[]; next: number; budget: number; retryAt: number };
type Lane = { name: string; color: string; rate: number; parts: Partition[] };

export default function mountEventLog(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>(".evlog-canvas")!;
  const stat = root.querySelector<HTMLElement>(".evlog-stat")!;
  const pauseBtn = root.querySelector<HTMLButtonElement>("[data-evlog-action='pause']")!;
  const lanes: Lane[] = TOPICS.map(([name, color, rate]) => ({
    name,
    color,
    rate,
    parts: Array.from({ length: PARTITIONS }, () => ({ ev: [], next: 0, budget: 0, retryAt: 0 })),
  }));
  // the partition of every dead letter
  const dead: number[] = [];
  const totals = { produced: 0, consumed: 0 };
  const colors: Record<string, string> = {};
  let simT = 0;
  let spikeUntil = -1;
  let paused = false;
  let loop: Loop | undefined;

  const readColors = () => {
    const cs = getComputedStyle(root);
    for (const n of ["--ink", "--muted", "--c-dlq"]) colors[n] = cs.getPropertyValue(n).trim();
  };
  readColors();
  const s = fitCanvas(canvas, () => loop?.draw());
  const { ctx } = s;
  const head = () => s.w - 66;
  const xOf = (t: number) => head() - (simT - t) * SPEED;

  function simulate(dt: number) {
    simT += dt;
    const boost = simT < spikeUntil ? SPIKE : 1;
    for (const l of lanes) {
      for (let k = l.rate * boost * dt; k > 0; k -= 1) {
        if (Math.random() >= Math.min(1, k)) continue;
        const p = l.parts[Math.floor(Math.random() * PARTITIONS)];
        p.ev.push({ t: simT, poison: Math.random() < POISON, tries: 0, done: false });
        totals.produced++;
      }
      l.parts.forEach((p, i) => {
        if (!paused) consume(p, i, dt);
        // retention: whatever scrolls out is dropped
        while (p.ev.length && xOf(p.ev[0].t) < LEFT - STRIPE) {
          p.ev.shift();
          p.next = Math.max(0, p.next - 1);
        }
      });
    }
  }

  function consume(p: Partition, index: number, dt: number) {
    p.budget = Math.min(p.budget + CONSUME_RATE * dt, 2);
    while (p.budget >= 1 && p.next < p.ev.length && simT >= p.retryAt) {
      const e = p.ev[p.next];
      p.budget -= 1;
      if (e.poison && e.tries < 3) {
        e.tries++;
        p.retryAt = simT + 0.3 * 2 ** e.tries;
        break;
      }
      if (e.poison) dead.push(index);
      e.done = true;
      p.next++;
      totals.consumed++;
    }
  }

  // a white slab the length of the rail, with its end in the topic's color.
  // ink only on the short edges: that many long parallel ink lines shimmer
  function slab(y: number, x1: number, color: string) {
    const [b, d] = [y + SLAB_H, SLAB_D];
    const parts: [string, string][] = [
      [`M${LEFT},${y}H${x1}V${b}H${LEFT}Z`, "#fff"],
      [`M${LEFT},${b}H${x1}L${x1 + d},${b + d}H${LEFT + d}Z`, "#dcdad3"],
      [`M${x1},${y}L${x1 + d},${y + d}V${b + d}L${x1},${b}Z`, color],
    ];
    for (const [path, fill] of parts) {
      ctx.fillStyle = fill;
      ctx.fill(new Path2D(path));
    }
    ctx.strokeStyle = "#b5b2a8";
    ctx.stroke(new Path2D(`M${LEFT},${y}H${x1}M${LEFT + d},${b + d}H${x1 + d}`));
    ctx.strokeStyle = colors["--ink"];
    ctx.stroke(new Path2D(`M${LEFT},${y}V${b}L${LEFT + d},${b + d}M${x1},${y}L${x1 + d},${y + d}V${b + d}L${x1},${b}Z`));
  }

  function render() {
    const hx = head();
    const red = colors["--c-dlq"];
    ctx.clearRect(0, 0, s.w, s.h);
    ctx.font = FONT;
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1;
    ctx.lineJoin = "round";
    const text = (t: string, x: number, y: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillText(t, x, y + SLAB_H / 2 + 1);
    };
    // stripes stay on the slab's face, inside its outline
    const onFace = (y: number, draw: () => void) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(LEFT + 0.5, y + 0.5, hx - LEFT - 1, SLAB_H - 1);
      ctx.clip();
      draw();
      ctx.restore();
    };
    const stripe = (x: number, y: number, partition: number) =>
      ctx.fillRect(x, y + partition * ROW_H + 1.5, STRIPE, ROW_H - 3);

    lanes.forEach((l, i) => {
      const y = 4.5 + i * (LANE_H + LANE_GAP);
      slab(y, hx, l.color);
      onFace(y, () => {
        l.parts.forEach((p, n) => {
          const waiting = p.ev[p.next];
          // the stretch not consumed yet, tinted, from the consumer's offset to the end
          if (waiting) {
            const x = xOf(waiting.t) - STRIPE - 3;
            const top = y + n * ROW_H;
            ctx.fillStyle = l.color;
            ctx.globalAlpha = 0.14;
            ctx.fillRect(x, top, hx - x, ROW_H);
            ctx.globalAlpha = 1;
            ctx.fillStyle = colors["--ink"];
            ctx.fillRect(x - 1, top, 2, ROW_H);
          }
          for (const e of p.ev) {
            const failing = e.tries > 0 && !e.done;
            ctx.fillStyle = failing ? red : l.color;
            ctx.globalAlpha = failing ? 0.7 + 0.3 * Math.sin(simT * 18) : e.done ? 0.35 : 1;
            stripe(xOf(e.t) - STRIPE, y, n);
          }
        });
      });
      const lag = l.parts.reduce((sum, p) => sum + p.ev.length - p.next, 0);
      text(l.name, 0, y, colors["--ink"]);
      text(`lag ${lag}`, hx + 14, y, lag ? colors["--ink"] : colors["--muted"]);
    });

    // dead letters stay until someone deals with them, so they queue up from the left
    const y = 4.5 + lanes.length * (LANE_H + LANE_GAP);
    slab(y, hx, red);
    onFace(y, () => {
      ctx.fillStyle = red;
      dead.forEach((partition, i) => stripe(LEFT + 4 + i * (STRIPE + 3), y, partition));
    });
    text("dlq", 0, y, red);
    text(String(dead.length), hx + 14, y, dead.length ? red : colors["--muted"]);
  }

  let statAt = -Infinity;
  function step(dt: number, t: number) {
    simulate(dt);
    render();
    if (t - statAt < 0.25) return;
    statAt = t;
    stat.textContent = `produced ${totals.produced} / consumed ${totals.consumed} / dead-lettered ${dead.length}`;
  }

  // warm start, so the first frame already shows traffic
  for (let i = 0; i < 900; i++) simulate(1 / 30);
  loop = visibleLoop(root, step);

  // with motion off the loop is idle, so a button jumps the simulation 4s ahead to show its effect
  const advance = () => {
    if (loop!.running) return;
    for (let i = 0; i < 120; i++) simulate(1 / 30);
    statAt = -Infinity;
    loop!.draw();
  };
  root.querySelector("[data-evlog-action='spike']")!.addEventListener("click", () => {
    spikeUntil = simT + 4;
    advance();
  });
  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.setAttribute("aria-pressed", String(paused));
    pauseBtn.textContent = paused ? "Resume consumers" : "Pause consumers";
    advance();
  });
  root.classList.add("is-ready");
}
