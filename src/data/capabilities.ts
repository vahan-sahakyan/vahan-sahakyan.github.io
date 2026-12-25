// value is animated from 0; suffix is appended as-is
export const stats = [
  { value: 5, suffix: "+", label: "years building backends" },
  { value: 11, suffix: "", label: "Go services in the DSN reference system" },
  { value: 100, suffix: "%", label: "code coverage kept while shipping features" },
  { value: 4, suffix: "", label: "companies shipped for" },
];

export type Capability = {
  id: "sync" | "store" | "ship" | "observe";
  title: string;
  // inline html, for the one link
  body: string;
};

export const capabilities: Capability[] = [
  {
    id: "sync",
    title: "Keep services in sync",
    body: 'Event-driven microservices with idempotent consumers, retries and dead-letter queues. In production, and in an <a href="https://github.com/vahan-sahakyan/distributed-social-network" target="_blank" rel="noopener">open-source POC</a> with 10+ services.',
  },
  {
    id: "store",
    title: "Pick the right store",
    body: "MongoDB at Forbes, ScyllaDB for time-series, ClickHouse for event stores. The workload decides, not habit.",
  },
  {
    id: "ship",
    title: "Ship without drama",
    body: "GitOps with ArgoCD and Argo Events on Kubernetes, with prod, staging and dev kept apart.",
  },
  {
    id: "observe",
    title: "See it before users do",
    body: "Metrics, tracing and structured logs as core requirements, with alerts on consumer lag.",
  },
];

export const leadership = "Architectural decisions from data model to deployment, design docs, code review and mentoring.";

// everything in one place, for anyone looking for a name
export const toolkit: Record<string, string[]> = {
  Languages: ["Go", "TypeScript", "Node.js", "Java", "Python"],
  Services: ["Microservices", "CQRS", "Event sourcing", "Transactional outbox", "gRPC", "REST"],
  Streaming: ["Kafka", "Redpanda", "RabbitMQ", "Pub/Sub"],
  Data: ["PostgreSQL", "MongoDB", "ScyllaDB", "ClickHouse", "MySQL", "Valkey", "Elasticsearch"],
  Cloud: ["Kubernetes", "Docker", "Helm", "ArgoCD", "Argo Events", "Gateway API", "GCP", "AWS"],
  Observability: ["Prometheus", "Grafana", "Jaeger", "Loki", "Datadog", "OpenTelemetry"],
};

// stack table columns: area -> technologies
export const stack: Record<string, string[]> = {
  Languages: ["Go", "TypeScript", "Java"],
  APIs: ["gRPC", "REST"],
  Streaming: ["Kafka", "Redpanda", "RabbitMQ"],
  Data: ["PostgreSQL", "MongoDB", "ScyllaDB", "ClickHouse", "MySQL", "Valkey", "Elasticsearch"],
  Infrastructure: ["Kubernetes", "Docker", "ArgoCD", "Argo Events", "GCP", "AWS"],
  Observability: ["Prometheus", "Grafana", "Loki", "OpenTelemetry"],
};

// from the experience and projects sections
export const stackProjects: { name: string; href?: string; tools: string[] }[] = [
  { name: "Forbes", tools: ["Go", "TypeScript", "REST", "Kafka", "MongoDB", "PostgreSQL", "Kubernetes", "Docker", "ArgoCD", "Argo Events", "GCP", "Prometheus", "Grafana"] },
  { name: "DSN", href: "/work/dsn/", tools: ["Go", "gRPC", "Redpanda", "ScyllaDB", "PostgreSQL", "ClickHouse", "Valkey", "Elasticsearch", "Kubernetes", "ArgoCD", "AWS", "Prometheus", "Grafana", "Loki", "OpenTelemetry"] },
  { name: "Waybill", href: "/work/waybill/", tools: ["Java", "REST", "Kafka", "RabbitMQ", "PostgreSQL", "Elasticsearch", "Kubernetes", "Docker", "ArgoCD", "Prometheus", "Grafana"] },
  { name: "Code Inspect", href: "/work/code-inspect/", tools: ["Java", "Kafka", "MySQL", "Kubernetes", "Docker"] },
  { name: "Datafoundry / WMG", tools: ["TypeScript", "Java"] },
];
