// chain-log.ts - waybill's topics in the order a declaration goes through them, one color per declaration

import { visibleLoop, fitCanvas, type Loop } from "./visible-loop";
import { createChain, TOPICS } from "./chain-sim";
import { slab, onFace, waitingStretch, stripe, rowLayout, rowLabel, setup } from "./slab-canvas";

// neighbours never share a color. red is left to failures
const COLORS = ["#3446f0", "#e0930f", "#0f8a5f", "#8b3fd1", "#2a2a2a", "#0e8ba8"];
const SPEED = 38;
const STRIPE = 8;

export default function mountChainLog(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>(".evlog-canvas")!;
  const stat = root.querySelector<HTMLElement>(".evlog-stat")!;
  const downBtn = root.querySelector<HTMLButtonElement>("[data-evlog-action='down']")!;
  const chain = createChain();
  let loop: Loop | undefined;

  const cs = getComputedStyle(root);
  const [ink, muted, red, accent] = ["--ink", "--muted", "--c-dlq", "--topo-accent"].map((n) => cs.getPropertyValue(n).trim());
  const s = fitCanvas(canvas, () => loop?.draw());
  const { ctx } = s;

  function simulate(dt: number) {
    chain.step(dt);
    chain.forget(chain.t - s.w / SPEED - 1);
  }

  function render() {
    const row = rowLayout(canvas, s.w, 66);
    const { x0, x1 } = row;
    const xOf = (t: number) => x1 - (chain.t - t) * SPEED - STRIPE;
    setup(ctx, s.w, s.h);

    TOPICS.forEach((topic, i) => {
      const y = row.y(i);
      const parts = chain.topics[i];
      slab(ctx, x0, x1, y, "#d3d1c9", ink);
      onFace(ctx, x0, x1, y, () => {
        parts.forEach((p, n) => {
          const waiting = p.ev[p.next];
          if (waiting) waitingStretch(ctx, Math.max(x0 + 1, xOf(waiting.t) - 3), x1, y, n, accent, ink);
          p.ev.forEach((e, k) => {
            ctx.fillStyle = e.d.broken ? red : COLORS[e.d.n % COLORS.length];
            // the first in line blinks with every retry
            const retried = k === p.next && chain.t - p.triedAt < 0.4;
            ctx.globalAlpha = k < p.next || retried ? 0.55 : 1;
            stripe(ctx, xOf(e.t), y, n, STRIPE);
          });
        });
      });
      const lag = parts.reduce((sum, p) => sum + p.ev.length - p.next, 0);
      rowLabel(ctx, row, i, topic.name, `to ${topic.reader}`, `lag ${lag}`, [ink, muted, lag ? ink : muted]);
    });

    // dead letters stay until they are replayed, so they queue up from the left
    const y = row.y(TOPICS.length);
    slab(ctx, x0, x1, y, red, ink);
    onFace(ctx, x0, x1, y, () => {
      ctx.fillStyle = red;
      chain.dead.forEach((d, i) => stripe(ctx, x0 + 4 + i * (STRIPE + 3), y, d.partition, STRIPE));
    });
    const count = chain.dead.length;
    rowLabel(ctx, row, TOPICS.length, "declaration.lodged-dlt", "until replayed", String(count), [red, muted, count ? red : muted]);
  }

  let statAt = -Infinity;
  function step(dt: number, t: number) {
    simulate(dt);
    render();
    if (t - statAt < 0.25) return;
    statAt = t;
    stat.textContent = `lodged ${chain.lodged} / released ${chain.released} / dead-lettered ${chain.dead.length}`;
  }

  // warm start, so the first frame already shows traffic
  for (let i = 0; i < 1200; i++) simulate(1 / 30);
  loop = visibleLoop(root, step);

  // with motion off the loop is idle, so a button jumps the simulation 6s ahead to show its effect
  const advance = () => {
    if (loop!.running) return;
    for (let i = 0; i < 180; i++) simulate(1 / 30);
    statAt = -Infinity;
    loop!.draw();
  };
  root.querySelector("[data-evlog-action='broken']")!.addEventListener("click", () => {
    chain.lodge(true);
    advance();
  });
  downBtn.addEventListener("click", () => {
    chain.down = !chain.down;
    downBtn.setAttribute("aria-pressed", String(chain.down));
    downBtn.textContent = chain.down ? "Start payments database" : "Stop payments database";
    advance();
  });
  root.classList.add("is-ready");
}
