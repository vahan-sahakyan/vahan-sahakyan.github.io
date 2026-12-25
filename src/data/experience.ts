export type Role = {
  id: string;
  title: string;
  company: string;
  type: string;
  logo: string;
  logoClass?: string;
  link: string;
  // who the work was for, when not the employer
  client?: { name: string; logo: string; link: string };
  period: string;
  // when set, the duration is computed live from this month
  since?: string;
  duration?: string;
  location: string;
  // one line for the closed row
  summary: string;
  blocks: { heading?: string; lines?: string[]; bullets?: string[] }[];
  skills: string[];
};

export const roles: Role[] = [
  {
    id: "optimum",
    title: "Senior Backend Engineer",
    company: "Optimum Partners - Armenia",
    type: "Full-time",
    logo: "/images/op-logo.png",
    link: "https://www.optimumpartners.com/",
    client: { name: "Forbes", logo: "/images/fbs-logo.jpeg", link: "https://www.forbes.com/careers-at-forbes/" },
    period: "May 2024 - Present",
    since: "2024-05-01",
    location: "Yerevan, Armenia · Hybrid",
    summary: "Go and TypeScript services for Forbes Vetted: search, cursor pagination, scraping and data pipelines",
    blocks: [
      { lines: ["Embedded at Forbes on contract: Platform Team, Bertie CMS, Vetted Team"] },
      {
        heading: "Senior Backend Engineer · Jan 2025 - Present",
        bullets: [
          "Architecting distributed Go and TypeScript services for Forbes Vetted: search, cursor pagination, scraping, data pipelines",
          "Event-driven architecture on Kafka-compatible brokers with async consumers",
          "Multi-tenant Kubernetes on GCP with namespace isolation and GitOps (ArgoCD, Argo Events)",
          "Leading backend delivery on Nexus initiatives; mentoring engineers on system design",
        ],
      },
      {
        heading: "Full Stack Software Engineer · May 2024 - Jan 2025",
        bullets: [
          "Go and TypeScript services and integrations for Bertie CMS and Vetted",
          "Integrated the Zephr and Cordial platforms",
          "Maintaining 100% code coverage while shipping new features",
          "Technical documentation: architecture decisions, runbooks, design patterns",
        ],
      },
      {
        heading: "Throughout",
        bullets: [
          "Production MongoDB: schema design, scaling concerns, consistency patterns",
          "Code reviews and mentoring junior engineers on backend/systems patterns",
          "Full-stack contributions across frontend, backend, and infrastructure layers",
        ],
      },
    ],
    skills: ["Go", "Node.js", "TypeScript", "Kubernetes", "Docker", "Microservices", "MongoDB", "PostgreSQL", "Kafka", "ArgoCD", "Argo Events", "Prometheus", "Grafana", "GCP", "Linux", "REST APIs", "React", "Technical Leadership"],
  },
  {
    id: "datafoundry-2",
    title: "Software Engineer (Backend & Infrastructure)",
    company: "Datafoundry",
    type: "Full-time",
    logo: "/images/df-logo.png",
    link: "https://www.datafoundry.ai/",
    period: "Sep 2023 - May 2024",
    duration: "9 mos",
    location: "Yerevan, Armenia · Hybrid",
    summary: "Backend and infrastructure: microservices refactor, 70% coverage floor, SonarQube gates",
    blocks: [
      {
        heading: "DF mSignal AI, DF Literature Monitor, DF mSafety AI",
        bullets: [
          "Led large-scale refactoring across microservices architecture",
          "Set up and maintained frontend quality tools (ESLint) in legacy codebases",
          "Achieved minimum 70% unit test coverage, reduced code smells for SonarQube quality gates",
          "Restructured static components into reusable library-style modules for ecosystem-wide use",
          "Technical leadership and peer mentoring on code quality and design patterns",
        ],
      },
    ],
    skills: ["JavaScript", "TypeScript", "React", "Spring", "Node.js", "Code Review", "Technical Design", "ESLint", "Webpack", "Jest", "Technical Leadership"],
  },
  {
    id: "wmg",
    title: "Software Engineer",
    company: "Warner Music Group",
    type: "Contract",
    logo: "/images/wmg-logo.jpeg",
    link: "https://www.wmg.com/",
    period: "Oct 2022 - Sep 2023",
    duration: "1 yr",
    location: "New York, United States · Remote",
    summary: "Royalty and publishing platform for ADA and DSPs",
    blocks: [
      { lines: ["ADA (Alternative Distribution Alliance) & DSPs (Spotify, Apple Music, etc.)", "Music Royalty and Publishing Platform"] },
    ],
    skills: ["TypeScript", "React", "Design Patterns", "Java", "Business Analysis", "Analytics", "UX", "Redux", "JavaScript", "Node.js", "Material-UI"],
  },
  {
    id: "nwslab",
    title: "Software Engineer",
    company: "NWSLAB",
    type: "Full-time",
    logo: "/images/nwslab-logo.png",
    logoClass: "is-wide",
    link: "https://www.nwslab.com/",
    period: "Oct 2022 - Sep 2023",
    duration: "1 yr",
    location: "Yerevan, Armenia · Hybrid",
    summary: "Carpathia UI for WMG / ADA, architecture reviews with backend engineers",
    blocks: [
      {
        heading: "Carpathia UI - Warner Music Group, ADA",
        bullets: [
          "Worked in cross-cultural environment spanning Russia, Ukraine, Armenia, US, Romania, India",
          "Contributed to architectural decision-making with backend engineers and Solutions Architect",
          "Transformed Figma designs into high-quality, maintainable code",
          "Peer-reviewed code under Tech Lead's guidance",
          "Implemented generic TypeScript utility types for project-specific needs",
        ],
      },
    ],
    skills: ["JavaScript", "React", "TypeScript", "ESLint", "Redux", "Spring", "Node.js"],
  },
  {
    id: "datafoundry-1",
    title: "Software Engineer",
    company: "Datafoundry",
    type: "Full-time",
    logo: "/images/df-logo.png",
    link: "https://www.datafoundry.ai/",
    period: "Mar 2022 - Oct 2022",
    duration: "8 mos",
    location: "Yerevan, Armenia · Hybrid",
    summary: "DF mSignal AI: dashboard analytics app with 4 user roles",
    blocks: [
      {
        heading: "DF mSignal AI - Clinical Trials, Signal Management",
        bullets: [
          "Kick started a dashboard analytics app, with 4 user roles.",
          "Integrated and reused the legacy version of the project.",
          "Optimized the performance by modifying the state management.",
          "Refactored the codebase following the SOC concept and DRY principle.",
          "Designed tech solutions by collaborating with the back-end engineers.",
        ],
      },
    ],
    skills: ["JavaScript", "React", "Code Review", "Saga", "Ant Design", "Spring", "Node.js"],
  },
];

export type Education = {
  kind: "Certification" | "Course" | "Mentorship";
  title: string;
  detail?: string;
  year?: string;
};

// programming-related only, newest first; undated items lead
export const education: Education[] = [
  { kind: "Certification", title: "Neo4j Certified Professional", detail: "Graph data modeling and Cypher" },
  { kind: "Course", title: "Certified Kubernetes Administrator (CKA)", detail: "KodeKloud" },
  { kind: "Course", title: "MongoDB: Indexing Design Fundamentals" },
  {
    kind: "Course",
    title: "Anthropic Academy: Claude with Google Cloud's Vertex AI",
    detail: "Tool-calling, Agents, RAG, MCP, Vision, Prompt Caching, Claude Code, Computer Use",
    year: "2025",
  },
  { kind: "Course", title: "Java Core 11", detail: "John Purcell, Derby, UK", year: "2022-2023" },
  { kind: "Course", title: "React and Redux", detail: "Zero To Mastery: Andrei Neagoie", year: "2021-2022" },
  {
    kind: "Course",
    title: "The Complete JavaScript Course, Node.js and Express Bootcamp",
    detail: "Udemy: Jonas Schmedtmann",
    year: "2021-2022",
  },
  {
    kind: "Mentorship",
    title: 'Bootcamp - "BPC Armenia" [C++, Python, Linux, Bash]',
    detail: "Artak Yenokyan - Sr. Engineering Manager at Siemens EDA",
    year: "2018-2019",
  },
];
