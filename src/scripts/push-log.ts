// push-log.ts - code inspect's one topic, and below it what each open page gets from the ws server

import { visibleLoop, fitCanvas, type Loop } from "./visible-loop";
import { createPush, PAGES, type Change, type Kind } from "./push-sim";
import { slab, onFace, rowLayout, rowLabel, setup, SLAB_H } from "./slab-canvas";

const COLORS: Record<Kind, string> = { assignment: "#0f7a55", comment: "#3446f0" };
const SPEED = 38;
const STRIPE = 6;

export default function mountPushLog(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>(".evlog-canvas")!;
  const stat = root.querySelector<HTMLElement>(".evlog-stat")!;
  const tabBtn = root.querySelector<HTMLButtonElement>("[data-evlog-action='tab']")!;
  const sim = createPush();
  const student = sim.pages[0];
  let loop: Loop | undefined;

  const cs = getComputedStyle(root);
  const [ink, muted] = ["--ink", "--muted"].map((n) => cs.getPropertyValue(n).trim());
  const s = fitCanvas(canvas, () => loop?.draw());
  const { ctx } = s;

  function simulate(dt: number) {
    sim.step(dt);
    sim.forget(sim.t - s.w / SPEED - 1);
  }

  function render() {
    const row = rowLayout(canvas, s.w, 100);
    const { x0, x1 } = row;
    const xOf = (t: number) => x1 - (sim.t - t) * SPEED;
    setup(ctx, s.w, s.h);
    const stripes = (changes: Change[], y: number, pale: (c: Change) => boolean) => {
      for (const c of changes) {
        ctx.fillStyle = COLORS[c.kind];
        ctx.globalAlpha = pale(c) ? 0.22 : 1;
        ctx.fillRect(xOf(c.t) - STRIPE, y + 5, STRIPE, SLAB_H - 10);
      }
      ctx.globalAlpha = 1;
    };

    slab(ctx, x0, x1, row.y(0), "#d3d1c9", ink);
    onFace(ctx, x0, x1, row.y(0), () => stripes(sim.topic, row.y(0), () => false));
    rowLabel(ctx, row, 0, "db-changes", "to ws-server", `${sim.changes} sent`, [ink, muted, ink]);

    sim.pages.forEach((p, i) => {
      const y = row.y(i + 1);
      slab(ctx, x0, x1, y, "#d3d1c9", ink);
      onFace(ctx, x0, x1, y, () => {
        ctx.fillStyle = "#dcdad3";
        for (const c of p.closed) ctx.fillRect(xOf(c.from), y, Math.min(xOf(c.to), x1) - xOf(c.from), SLAB_H);
        stripes(p.got, y, (c) => c.kind !== PAGES[i].shows);
        ctx.fillStyle = ink;
        for (const at of p.loads) ctx.fillRect(xOf(at) - 1, y, 2, SLAB_H);
      });
      const note = p.open ? `shows ${PAGES[i].shows}s` : "closed";
      rowLabel(ctx, row, i + 1, PAGES[i].name, note, `${p.fetches} fetches`, [p.open ? ink : muted, muted, p.open ? ink : muted]);
    });
  }

  let statAt = -Infinity;
  function step(dt: number, t: number) {
    simulate(dt);
    render();
    if (t - statAt < 0.25) return;
    statAt = t;
    const fetches = sim.pages.reduce((sum, p) => sum + p.fetches, 0);
    stat.textContent = `changes ${sim.changes} / pushes ${sim.pushes} / fetches ${fetches}`;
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
  root.querySelector("[data-evlog-action='submit']")!.addEventListener("click", () => {
    sim.change("assignment");
    advance();
  });
  tabBtn.addEventListener("click", () => {
    sim.toggle(student);
    tabBtn.setAttribute("aria-pressed", String(!student.open));
    tabBtn.textContent = student.open ? "Close student's page" : "Open student's page";
    advance();
  });
  root.classList.add("is-ready");
}
