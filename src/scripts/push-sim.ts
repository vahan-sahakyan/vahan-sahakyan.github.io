// push-sim.ts - code inspect's db-changes topic: the ws server pushes every change to every open page,
// and a page fetches again only if the change is of a kind it shows

export type Kind = "assignment" | "comment";
export const PAGES: { name: string; shows: Kind }[] = [
  { name: "student dashboard", shows: "assignment" },
  { name: "reviewer dashboard", shows: "assignment" },
  { name: "assignment page", shows: "comment" },
];
const RATES: [Kind, number][] = [["assignment", 0.4], ["comment", 0.45]];
const PUSH_AFTER = 0.15;

export type Change = { t: number; kind: Kind };
// loads: when the page was opened. it asks the api for everything then, so missed pushes don't matter.
// closed: stretches without a connection, the last one still open while to is Infinity
export type Page = { open: boolean; got: Change[]; loads: number[]; closed: { from: number; to: number }[]; fetches: number };

export function createPush(random: () => number = Math.random) {
  let queue: Change[] = [];
  const sim = {
    t: 0,
    topic: [] as Change[],
    pages: PAGES.map((): Page => ({ open: true, got: [], loads: [], closed: [], fetches: 0 })),
    changes: 0,
    pushes: 0,
    change(kind: Kind) {
      const c = { t: sim.t, kind };
      sim.topic.push(c);
      queue.push(c);
      sim.changes++;
    },
    toggle(page: Page) {
      page.open = !page.open;
      if (page.open) {
        page.closed[page.closed.length - 1].to = sim.t;
        page.loads.push(sim.t);
        page.fetches++;
      } else {
        page.closed.push({ from: sim.t, to: Infinity });
      }
    },
    step(dt: number) {
      sim.t += dt;
      for (const [kind, rate] of RATES) if (random() < rate * dt) sim.change(kind);
      const ready = queue.filter((c) => c.t + PUSH_AFTER <= sim.t);
      queue = queue.filter((c) => c.t + PUSH_AFTER > sim.t);
      for (const { kind } of ready) {
        sim.pages.forEach((p, i) => {
          if (!p.open) return;
          p.got.push({ t: sim.t, kind });
          sim.pushes++;
          if (kind === PAGES[i].shows) p.fetches++;
        });
      }
    },
    // drops what happened before t
    forget(t: number) {
      const recent = (c: Change) => c.t >= t;
      sim.topic = sim.topic.filter(recent);
      for (const p of sim.pages) {
        p.got = p.got.filter(recent);
        p.loads = p.loads.filter((at) => at >= t);
        p.closed = p.closed.filter((c) => c.to >= t);
      }
    },
  };
  return sim;
}
