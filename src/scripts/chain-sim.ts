// chain-sim.ts - waybill's topics as a chain: reading an event in one leads to an event in the next.
// a message that cannot be read is dead-lettered at once, a database that is down is retried until it is back

import { PARTITIONS } from "./slab-canvas";

// after: how long until the next topic gets its event, in seconds. for payments that is the trader paying
export const TOPICS = [
  { name: "declaration.lodged", reader: "risk", after: [0.4, 0.8] },
  { name: "risk.assessed", reader: "declarations", after: [1, 1.8] },
  { name: "declaration.assessed", reader: "payments", after: [1.5, 4] },
  { name: "duty.paid", reader: "declarations", after: [0.4, 0.8] },
  { name: "goods.released", reader: "notices", after: [0, 0] },
];
// the topic payments reads. payments also writes the one after it
const PAYMENTS = 2;
const RATE = 0.7;
const READ_AFTER = 0.25;
const READ_EVERY = 0.2;
const RETRY_EVERY = 2;

// a declaration keeps its id as the key, so it is in the same partition of every topic
export type Declaration = { n: number; partition: number; broken: boolean };
export type Ev = { t: number; d: Declaration };
export type Partition = { ev: Ev[]; next: number; freeAt: number; triedAt: number };

export function createChain(random: () => number = Math.random) {
  const topics: Partition[][] = TOPICS.map(() =>
    Array.from({ length: PARTITIONS }, () => ({ ev: [], next: 0, freeAt: 0, triedAt: -Infinity })),
  );
  const chain = {
    t: 0,
    down: false,
    topics,
    dead: [] as Declaration[],
    lodged: 0,
    released: 0,
    lodge,
    step,
    // drops what was read before t. unread events stay, however old
    forget(t: number) {
      for (const p of topics.flat()) {
        while (p.next > 0 && p.ev[0].t < t) {
          p.ev.shift();
          p.next--;
        }
      }
    },
  };
  let due: { at: number; topic: number; d: Declaration }[] = [];

  function publish(topic: number, d: Declaration) {
    topics[topic][d.partition].ev.push({ t: chain.t, d });
    if (topic === TOPICS.length - 1) chain.released++;
  }

  function lodge(broken = false) {
    publish(0, { n: chain.lodged++, partition: Math.floor(random() * PARTITIONS), broken });
  }

  function read(topic: number, p: Partition) {
    const e = p.ev[p.next];
    if (!e || chain.t < p.freeAt || chain.t - e.t < READ_AFTER) return;
    if (topic === PAYMENTS && chain.down) {
      p.triedAt = chain.t;
      p.freeAt = chain.t + RETRY_EVERY;
      return;
    }
    p.freeAt = chain.t + READ_EVERY;
    p.next++;
    if (e.d.broken) {
      chain.dead.push(e.d);
    } else if (topic + 1 < TOPICS.length) {
      const [min, max] = TOPICS[topic].after;
      due.push({ at: chain.t + min + random() * (max - min), topic: topic + 1, d: e.d });
    }
  }

  function step(dt: number) {
    chain.t += dt;
    if (random() < RATE * dt) lodge();
    // without its database payments cannot record a payment either, so nothing is announced
    const ready = due.filter((x) => x.at <= chain.t && !(chain.down && x.topic === PAYMENTS + 1));
    due = due.filter((x) => !ready.includes(x));
    for (const x of ready) publish(x.topic, x.d);
    topics.forEach((parts, i) => parts.forEach((p) => read(i, p)));
  }

  return chain;
}
