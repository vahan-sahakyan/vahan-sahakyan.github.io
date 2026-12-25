// project covers: the core of each system on a 3x3 grid, as [column, row]. links are real edges from topology.ts

import type { CaseStudy } from "./projects";
import type { TopoNode } from "./topology";

type CoverNode = { label: string; group: TopoNode["group"]; at: [number, number]; hub?: boolean };
type Cover = { nodes: Record<string, CoverNode>; links: [string, string, "event"?][] };

export const covers: Record<CaseStudy["id"], Cover> = {
  dsn: {
    nodes: {
      gateway: { label: "Gateway", group: "edge", at: [0, 0] },
      posts: { label: "Posts", group: "service", at: [0, 1] },
      redpanda: { label: "Redpanda", group: "stream", at: [1, 1], hub: true },
      feed: { label: "Feed", group: "service", at: [2, 1] },
      valkey: { label: "Valkey", group: "store", at: [2, 0] },
      writer: { label: "Writer", group: "service", at: [1, 2] },
      clickhouse: { label: "ClickHouse", group: "store", at: [2, 2] },
    },
    links: [
      ["gateway", "posts"],
      ["posts", "redpanda", "event"],
      ["redpanda", "feed", "event"],
      ["redpanda", "writer", "event"],
      ["feed", "valkey"],
      ["writer", "clickhouse"],
    ],
  },
  waybill: {
    nodes: {
      gateway: { label: "Gateway", group: "edge", at: [0, 0] },
      declarations: { label: "Declarations", group: "service", at: [0, 1] },
      kafka: { label: "Kafka", group: "stream", at: [1, 1], hub: true },
      risk: { label: "Risk", group: "service", at: [1, 0] },
      payments: { label: "Payments", group: "service", at: [2, 1] },
      notices: { label: "Notices", group: "service", at: [1, 2] },
      rabbit: { label: "RabbitMQ", group: "stream", at: [2, 2] },
    },
    links: [
      ["gateway", "declarations"],
      ["declarations", "kafka", "event"],
      ["kafka", "risk", "event"],
      ["kafka", "payments", "event"],
      ["kafka", "notices", "event"],
      ["notices", "rabbit", "event"],
    ],
  },
  "code-inspect": {
    nodes: {
      browser: { label: "Browser", group: "edge", at: [0, 0] },
      ingress: { label: "Ingress", group: "edge", at: [0, 1] },
      backend: { label: "Backend", group: "service", at: [1, 1], hub: true },
      mysql: { label: "MySQL", group: "store", at: [1, 2] },
      kafka: { label: "Kafka", group: "stream", at: [2, 1] },
      ws: { label: "WS server", group: "service", at: [2, 0] },
    },
    links: [
      ["browser", "ingress"],
      ["ingress", "backend"],
      ["backend", "mysql"],
      ["backend", "kafka", "event"],
      ["kafka", "ws", "event"],
      ["ws", "browser", "event"],
    ],
  },
};
