export type CaseStudy = {
  id: "dsn" | "waybill" | "code-inspect";
  index: string;
  title: string;
  repo: string;
  // extra repo links shown under the title
  links?: { label: string; href: string }[];
  summary: string;
  stack: string[];
  // cover image, see src/assets/art. docker-* are from docker.com's blog;
  // unsplash-* are free under the Unsplash License: "streaks" by Universtock, "dusk" by Asif Aether
  art: "docker-panels" | "docker-box" | "unsplash-streaks" | "unsplash-dusk";
  graphTitle: string;
  graphLabel: string;
  problem: string;
  architecture: string;
  result: string[];
  eventLog?: boolean;
};

export const caseStudies: CaseStudy[] = [
  {
    id: "dsn",
    index: "CASE 01",
    title: "Distributed Social Network",
    repo: "https://github.com/vahan-sahakyan/distributed-social-network",
    summary:
      "11 Go services over gRPC and Redpanda, with a transactional outbox, a CQRS feed and a ClickHouse event store. OpenTelemetry, Tempo, Loki and Prometheus for observability; deployed to Kubernetes with Helm and Argo CD.",
    stack: ["Go", "Microservices", "Kafka", "CQRS", "PostgreSQL", "ClickHouse", "Kubernetes"],
    art: "docker-panels",
    graphTitle: "11 Go services, one event backbone",
    graphLabel: "Service topology of the distributed social network",
    problem:
      "Posts, comments and likes have to reach feeds, notifications and search without a shared database or distributed transactions, and survive broker redelivery and poison messages.",
    architecture:
      "Each service owns its store. Writes commit the row and an outbox event together; a relay publishes to Redpanda, where feed, notification, search and event-writer consumers fan out independently.",
    result: [
      "No dual writes: an event is published only if its row committed",
      "Idempotent consumers, so redelivery is safe",
      "Poison messages retry 3 times with backoff, then dead-letter",
      "Feeds are a CQRS read model, rebuildable from the event store",
    ],
    eventLog: true,
  },
  {
    id: "waybill",
    index: "CASE 02",
    title: "Waybill",
    repo: "https://github.com/vahan-sahakyan/waybill-platform",
    links: [{ label: "GitOps repo", href: "https://github.com/vahan-sahakyan/waybill-gitops" }],
    summary:
      "Customs clearance in 7 Spring Boot services, from a trader's declaration to released goods: risk check, duty, bank payment, certificate. Every merge is tested in a throwaway Kubernetes cluster, then deployed by digest with Argo CD.",
    stack: ["Java 21", "Spring Boot 4", "Kafka", "RabbitMQ", "PostgreSQL", "Elasticsearch", "Kubernetes"],
    art: "unsplash-streaks",
    graphTitle: "7 Java services, one declaration from draft to release",
    graphLabel: "Service topology of Waybill",
    problem:
      "Duty must be paid exactly once and goods released only after it, while the bank repeats, splits, loses and reorders its callbacks, officers compete for the same work, and any service can be down.",
    architecture:
      "Each service owns its database and talks through Kafka, with a transactional outbox on the writing side. Only the duty quote is a direct call, made with no transaction open. RabbitMQ handles the mails and certificates.",
    result: [
      "Repeated, split or lost bank payments still settle a declaration once",
      "20 officers at once never get the same declaration, and nobody waits",
      "3.6 million truck positions in 30 minutes, none lost",
      "CI deletes the database and restores it to the second before",
    ],
  },
  {
    id: "code-inspect",
    index: "CASE 03",
    title: "Code Inspect",
    repo: "https://github.com/vahan-sahakyan/ci-composed",
    links: [
      { label: "React Frontend", href: "https://github.com/vahan-sahakyan/code-inspect-frontend" },
      { label: "Spring Boot Backend", href: "https://github.com/vahan-sahakyan/code-inspect-backend" },
    ],
    summary:
      "Code review platform: assignments are submitted as GitHub branches and tracked through review states. Spring Boot API on MySQL; changes stream through Kafka to a WebSocket server for live updates. Runs on Kubernetes behind an NGINX Ingress.",
    stack: ["Java", "Spring Boot", "MySQL", "Kafka", "WebSockets", "Kubernetes"],
    art: "docker-box",
    graphTitle: "Spring Boot API, live updates over Kafka and WebSockets",
    graphLabel: "Service topology of Code Inspect",
    problem:
      "Students and reviewers work on the same assignments and need to see review state change as it happens, across three roles.",
    architecture:
      "A Spring Boot API on MySQL owns the 6-state review flow and publishes every change to a Kafka topic; a stateless Node.js WebSocket server consumes it and pushes to open dashboards.",
    result: [
      "Live dashboards without polling the API",
      "Stateless WebSocket tier, separate from the API",
      "JWT roles enforced in one Spring Security filter",
      "Same stack runs on Docker Compose or minikube",
    ],
  },
];
