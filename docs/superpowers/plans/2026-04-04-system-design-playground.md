# System Design Playground — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive drag-and-drop system design playground where users assemble infrastructure components and "compile" to validate against real-world scenarios.

**Architecture:** Next.js 15 App Router with React Flow canvas, Zustand state management, client-side rule engine, and Framer Motion animations. Supabase for auth/persistence. Minimalist Figma-style dark theme.

**Tech Stack:** Next.js 15, React Flow, Zustand, Framer Motion, Tailwind CSS v4, Supabase, Vitest

---

## File Structure

```
src/
  app/
    layout.tsx                          # Root layout with dark theme, Inter font
    page.tsx                            # Challenge browser — grid of challenges
    globals.css                         # Tailwind imports + CSS custom properties for design tokens
    challenge/
      [id]/
        page.tsx                        # Playground page — canvas, palette, panels
  components/
    canvas/
      PlaygroundCanvas.tsx              # React Flow wrapper with drop handler
      ComponentNode.tsx                 # Custom node — collapsed/expanded/compile states
      AnimatedEdge.tsx                  # Custom edge with particle animation during simulation
      ComponentPalette.tsx              # Left panel — draggable component list
      PropertiesPanel.tsx               # Right panel — selected node config
      ChallengeBrief.tsx                # Right panel — challenge requirements
      CompileButton.tsx                 # Bottom-right compile trigger
    simulation/
      SimulationOverlay.tsx             # Results panel after compile
      ScorePanel.tsx                    # Rubric score breakdown
      TimelineScrubber.tsx              # Step-through simulation timeline
    ui/
      Header.tsx                        # Top nav bar
      ChallengeCard.tsx                 # Card for challenge browser grid
  engine/
    types.ts                            # All shared TypeScript types
    compiler.ts                         # Orchestrates 3 compile phases, returns results
    structural.ts                       # Phase 1 — graph connectivity, SPOF detection
    scenarios.ts                        # Phase 2 — traffic spike, node failure, cache stampede
    rubric.ts                           # Phase 3 — rubric scoring per challenge rules
    graph-utils.ts                      # BFS/DFS traversal, path finding, throughput calc
  data/
    components.ts                       # 10 component type definitions with defaults
    challenges/
      url-shortener.json                # Challenge config
      chat-system.json                  # Challenge config
      news-feed.json                    # Challenge config
  store/
    playground-store.ts                 # Zustand — nodes, edges, selection, challenge
    simulation-store.ts                 # Zustand — compile results, animation state, timeline
  lib/
    supabase.ts                         # Supabase client init
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`

- [ ] **Step 1: Initialize Next.js 15 project**

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --turbopack --yes
```

This runs in the existing directory. It creates the full Next.js scaffold with App Router, TypeScript, Tailwind, and ESLint.

- [ ] **Step 2: Install dependencies**

```bash
npm install @xyflow/react zustand framer-motion
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 3: Set up design tokens in globals.css**

Replace `src/app/globals.css` with:

```css
@import "tailwindcss";

:root {
  /* Backgrounds */
  --bg-primary: #1e1e1e;
  --bg-secondary: #2c2c2c;
  --bg-tertiary: #3a3a3a;

  /* Borders */
  --border-default: #444444;
  --border-subtle: #333333;
  --border-hover: #666666;

  /* Text */
  --text-primary: #e0e0e0;
  --text-secondary: #999999;
  --text-tertiary: #666666;

  /* Accent — Network */
  --accent-blue: #4d90fe;
  --accent-blue-dim: rgba(77, 144, 254, 0.15);

  /* Accent — Compute */
  --accent-green: #34c759;
  --accent-green-dim: rgba(52, 199, 89, 0.15);

  /* Accent — Storage */
  --accent-orange: #ff9f0a;
  --accent-orange-dim: rgba(255, 159, 10, 0.15);

  /* Accent — Messaging */
  --accent-purple: #af82ff;
  --accent-purple-dim: rgba(175, 130, 255, 0.15);

  /* Accent — Errors */
  --accent-red: #ff453a;
  --accent-red-dim: rgba(255, 69, 58, 0.15);
}

body {
  background: var(--bg-primary);
  color: var(--text-primary);
}

/* React Flow overrides for dark theme */
.react-flow__background {
  background: var(--bg-secondary) !important;
}

.react-flow__minimap {
  background: var(--bg-tertiary) !important;
}

.react-flow__controls button {
  background: var(--bg-tertiary) !important;
  border-color: var(--border-default) !important;
  color: var(--text-primary) !important;
  fill: var(--text-primary) !important;
}
```

- [ ] **Step 4: Set up root layout**

Replace `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "System Design Playground",
  description: "Build and validate system designs with drag-and-drop",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} antialiased`}>{children}</body>
    </html>
  );
}
```

- [ ] **Step 5: Placeholder home page**

Replace `src/app/page.tsx`:

```tsx
export default function Home() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
        System Design Playground
      </h1>
    </div>
  );
}
```

- [ ] **Step 6: Verify dev server runs**

```bash
npm run dev
```

Expected: App opens at localhost:3000, shows centered "System Design Playground" text on dark background.

- [ ] **Step 7: Configure Vitest**

Create `vitest.config.ts` at project root:

```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

Add to `package.json` scripts:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js 15 project with React Flow, Zustand, Framer Motion, Tailwind, Vitest"
```

---

### Task 2: TypeScript Types & Component Definitions

**Files:**
- Create: `src/engine/types.ts`
- Create: `src/data/components.ts`

- [ ] **Step 1: Define all shared types**

Create `src/engine/types.ts`:

```ts
// ─── Component Categories ─────────────────────────────
export type ComponentCategory = "network" | "compute" | "storage" | "messaging";

// ─── Component Type IDs ───────────────────────────────
export type ComponentTypeId =
  | "load-balancer"
  | "api-gateway"
  | "cdn"
  | "api-server"
  | "worker"
  | "postgresql"
  | "mongodb"
  | "redis-cache"
  | "message-queue"
  | "blob-storage";

// ─── Config Field Types ───────────────────────────────
export interface ConfigFieldBase {
  key: string;
  label: string;
  section: string; // groups fields under collapsible sections
}

export interface NumberField extends ConfigFieldBase {
  type: "number";
  default: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export interface SelectField extends ConfigFieldBase {
  type: "select";
  default: string;
  options: { value: string; label: string }[];
}

export interface ToggleField extends ConfigFieldBase {
  type: "toggle";
  default: boolean;
}

export type ConfigField = NumberField | SelectField | ToggleField;

// ─── Component Definition (static) ───────────────────
export interface ComponentDefinition {
  typeId: ComponentTypeId;
  label: string;
  icon: string; // emoji or icon key
  category: ComponentCategory;
  badge: string; // short label shown on collapsed node
  summaryTemplate: string; // e.g. "{algorithm} • Health: {healthCheckInterval}s"
  configFields: ConfigField[];
  defaultThroughput: number; // base ops/sec this component handles
}

// ─── Node Instance (runtime) ──────────────────────────
export interface ComponentNodeData {
  typeId: ComponentTypeId;
  label: string;
  config: Record<string, number | string | boolean>;
  expanded: boolean;
}

// ─── Simulation State per Node ────────────────────────
export type NodeHealth = "healthy" | "warning" | "failing";

export interface NodeSimulationState {
  health: NodeHealth;
  statusMessage: string;
  currentLoad: number; // ops/sec hitting this node
  maxCapacity: number; // ops/sec it can handle
  isSPOF: boolean;
  badges: string[]; // e.g. ["SPOF"], ["OVERLOADED"]
}

// ─── Challenge ────────────────────────────────────────
export interface ChallengeConstraints {
  dailyActiveUsers: number;
  readWriteRatio: string;
  latencyP99: number;
  uptime: number;
}

export interface Scenario {
  type: "traffic_spike" | "node_failure" | "cache_stampede" | "network_partition";
  multiplier?: number;
  target?: string;
  description: string;
}

export interface RubricItem {
  id: string;
  description: string;
  points: number;
  rule: string; // function name from rubric engine
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  constraints: ChallengeConstraints;
  scenarios: Scenario[];
  rubric: RubricItem[];
  hints: string[];
}

// ─── Compile Results ──────────────────────────────────
export interface StructuralIssue {
  type: "spof" | "orphaned" | "missing_layer" | "no_path";
  nodeIds: string[];
  message: string;
  severity: "error" | "warning";
}

export interface ScenarioResult {
  scenario: Scenario;
  passed: boolean;
  affectedNodes: Record<string, NodeSimulationState>;
  description: string;
}

export interface RubricResult {
  item: RubricItem;
  passed: boolean;
  earnedPoints: number;
}

export interface CompileResult {
  structuralIssues: StructuralIssue[];
  scenarioResults: ScenarioResult[];
  rubricResults: RubricResult[];
  totalScore: number;
  maxScore: number;
  overallHealth: NodeHealth;
  nodeStates: Record<string, NodeSimulationState>;
}
```

- [ ] **Step 2: Define all 10 component types**

Create `src/data/components.ts`:

```ts
import { ComponentDefinition } from "@/engine/types";

export const COMPONENT_DEFINITIONS: ComponentDefinition[] = [
  {
    typeId: "load-balancer",
    label: "Load Balancer",
    icon: "⚖️",
    category: "network",
    badge: "L7",
    summaryTemplate: "{algorithm} • Health: {healthCheckInterval}s",
    defaultThroughput: 100000,
    configFields: [
      {
        key: "algorithm",
        label: "Algorithm",
        section: "Routing",
        type: "select",
        default: "round-robin",
        options: [
          { value: "round-robin", label: "Round Robin" },
          { value: "least-connections", label: "Least Connections" },
          { value: "ip-hash", label: "IP Hash" },
          { value: "weighted", label: "Weighted" },
        ],
      },
      {
        key: "layer",
        label: "Layer",
        section: "Routing",
        type: "select",
        default: "L7",
        options: [
          { value: "L4", label: "L4 (TCP)" },
          { value: "L7", label: "L7 (HTTP)" },
        ],
      },
      {
        key: "healthCheckInterval",
        label: "Health Check (sec)",
        section: "Health",
        type: "number",
        default: 30,
        min: 5,
        max: 300,
        step: 5,
        unit: "s",
      },
    ],
  },
  {
    typeId: "api-gateway",
    label: "API Gateway",
    icon: "🚪",
    category: "network",
    badge: "GW",
    summaryTemplate: "Rate: {rateLimit}/s • Auth: {authEnabled}",
    defaultThroughput: 50000,
    configFields: [
      {
        key: "rateLimit",
        label: "Rate Limit (req/s)",
        section: "Traffic",
        type: "number",
        default: 10000,
        min: 100,
        max: 1000000,
        step: 1000,
        unit: "req/s",
      },
      {
        key: "authEnabled",
        label: "Authentication",
        section: "Security",
        type: "toggle",
        default: true,
      },
    ],
  },
  {
    typeId: "cdn",
    label: "CDN",
    icon: "🌐",
    category: "network",
    badge: "CDN",
    summaryTemplate: "TTL: {cacheTTL}s • {regions} regions",
    defaultThroughput: 500000,
    configFields: [
      {
        key: "cacheTTL",
        label: "Cache TTL (sec)",
        section: "Caching",
        type: "number",
        default: 3600,
        min: 60,
        max: 86400,
        step: 60,
        unit: "s",
      },
      {
        key: "regions",
        label: "Regions",
        section: "Distribution",
        type: "number",
        default: 3,
        min: 1,
        max: 20,
        step: 1,
      },
    ],
  },
  {
    typeId: "api-server",
    label: "API Server",
    icon: "⬡",
    category: "compute",
    badge: "×1",
    summaryTemplate: "Stateless • {throughput} rps",
    defaultThroughput: 2000,
    configFields: [
      {
        key: "replicas",
        label: "Replicas",
        section: "Scaling",
        type: "number",
        default: 1,
        min: 1,
        max: 100,
        step: 1,
      },
      {
        key: "stateless",
        label: "Stateless",
        section: "Scaling",
        type: "toggle",
        default: true,
      },
      {
        key: "throughput",
        label: "Throughput (per instance)",
        section: "Capacity",
        type: "number",
        default: 2000,
        min: 100,
        max: 50000,
        step: 100,
        unit: "rps",
      },
    ],
  },
  {
    typeId: "worker",
    label: "Worker",
    icon: "⚙️",
    category: "compute",
    badge: "×1",
    summaryTemplate: "{concurrency} threads • {retryPolicy}",
    defaultThroughput: 500,
    configFields: [
      {
        key: "replicas",
        label: "Replicas",
        section: "Scaling",
        type: "number",
        default: 1,
        min: 1,
        max: 50,
        step: 1,
      },
      {
        key: "concurrency",
        label: "Concurrency",
        section: "Processing",
        type: "number",
        default: 10,
        min: 1,
        max: 100,
        step: 1,
      },
      {
        key: "retryPolicy",
        label: "Retry Policy",
        section: "Processing",
        type: "select",
        default: "exponential",
        options: [
          { value: "none", label: "No Retry" },
          { value: "fixed", label: "Fixed Delay" },
          { value: "exponential", label: "Exponential Backoff" },
        ],
      },
    ],
  },
  {
    typeId: "postgresql",
    label: "PostgreSQL",
    icon: "◉",
    category: "storage",
    badge: "Primary",
    summaryTemplate: "{storage}GB • {readReplicas} replicas",
    defaultThroughput: 5000,
    configFields: [
      {
        key: "readReplicas",
        label: "Read Replicas",
        section: "Scaling",
        type: "number",
        default: 0,
        min: 0,
        max: 10,
        step: 1,
      },
      {
        key: "sharding",
        label: "Sharding",
        section: "Scaling",
        type: "toggle",
        default: false,
      },
      {
        key: "storage",
        label: "Storage (GB)",
        section: "Capacity",
        type: "number",
        default: 100,
        min: 10,
        max: 10000,
        step: 50,
        unit: "GB",
      },
      {
        key: "maxConnections",
        label: "Max Connections",
        section: "Capacity",
        type: "number",
        default: 500,
        min: 50,
        max: 10000,
        step: 50,
      },
      {
        key: "replicationMode",
        label: "Replication",
        section: "Consistency",
        type: "select",
        default: "async",
        options: [
          { value: "async", label: "Async" },
          { value: "sync", label: "Synchronous" },
          { value: "semi-sync", label: "Semi-Sync" },
        ],
      },
    ],
  },
  {
    typeId: "mongodb",
    label: "MongoDB",
    icon: "🍃",
    category: "storage",
    badge: "RS",
    summaryTemplate: "RS: {replicaSetSize} • {consistencyLevel}",
    defaultThroughput: 10000,
    configFields: [
      {
        key: "replicaSetSize",
        label: "Replica Set Size",
        section: "Scaling",
        type: "number",
        default: 3,
        min: 1,
        max: 12,
        step: 1,
      },
      {
        key: "sharding",
        label: "Sharding",
        section: "Scaling",
        type: "toggle",
        default: false,
      },
      {
        key: "consistencyLevel",
        label: "Consistency",
        section: "Consistency",
        type: "select",
        default: "eventual",
        options: [
          { value: "eventual", label: "Eventual" },
          { value: "strong", label: "Strong" },
          { value: "causal", label: "Causal" },
        ],
      },
    ],
  },
  {
    typeId: "redis-cache",
    label: "Redis Cache",
    icon: "⚡",
    category: "storage",
    badge: "Cache",
    summaryTemplate: "{evictionPolicy} • {memory}GB",
    defaultThroughput: 100000,
    configFields: [
      {
        key: "evictionPolicy",
        label: "Eviction Policy",
        section: "Eviction",
        type: "select",
        default: "lru",
        options: [
          { value: "lru", label: "LRU" },
          { value: "lfu", label: "LFU" },
          { value: "ttl", label: "TTL-Based" },
          { value: "random", label: "Random" },
        ],
      },
      {
        key: "ttl",
        label: "Default TTL (sec)",
        section: "Eviction",
        type: "number",
        default: 3600,
        min: 60,
        max: 86400,
        step: 60,
        unit: "s",
      },
      {
        key: "memory",
        label: "Memory (GB)",
        section: "Capacity",
        type: "number",
        default: 10,
        min: 1,
        max: 256,
        step: 1,
        unit: "GB",
      },
      {
        key: "sentinel",
        label: "Sentinel (HA)",
        section: "High Availability",
        type: "toggle",
        default: false,
      },
      {
        key: "persistence",
        label: "Persistence",
        section: "High Availability",
        type: "select",
        default: "none",
        options: [
          { value: "none", label: "None" },
          { value: "aof", label: "AOF" },
          { value: "rdb", label: "RDB Snapshots" },
        ],
      },
    ],
  },
  {
    typeId: "message-queue",
    label: "Message Queue",
    icon: "📨",
    category: "messaging",
    badge: "Queue",
    summaryTemplate: "{queueType} • {partitions} partitions",
    defaultThroughput: 50000,
    configFields: [
      {
        key: "queueType",
        label: "Type",
        section: "Configuration",
        type: "select",
        default: "kafka",
        options: [
          { value: "kafka", label: "Kafka" },
          { value: "rabbitmq", label: "RabbitMQ" },
          { value: "sqs", label: "SQS" },
        ],
      },
      {
        key: "partitions",
        label: "Partitions",
        section: "Configuration",
        type: "number",
        default: 6,
        min: 1,
        max: 100,
        step: 1,
      },
      {
        key: "retentionHours",
        label: "Retention (hours)",
        section: "Configuration",
        type: "number",
        default: 168,
        min: 1,
        max: 720,
        step: 24,
        unit: "hrs",
      },
    ],
  },
  {
    typeId: "blob-storage",
    label: "Blob Storage",
    icon: "📦",
    category: "storage",
    badge: "S3",
    summaryTemplate: "{redundancy} • {maxObjectSizeMB}MB max",
    defaultThroughput: 10000,
    configFields: [
      {
        key: "redundancy",
        label: "Redundancy",
        section: "Durability",
        type: "select",
        default: "standard",
        options: [
          { value: "standard", label: "Standard (3 AZs)" },
          { value: "reduced", label: "Reduced" },
          { value: "single-az", label: "Single AZ" },
        ],
      },
      {
        key: "maxObjectSizeMB",
        label: "Max Object Size (MB)",
        section: "Limits",
        type: "number",
        default: 100,
        min: 1,
        max: 5000,
        step: 10,
        unit: "MB",
      },
      {
        key: "accessPattern",
        label: "Access Pattern",
        section: "Performance",
        type: "select",
        default: "standard",
        options: [
          { value: "standard", label: "Standard" },
          { value: "infrequent", label: "Infrequent Access" },
          { value: "archive", label: "Archive" },
        ],
      },
    ],
  },
];

export const COMPONENT_MAP = new Map(
  COMPONENT_DEFINITIONS.map((def) => [def.typeId, def])
);
```

- [ ] **Step 3: Commit**

```bash
git add src/engine/types.ts src/data/components.ts
git commit -m "feat: add TypeScript types and component definitions for all 10 infrastructure components"
```

---

### Task 3: Challenge Data

**Files:**
- Create: `src/data/challenges/url-shortener.json`
- Create: `src/data/challenges/chat-system.json`
- Create: `src/data/challenges/news-feed.json`
- Create: `src/data/challenges/index.ts`

- [ ] **Step 1: Create URL Shortener challenge**

Create `src/data/challenges/url-shortener.json`:

```json
{
  "id": "url-shortener",
  "title": "Design a URL Shortener",
  "description": "Design a URL shortening service like bit.ly that can handle 100M daily active users. The system should generate short URLs, redirect users quickly, and track click analytics.",
  "difficulty": "easy",
  "tags": ["read-heavy", "hashing", "caching", "database"],
  "constraints": {
    "dailyActiveUsers": 100000000,
    "readWriteRatio": "100:1",
    "latencyP99": 200,
    "uptime": 99.99
  },
  "scenarios": [
    {
      "type": "traffic_spike",
      "multiplier": 10,
      "description": "Viral link causes 10x traffic spike on redirect reads"
    },
    {
      "type": "node_failure",
      "target": "postgresql",
      "description": "Primary database node goes down"
    },
    {
      "type": "cache_stampede",
      "description": "Popular cache keys expire simultaneously under high load"
    }
  ],
  "rubric": [
    { "id": "has_lb", "description": "Load balancer distributes traffic", "points": 10, "rule": "hasNodeType:load-balancer" },
    { "id": "has_cache", "description": "Caching layer for read-heavy access", "points": 15, "rule": "hasNodeType:redis-cache" },
    { "id": "has_db", "description": "Persistent storage for URL mappings", "points": 10, "rule": "hasNodeType:postgresql|mongodb" },
    { "id": "no_spof", "description": "No single point of failure on critical path", "points": 20, "rule": "noSPOF" },
    { "id": "read_replicas", "description": "Database read replicas for read scaling", "points": 10, "rule": "hasReadReplicas" },
    { "id": "cache_before_db", "description": "Cache sits between servers and database", "points": 10, "rule": "cacheBeforeDB" },
    { "id": "multi_server", "description": "Multiple API server instances", "points": 10, "rule": "hasMultipleReplicas:api-server" },
    { "id": "has_cdn", "description": "CDN for static content or redirect caching", "points": 5, "rule": "hasNodeType:cdn" },
    { "id": "correct_flow", "description": "Request flows from LB → Server → Cache → DB", "points": 10, "rule": "hasPath:load-balancer->api-server->redis-cache->postgresql|mongodb" }
  ],
  "hints": [
    "Consider the read-to-write ratio: 100:1 means you need heavy read optimization",
    "What happens if your single database goes down?",
    "A cache layer can absorb most read traffic before it hits the database",
    "Multiple server instances behind a load balancer handle more concurrent users"
  ]
}
```

- [ ] **Step 2: Create Chat System challenge**

Create `src/data/challenges/chat-system.json`:

```json
{
  "id": "chat-system",
  "title": "Design a Chat System",
  "description": "Design a real-time messaging system like WhatsApp or Slack. Support 1:1 and group chats, message persistence, and online presence indicators.",
  "difficulty": "medium",
  "tags": ["real-time", "websockets", "messaging", "fanout"],
  "constraints": {
    "dailyActiveUsers": 50000000,
    "readWriteRatio": "1:1",
    "latencyP99": 100,
    "uptime": 99.99
  },
  "scenarios": [
    {
      "type": "traffic_spike",
      "multiplier": 5,
      "description": "Major event causes 5x message volume spike"
    },
    {
      "type": "node_failure",
      "target": "message-queue",
      "description": "Message queue broker goes down"
    },
    {
      "type": "network_partition",
      "description": "Network split between data centers"
    }
  ],
  "rubric": [
    { "id": "has_lb", "description": "Load balancer for connection distribution", "points": 10, "rule": "hasNodeType:load-balancer" },
    { "id": "has_queue", "description": "Message queue for async delivery", "points": 15, "rule": "hasNodeType:message-queue" },
    { "id": "has_db", "description": "Persistent message storage", "points": 10, "rule": "hasNodeType:postgresql|mongodb" },
    { "id": "has_cache", "description": "Cache for recent messages and presence", "points": 10, "rule": "hasNodeType:redis-cache" },
    { "id": "no_spof", "description": "No single point of failure", "points": 20, "rule": "noSPOF" },
    { "id": "multi_server", "description": "Multiple server instances for WebSocket handling", "points": 10, "rule": "hasMultipleReplicas:api-server" },
    { "id": "has_worker", "description": "Workers for async processing (notifications, fanout)", "points": 10, "rule": "hasNodeType:worker" },
    { "id": "queue_before_db", "description": "Queue buffers writes before database", "points": 15, "rule": "hasPath:api-server->message-queue->worker" }
  ],
  "hints": [
    "Chat is write-heavy — every message needs to be stored AND delivered in real-time",
    "A message queue decouples message ingestion from delivery and storage",
    "Workers can handle fan-out to group chat members asynchronously",
    "Redis is great for online presence tracking with TTL-based keys"
  ]
}
```

- [ ] **Step 3: Create News Feed challenge**

Create `src/data/challenges/news-feed.json`:

```json
{
  "id": "news-feed",
  "title": "Design a News Feed",
  "description": "Design a social media news feed like Facebook or Twitter. Users publish posts, and followers see them in a ranked feed. Support millions of users with varying follower counts.",
  "difficulty": "hard",
  "tags": ["fanout", "ranking", "caching", "read-heavy"],
  "constraints": {
    "dailyActiveUsers": 200000000,
    "readWriteRatio": "1000:1",
    "latencyP99": 300,
    "uptime": 99.99
  },
  "scenarios": [
    {
      "type": "traffic_spike",
      "multiplier": 20,
      "description": "Celebrity post causes 20x read spike on feed generation"
    },
    {
      "type": "node_failure",
      "target": "redis-cache",
      "description": "Cache cluster loses a node"
    },
    {
      "type": "cache_stampede",
      "description": "Feed cache expires for millions of users simultaneously"
    },
    {
      "type": "network_partition",
      "description": "Cross-region partition affects feed consistency"
    }
  ],
  "rubric": [
    { "id": "has_lb", "description": "Load balancer for traffic distribution", "points": 5, "rule": "hasNodeType:load-balancer" },
    { "id": "has_cache", "description": "Cache layer for feed materialization", "points": 15, "rule": "hasNodeType:redis-cache" },
    { "id": "has_queue", "description": "Message queue for async fanout", "points": 15, "rule": "hasNodeType:message-queue" },
    { "id": "has_db", "description": "Database for post storage", "points": 5, "rule": "hasNodeType:postgresql|mongodb" },
    { "id": "has_worker", "description": "Workers for feed generation/fanout", "points": 10, "rule": "hasNodeType:worker" },
    { "id": "no_spof", "description": "No single point of failure", "points": 15, "rule": "noSPOF" },
    { "id": "read_replicas", "description": "Database read replicas", "points": 10, "rule": "hasReadReplicas" },
    { "id": "has_cdn", "description": "CDN for media content delivery", "points": 10, "rule": "hasNodeType:cdn" },
    { "id": "has_blob", "description": "Blob storage for images/video", "points": 5, "rule": "hasNodeType:blob-storage" },
    { "id": "fanout_pipeline", "description": "Post → Queue → Worker → Cache pipeline", "points": 10, "rule": "hasPath:api-server->message-queue->worker->redis-cache" }
  ],
  "hints": [
    "Read-to-write ratio is 1000:1 — feed reads must be extremely fast",
    "Fan-out on write (pre-compute feeds) vs fan-out on read (compute at request time) — consider the trade-off",
    "Celebrity users with millions of followers need special handling",
    "CDN + blob storage for serving media keeps your API servers lean"
  ]
}
```

- [ ] **Step 4: Create challenge index**

Create `src/data/challenges/index.ts`:

```ts
import type { Challenge } from "@/engine/types";
import urlShortener from "./url-shortener.json";
import chatSystem from "./chat-system.json";
import newsFeed from "./news-feed.json";

export const CHALLENGES: Challenge[] = [
  urlShortener as Challenge,
  chatSystem as Challenge,
  newsFeed as Challenge,
];

export const CHALLENGE_MAP = new Map(
  CHALLENGES.map((c) => [c.id, c])
);
```

- [ ] **Step 5: Commit**

```bash
git add src/data/challenges/
git commit -m "feat: add 3 challenge configs — URL Shortener, Chat System, News Feed"
```

---

### Task 4: Zustand Stores

**Files:**
- Create: `src/store/playground-store.ts`
- Create: `src/store/simulation-store.ts`

- [ ] **Step 1: Create playground store**

Create `src/store/playground-store.ts`:

```ts
import { create } from "zustand";
import {
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from "@xyflow/react";
import type { ComponentNodeData, ComponentTypeId } from "@/engine/types";
import { COMPONENT_MAP } from "@/data/components";

export interface PlaygroundState {
  // Canvas state
  nodes: Node<ComponentNodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;

  // Challenge
  challengeId: string | null;

  // Node actions
  onNodesChange: OnNodesChange<Node<ComponentNodeData>>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (typeId: ComponentTypeId, position: { x: number; y: number }) => void;
  updateNodeConfig: (nodeId: string, key: string, value: number | string | boolean) => void;
  toggleNodeExpanded: (nodeId: string) => void;
  setSelectedNode: (nodeId: string | null) => void;
  deleteSelected: () => void;

  // Challenge
  setChallengeId: (id: string) => void;

  // Serialization
  getGraphJSON: () => { nodes: Node<ComponentNodeData>[]; edges: Edge[] };
  loadGraphJSON: (data: { nodes: Node<ComponentNodeData>[]; edges: Edge[] }) => void;
  reset: () => void;
}

let nodeCounter = 0;

export const usePlaygroundStore = create<PlaygroundState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  challengeId: null,

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection) => {
    set({ edges: addEdge({ ...connection, type: "animated-edge" }, get().edges) });
  },

  addNode: (typeId, position) => {
    const def = COMPONENT_MAP.get(typeId);
    if (!def) return;

    const defaults: Record<string, number | string | boolean> = {};
    for (const field of def.configFields) {
      defaults[field.key] = field.default;
    }

    const id = `${typeId}-${++nodeCounter}`;
    const newNode: Node<ComponentNodeData> = {
      id,
      type: "component-node",
      position,
      data: {
        typeId,
        label: def.label,
        config: defaults,
        expanded: false,
      },
    };

    set({ nodes: [...get().nodes, newNode] });
  },

  updateNodeConfig: (nodeId, key, value) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, config: { ...n.data.config, [key]: value } } }
          : n
      ),
    });
  },

  toggleNodeExpanded: (nodeId) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, expanded: !n.data.expanded } }
          : n
      ),
    });
  },

  setSelectedNode: (nodeId) => {
    set({ selectedNodeId: nodeId });
  },

  deleteSelected: () => {
    const { selectedNodeId, nodes, edges } = get();
    if (!selectedNodeId) return;
    set({
      nodes: nodes.filter((n) => n.id !== selectedNodeId),
      edges: edges.filter(
        (e) => e.source !== selectedNodeId && e.target !== selectedNodeId
      ),
      selectedNodeId: null,
    });
  },

  setChallengeId: (id) => set({ challengeId: id }),

  getGraphJSON: () => {
    const { nodes, edges } = get();
    return { nodes, edges };
  },

  loadGraphJSON: (data) => {
    set({ nodes: data.nodes, edges: data.edges, selectedNodeId: null });
  },

  reset: () => {
    nodeCounter = 0;
    set({ nodes: [], edges: [], selectedNodeId: null });
  },
}));
```

- [ ] **Step 2: Create simulation store**

Create `src/store/simulation-store.ts`:

```ts
import { create } from "zustand";
import type { CompileResult, NodeSimulationState } from "@/engine/types";

export type SimulationPhase = "idle" | "compiling" | "structural" | "scenarios" | "rubric" | "done";

export interface SimulationState {
  phase: SimulationPhase;
  result: CompileResult | null;
  nodeStates: Record<string, NodeSimulationState>;
  currentScenarioIndex: number;
  timelinePosition: number; // 0-1 for scrubber
  showResults: boolean;

  // Actions
  startCompile: () => void;
  setPhase: (phase: SimulationPhase) => void;
  setResult: (result: CompileResult) => void;
  setNodeStates: (states: Record<string, NodeSimulationState>) => void;
  setCurrentScenarioIndex: (index: number) => void;
  setTimelinePosition: (position: number) => void;
  toggleResults: () => void;
  resetSimulation: () => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  phase: "idle",
  result: null,
  nodeStates: {},
  currentScenarioIndex: 0,
  timelinePosition: 0,
  showResults: false,

  startCompile: () => set({ phase: "compiling", result: null, nodeStates: {}, showResults: false }),

  setPhase: (phase) => set({ phase }),

  setResult: (result) =>
    set({
      result,
      nodeStates: result.nodeStates,
      phase: "done",
      showResults: true,
    }),

  setNodeStates: (nodeStates) => set({ nodeStates }),

  setCurrentScenarioIndex: (index) => set({ currentScenarioIndex: index }),

  setTimelinePosition: (position) => set({ timelinePosition: position }),

  toggleResults: () => set((s) => ({ showResults: !s.showResults })),

  resetSimulation: () =>
    set({
      phase: "idle",
      result: null,
      nodeStates: {},
      currentScenarioIndex: 0,
      timelinePosition: 0,
      showResults: false,
    }),
}));
```

- [ ] **Step 3: Commit**

```bash
git add src/store/
git commit -m "feat: add Zustand stores for playground canvas state and simulation state"
```

---

### Task 5: Graph Utilities & Rule Engine

**Files:**
- Create: `src/engine/graph-utils.ts`
- Create: `src/engine/structural.ts`
- Create: `src/engine/scenarios.ts`
- Create: `src/engine/rubric.ts`
- Create: `src/engine/compiler.ts`
- Create: `src/engine/__tests__/structural.test.ts`
- Create: `src/engine/__tests__/rubric.test.ts`
- Create: `src/engine/__tests__/compiler.test.ts`

- [ ] **Step 1: Write graph utility tests**

Create `src/engine/__tests__/graph-utils.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import {
  findAllPaths,
  getNodeNeighbors,
  findOrphanedNodes,
  findSPOFs,
  computeEffectiveThroughput,
} from "../graph-utils";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData } from "../types";

// Helper to make test nodes
function makeNode(id: string, typeId: string, config: Record<string, unknown> = {}): Node<ComponentNodeData> {
  return {
    id,
    type: "component-node",
    position: { x: 0, y: 0 },
    data: {
      typeId: typeId as ComponentNodeData["typeId"],
      label: typeId,
      config: config as Record<string, number | string | boolean>,
      expanded: false,
    },
  };
}

function makeEdge(source: string, target: string): Edge {
  return { id: `${source}-${target}`, source, target };
}

describe("getNodeNeighbors", () => {
  it("returns downstream neighbors", () => {
    const edges = [makeEdge("a", "b"), makeEdge("a", "c"), makeEdge("b", "c")];
    expect(getNodeNeighbors("a", edges, "downstream")).toEqual(["b", "c"]);
    expect(getNodeNeighbors("b", edges, "downstream")).toEqual(["c"]);
    expect(getNodeNeighbors("c", edges, "downstream")).toEqual([]);
  });

  it("returns upstream neighbors", () => {
    const edges = [makeEdge("a", "b"), makeEdge("a", "c")];
    expect(getNodeNeighbors("b", edges, "upstream")).toEqual(["a"]);
    expect(getNodeNeighbors("a", edges, "upstream")).toEqual([]);
  });
});

describe("findOrphanedNodes", () => {
  it("finds nodes with no connections", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "postgresql"), makeNode("c", "redis-cache")];
    const edges = [makeEdge("a", "b")];
    expect(findOrphanedNodes(nodes, edges)).toEqual(["c"]);
  });

  it("returns empty when all nodes connected", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "postgresql")];
    const edges = [makeEdge("a", "b")];
    expect(findOrphanedNodes(nodes, edges)).toEqual([]);
  });
});

describe("findSPOFs", () => {
  it("detects single point of failure", () => {
    // LB -> Server -> DB (server is single, but so is LB and DB if only 1)
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("srv", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql", { readReplicas: 0 }),
    ];
    const edges = [makeEdge("lb", "srv"), makeEdge("srv", "db")];
    const spofs = findSPOFs(nodes, edges);
    // All are single instances on the critical path
    expect(spofs.length).toBeGreaterThan(0);
  });
});

describe("findAllPaths", () => {
  it("finds paths between source and target types", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("srv", "api-server"),
      makeNode("cache", "redis-cache"),
      makeNode("db", "postgresql"),
    ];
    const edges = [makeEdge("lb", "srv"), makeEdge("srv", "cache"), makeEdge("cache", "db")];
    const paths = findAllPaths("lb", "db", nodes, edges);
    expect(paths).toHaveLength(1);
    expect(paths[0]).toEqual(["lb", "srv", "cache", "db"]);
  });
});

describe("computeEffectiveThroughput", () => {
  it("multiplies base throughput by replicas", () => {
    const node = makeNode("srv", "api-server", { replicas: 3, throughput: 2000 });
    expect(computeEffectiveThroughput(node)).toBe(6000);
  });

  it("uses default throughput when no replicas config", () => {
    const node = makeNode("lb", "load-balancer");
    expect(computeEffectiveThroughput(node)).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test -- src/engine/__tests__/graph-utils.test.ts
```

Expected: FAIL — module `../graph-utils` does not exist.

- [ ] **Step 3: Implement graph utilities**

Create `src/engine/graph-utils.ts`:

```ts
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, ComponentTypeId } from "./types";
import { COMPONENT_MAP } from "@/data/components";

/**
 * Get downstream or upstream neighbors of a node.
 */
export function getNodeNeighbors(
  nodeId: string,
  edges: Edge[],
  direction: "downstream" | "upstream"
): string[] {
  if (direction === "downstream") {
    return edges.filter((e) => e.source === nodeId).map((e) => e.target);
  }
  return edges.filter((e) => e.target === nodeId).map((e) => e.source);
}

/**
 * Find nodes that have no edges (neither source nor target).
 */
export function findOrphanedNodes(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[] {
  const connected = new Set<string>();
  for (const e of edges) {
    connected.add(e.source);
    connected.add(e.target);
  }
  return nodes.filter((n) => !connected.has(n.id)).map((n) => n.id);
}

/**
 * DFS to find all paths from a source node to a target node.
 */
export function findAllPaths(
  sourceId: string,
  targetId: string,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[][] {
  const results: string[][] = [];
  const visited = new Set<string>();

  function dfs(current: string, path: string[]) {
    if (current === targetId) {
      results.push([...path]);
      return;
    }
    visited.add(current);
    const neighbors = getNodeNeighbors(current, edges, "downstream");
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        dfs(neighbor, [...path, neighbor]);
      }
    }
    visited.delete(current);
  }

  dfs(sourceId, [sourceId]);
  return results;
}

/**
 * Find paths between node types (by typeId).
 * Returns paths where source matches sourceType and target matches targetType.
 */
export function findPathsBetweenTypes(
  sourceType: ComponentTypeId,
  targetType: ComponentTypeId,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[][] {
  const sources = nodes.filter((n) => n.data.typeId === sourceType);
  const targets = nodes.filter((n) => n.data.typeId === targetType);
  const paths: string[][] = [];

  for (const src of sources) {
    for (const tgt of targets) {
      paths.push(...findAllPaths(src.id, tgt.id, nodes, edges));
    }
  }
  return paths;
}

/**
 * Get the effective replicas count for a node.
 */
function getReplicaCount(node: Node<ComponentNodeData>): number {
  const config = node.data.config;
  if (typeof config.replicas === "number") return config.replicas;
  if (typeof config.replicaSetSize === "number") return config.replicaSetSize;
  if (typeof config.readReplicas === "number") return 1 + config.readReplicas; // primary + replicas
  return 1;
}

/**
 * Detect single points of failure.
 * A node is a SPOF if: it's on every path between entry and exit points,
 * AND it has only 1 effective instance (no replicas, no redundancy).
 */
export function findSPOFs(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[] {
  const spofs: string[] = [];

  for (const node of nodes) {
    const replicaCount = getReplicaCount(node);
    if (replicaCount > 1) continue;

    // Check if removing this node disconnects any paths
    const otherNodes = nodes.filter((n) => n.id !== node.id);
    const otherEdges = edges.filter(
      (e) => e.source !== node.id && e.target !== node.id
    );

    const upstream = getNodeNeighbors(node.id, edges, "upstream");
    const downstream = getNodeNeighbors(node.id, edges, "downstream");

    // If this node has both upstream and downstream connections,
    // check if removing it breaks connectivity
    if (upstream.length > 0 && downstream.length > 0) {
      let pathExists = false;
      for (const up of upstream) {
        for (const down of downstream) {
          const paths = findAllPaths(up, down, otherNodes, otherEdges);
          if (paths.length > 0) {
            pathExists = true;
            break;
          }
        }
        if (pathExists) break;
      }
      if (!pathExists) {
        spofs.push(node.id);
      }
    }

    // Entry/exit nodes (no upstream or no downstream) with replica count 1
    // are also SPOFs if they're the only node of their type
    if (upstream.length === 0 || downstream.length === 0) {
      const sameType = nodes.filter((n) => n.data.typeId === node.data.typeId);
      if (sameType.length === 1 && replicaCount <= 1) {
        spofs.push(node.id);
      }
    }
  }

  return [...new Set(spofs)];
}

/**
 * Compute the effective throughput of a node (base × replicas).
 */
export function computeEffectiveThroughput(
  node: Node<ComponentNodeData>
): number {
  const def = COMPONENT_MAP.get(node.data.typeId);
  if (!def) return 0;

  const replicaCount = getReplicaCount(node);
  const baseThroughput =
    typeof node.data.config.throughput === "number"
      ? node.data.config.throughput
      : def.defaultThroughput;

  return baseThroughput * replicaCount;
}

/**
 * Check if a path exists matching a type sequence.
 * typeSequence: e.g. ["load-balancer", "api-server", "redis-cache", "postgresql"]
 */
export function hasPathMatchingTypes(
  typeSequence: ComponentTypeId[],
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): boolean {
  if (typeSequence.length < 2) return true;

  const nodesOfType = (typeId: ComponentTypeId) =>
    nodes.filter((n) => n.data.typeId === typeId);

  // Check consecutive pairs
  for (let i = 0; i < typeSequence.length - 1; i++) {
    const fromNodes = nodesOfType(typeSequence[i]);
    const toNodes = nodesOfType(typeSequence[i + 1]);

    let connected = false;
    for (const from of fromNodes) {
      for (const to of toNodes) {
        const paths = findAllPaths(from.id, to.id, nodes, edges);
        if (paths.length > 0) {
          connected = true;
          break;
        }
      }
      if (connected) break;
    }

    if (!connected) return false;
  }

  return true;
}
```

- [ ] **Step 4: Run graph utils tests**

```bash
npm test -- src/engine/__tests__/graph-utils.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Write structural analysis tests**

Create `src/engine/__tests__/structural.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { analyzeStructure } from "../structural";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, Challenge } from "../types";

function makeNode(id: string, typeId: string, config: Record<string, unknown> = {}): Node<ComponentNodeData> {
  return {
    id,
    type: "component-node",
    position: { x: 0, y: 0 },
    data: {
      typeId: typeId as ComponentNodeData["typeId"],
      label: typeId,
      config: config as Record<string, number | string | boolean>,
      expanded: false,
    },
  };
}

function makeEdge(source: string, target: string): Edge {
  return { id: `${source}-${target}`, source, target };
}

describe("analyzeStructure", () => {
  it("detects orphaned nodes", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "redis-cache")];
    const edges: Edge[] = [];
    const issues = analyzeStructure(nodes, edges);
    const orphanIssues = issues.filter((i) => i.type === "orphaned");
    expect(orphanIssues.length).toBeGreaterThan(0);
  });

  it("detects SPOFs", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("srv", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql", { readReplicas: 0 }),
    ];
    const edges = [makeEdge("lb", "srv"), makeEdge("srv", "db")];
    const issues = analyzeStructure(nodes, edges);
    const spofIssues = issues.filter((i) => i.type === "spof");
    expect(spofIssues.length).toBeGreaterThan(0);
  });

  it("returns no issues for well-designed system", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("srv", "api-server", { replicas: 3 }),
      makeNode("cache", "redis-cache", { sentinel: true }),
      makeNode("db", "postgresql", { readReplicas: 2 }),
    ];
    const edges = [
      makeEdge("lb", "srv"),
      makeEdge("srv", "cache"),
      makeEdge("cache", "db"),
    ];
    const issues = analyzeStructure(nodes, edges);
    const spofIssues = issues.filter((i) => i.type === "spof");
    // Fewer SPOFs because of replicas
    expect(spofIssues.length).toBeLessThanOrEqual(1); // LB might still be SPOF
  });
});
```

- [ ] **Step 6: Implement structural analysis**

Create `src/engine/structural.ts`:

```ts
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, StructuralIssue } from "./types";
import { findOrphanedNodes, findSPOFs } from "./graph-utils";

export function analyzeStructure(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): StructuralIssue[] {
  const issues: StructuralIssue[] = [];

  // Check for orphaned nodes
  const orphaned = findOrphanedNodes(nodes, edges);
  for (const nodeId of orphaned) {
    const node = nodes.find((n) => n.id === nodeId);
    issues.push({
      type: "orphaned",
      nodeIds: [nodeId],
      message: `${node?.data.label ?? nodeId} is not connected to any other component`,
      severity: "warning",
    });
  }

  // Check for single points of failure
  const spofs = findSPOFs(nodes, edges);
  for (const nodeId of spofs) {
    const node = nodes.find((n) => n.id === nodeId);
    issues.push({
      type: "spof",
      nodeIds: [nodeId],
      message: `${node?.data.label ?? nodeId} is a single point of failure — no redundancy`,
      severity: "error",
    });
  }

  // Check for disconnected subgraphs (no path from any entry to any exit)
  if (nodes.length > 1 && edges.length === 0) {
    issues.push({
      type: "no_path",
      nodeIds: nodes.map((n) => n.id),
      message: "No connections between components — connect them with edges",
      severity: "error",
    });
  }

  return issues;
}
```

- [ ] **Step 7: Run structural tests**

```bash
npm test -- src/engine/__tests__/structural.test.ts
```

Expected: All tests PASS.

- [ ] **Step 8: Implement scenario simulation**

Create `src/engine/scenarios.ts`:

```ts
import type { Node, Edge } from "@xyflow/react";
import type {
  ComponentNodeData,
  Scenario,
  ScenarioResult,
  NodeSimulationState,
  ChallengeConstraints,
} from "./types";
import { computeEffectiveThroughput, getNodeNeighbors } from "./graph-utils";
import { COMPONENT_MAP } from "@/data/components";

function parseReadWriteRatio(ratio: string): { reads: number; writes: number } {
  const [r, w] = ratio.split(":").map(Number);
  return { reads: r, writes: w };
}

function computeBaseRPS(constraints: ChallengeConstraints): number {
  // DAU → rough requests per second
  // Assume each user makes ~10 requests per day on average
  return Math.floor((constraints.dailyActiveUsers * 10) / 86400);
}

function buildNodeStates(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  incomingRPS: number
): Record<string, NodeSimulationState> {
  const states: Record<string, NodeSimulationState> = {};

  // Find entry nodes (no upstream connections)
  const entryNodes = nodes.filter(
    (n) => getNodeNeighbors(n.id, edges, "upstream").length === 0
  );

  // BFS from entry nodes, propagating load
  const queue: { nodeId: string; load: number }[] = entryNodes.map((n) => ({
    nodeId: n.id,
    load: incomingRPS / Math.max(entryNodes.length, 1),
  }));

  const visited = new Set<string>();

  while (queue.length > 0) {
    const { nodeId, load } = queue.shift()!;
    if (visited.has(nodeId)) {
      // Accumulate load if revisited
      if (states[nodeId]) {
        states[nodeId].currentLoad += load;
      }
      continue;
    }
    visited.add(nodeId);

    const node = nodes.find((n) => n.id === nodeId);
    if (!node) continue;

    const maxCapacity = computeEffectiveThroughput(node);
    const utilization = load / maxCapacity;

    let health: NodeSimulationState["health"] = "healthy";
    let statusMessage = `Handling ${Math.floor(load).toLocaleString()} rps`;

    if (utilization > 1) {
      health = "failing";
      statusMessage = `Overloaded: ${Math.floor(load).toLocaleString()}/${maxCapacity.toLocaleString()} rps`;
    } else if (utilization > 0.8) {
      health = "warning";
      statusMessage = `Near capacity: ${Math.floor(load).toLocaleString()}/${maxCapacity.toLocaleString()} rps`;
    }

    states[nodeId] = {
      health,
      statusMessage,
      currentLoad: load,
      maxCapacity,
      isSPOF: false,
      badges: health === "failing" ? ["OVERLOADED"] : [],
    };

    // Propagate load to downstream nodes
    const downstream = getNodeNeighbors(nodeId, edges, "downstream");
    const loadPerChild = load / Math.max(downstream.length, 1);
    for (const childId of downstream) {
      queue.push({ nodeId: childId, load: loadPerChild });
    }
  }

  return states;
}

export function simulateScenario(
  scenario: Scenario,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  constraints: ChallengeConstraints
): ScenarioResult {
  const baseRPS = computeBaseRPS(constraints);

  switch (scenario.type) {
    case "traffic_spike": {
      const spikeRPS = baseRPS * (scenario.multiplier ?? 10);
      const affectedNodes = buildNodeStates(nodes, edges, spikeRPS);
      const anyFailing = Object.values(affectedNodes).some(
        (s) => s.health === "failing"
      );
      return {
        scenario,
        passed: !anyFailing,
        affectedNodes,
        description: anyFailing
          ? `System fails under ${scenario.multiplier ?? 10}x traffic spike (${spikeRPS.toLocaleString()} rps)`
          : `System handles ${scenario.multiplier ?? 10}x traffic spike (${spikeRPS.toLocaleString()} rps)`,
      };
    }

    case "node_failure": {
      // Remove the target node type and see if system still works
      const targetType = scenario.target;
      const targetNodes = nodes.filter((n) => n.data.typeId === targetType);

      if (targetNodes.length === 0) {
        return {
          scenario,
          passed: true,
          affectedNodes: {},
          description: `No ${targetType} node to fail — scenario N/A`,
        };
      }

      // Simulate removing one instance of the target node
      const removedNode = targetNodes[0];
      const remainingNodes = nodes.filter((n) => n.id !== removedNode.id);
      const remainingEdges = edges.filter(
        (e) => e.source !== removedNode.id && e.target !== removedNode.id
      );

      const affectedNodes = buildNodeStates(
        remainingNodes,
        remainingEdges,
        baseRPS
      );

      // Check if any path from entry to storage still exists
      const entryNodes = remainingNodes.filter(
        (n) => getNodeNeighbors(n.id, remainingEdges, "upstream").length === 0
      );
      const hasAnyPath = entryNodes.length > 0 && Object.keys(affectedNodes).length > 0;

      const passed = hasAnyPath && !Object.values(affectedNodes).some((s) => s.health === "failing");

      return {
        scenario,
        passed,
        affectedNodes,
        description: passed
          ? `System survives ${removedNode.data.label} failure with failover`
          : `System breaks when ${removedNode.data.label} goes down — no failover`,
      };
    }

    case "cache_stampede": {
      // Simulate all traffic bypassing cache and hitting DB directly
      const cacheNodes = nodes.filter((n) => n.data.typeId === "redis-cache");
      if (cacheNodes.length === 0) {
        const affectedNodes = buildNodeStates(nodes, edges, baseRPS);
        return {
          scenario,
          passed: false,
          affectedNodes,
          description: "No cache layer — all reads hit database directly",
        };
      }

      // Route all traffic through DB as if cache missed
      const dbNodes = nodes.filter(
        (n) => n.data.typeId === "postgresql" || n.data.typeId === "mongodb"
      );
      const affectedNodes = buildNodeStates(nodes, edges, baseRPS * 2);

      // Check if DB nodes are overwhelmed
      const dbOverloaded = dbNodes.some(
        (db) => affectedNodes[db.id]?.health === "failing"
      );

      return {
        scenario,
        passed: !dbOverloaded,
        affectedNodes,
        description: dbOverloaded
          ? "Cache stampede overwhelms database — consider TTL jitter or lock-based refresh"
          : "System handles cache stampede with sufficient database capacity",
      };
    }

    case "network_partition": {
      // Simplified: check if system has redundancy across paths
      const affectedNodes = buildNodeStates(nodes, edges, baseRPS);
      const hasRedundantPaths = nodes.some((n) => {
        const downstream = getNodeNeighbors(n.id, edges, "downstream");
        return downstream.length > 1;
      });

      return {
        scenario,
        passed: hasRedundantPaths,
        affectedNodes,
        description: hasRedundantPaths
          ? "System has redundant paths — can survive partial network partition"
          : "No redundant paths — network partition causes full outage",
      };
    }

    default:
      return {
        scenario,
        passed: false,
        affectedNodes: {},
        description: "Unknown scenario type",
      };
  }
}

export function runAllScenarios(
  scenarios: Scenario[],
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  constraints: ChallengeConstraints
): ScenarioResult[] {
  return scenarios.map((s) => simulateScenario(s, nodes, edges, constraints));
}
```

- [ ] **Step 9: Implement rubric scoring**

Create `src/engine/rubric.ts`:

```ts
import type { Node, Edge } from "@xyflow/react";
import type {
  ComponentNodeData,
  ComponentTypeId,
  RubricItem,
  RubricResult,
} from "./types";
import { hasPathMatchingTypes } from "./graph-utils";

function hasNodeType(
  typeIds: string,
  nodes: Node<ComponentNodeData>[]
): boolean {
  const types = typeIds.split("|") as ComponentTypeId[];
  return types.some((t) => nodes.some((n) => n.data.typeId === t));
}

function noSPOF(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): boolean {
  // Import inline to avoid circular deps at module level
  const { findSPOFs } = require("./graph-utils");
  return findSPOFs(nodes, edges).length === 0;
}

function hasReadReplicas(nodes: Node<ComponentNodeData>[]): boolean {
  return nodes.some((n) => {
    const replicas = n.data.config.readReplicas;
    return typeof replicas === "number" && replicas > 0;
  });
}

function hasMultipleReplicas(
  typeId: string,
  nodes: Node<ComponentNodeData>[]
): boolean {
  return nodes
    .filter((n) => n.data.typeId === typeId)
    .some((n) => {
      const replicas = n.data.config.replicas;
      return typeof replicas === "number" && replicas > 1;
    });
}

function cacheBeforeDB(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): boolean {
  const cacheTypes: ComponentTypeId[] = ["redis-cache"];
  const dbTypes: ComponentTypeId[] = ["postgresql", "mongodb"];

  for (const ct of cacheTypes) {
    for (const dt of dbTypes) {
      if (
        hasPathMatchingTypes(
          ["api-server", ct, dt] as ComponentTypeId[],
          nodes,
          edges
        )
      ) {
        return true;
      }
    }
  }
  return false;
}

function hasPath(
  pathSpec: string,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): boolean {
  // Parse "load-balancer->api-server->redis-cache->postgresql|mongodb"
  const segments = pathSpec.split("->");
  const typeSequence: ComponentTypeId[][] = segments.map(
    (s) => s.split("|") as ComponentTypeId[]
  );

  // Check if any combination of types in the sequence has a valid path
  function checkCombination(index: number, soFar: ComponentTypeId[]): boolean {
    if (index === typeSequence.length) {
      return hasPathMatchingTypes(soFar, nodes, edges);
    }
    for (const t of typeSequence[index]) {
      if (checkCombination(index + 1, [...soFar, t])) return true;
    }
    return false;
  }

  return checkCombination(0, []);
}

export function evaluateRubric(
  rubricItems: RubricItem[],
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): RubricResult[] {
  return rubricItems.map((item) => {
    let passed = false;

    const rule = item.rule;

    if (rule.startsWith("hasNodeType:")) {
      passed = hasNodeType(rule.slice("hasNodeType:".length), nodes);
    } else if (rule === "noSPOF") {
      passed = noSPOF(nodes, edges);
    } else if (rule === "hasReadReplicas") {
      passed = hasReadReplicas(nodes);
    } else if (rule.startsWith("hasMultipleReplicas:")) {
      passed = hasMultipleReplicas(
        rule.slice("hasMultipleReplicas:".length),
        nodes
      );
    } else if (rule === "cacheBeforeDB") {
      passed = cacheBeforeDB(nodes, edges);
    } else if (rule.startsWith("hasPath:")) {
      passed = hasPath(rule.slice("hasPath:".length), nodes, edges);
    }

    return {
      item,
      passed,
      earnedPoints: passed ? item.points : 0,
    };
  });
}
```

- [ ] **Step 10: Implement compiler orchestrator**

Create `src/engine/compiler.ts`:

```ts
import type { Node, Edge } from "@xyflow/react";
import type {
  ComponentNodeData,
  Challenge,
  CompileResult,
  NodeSimulationState,
} from "./types";
import { analyzeStructure } from "./structural";
import { runAllScenarios } from "./scenarios";
import { evaluateRubric } from "./rubric";
import { findSPOFs } from "./graph-utils";

export function compile(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  challenge: Challenge
): CompileResult {
  // Phase 1: Structural analysis
  const structuralIssues = analyzeStructure(nodes, edges);

  // Phase 2: Scenario simulation
  const scenarioResults = runAllScenarios(
    challenge.scenarios,
    nodes,
    edges,
    challenge.constraints
  );

  // Phase 3: Rubric scoring
  const rubricResults = evaluateRubric(challenge.rubric, nodes, edges);

  // Aggregate scores
  const totalScore = rubricResults.reduce((sum, r) => sum + r.earnedPoints, 0);
  const maxScore = rubricResults.reduce((sum, r) => sum + r.item.points, 0);

  // Merge node states from all scenarios
  const nodeStates: Record<string, NodeSimulationState> = {};
  const spofs = findSPOFs(nodes, edges);

  // Use the worst state from any scenario for each node
  for (const result of scenarioResults) {
    for (const [nodeId, state] of Object.entries(result.affectedNodes)) {
      const existing = nodeStates[nodeId];
      if (
        !existing ||
        healthPriority(state.health) > healthPriority(existing.health)
      ) {
        nodeStates[nodeId] = { ...state };
      }
    }
  }

  // Mark SPOFs
  for (const spofId of spofs) {
    if (nodeStates[spofId]) {
      nodeStates[spofId].isSPOF = true;
      if (!nodeStates[spofId].badges.includes("SPOF")) {
        nodeStates[spofId].badges.push("SPOF");
      }
    } else {
      // Node wasn't in any scenario result, create a default state
      const node = nodes.find((n) => n.id === spofId);
      nodeStates[spofId] = {
        health: "warning",
        statusMessage: `${node?.data.label ?? spofId} is a single point of failure`,
        currentLoad: 0,
        maxCapacity: 0,
        isSPOF: true,
        badges: ["SPOF"],
      };
    }
  }

  // Overall health
  const healths = Object.values(nodeStates).map((s) => s.health);
  let overallHealth: CompileResult["overallHealth"] = "healthy";
  if (healths.includes("failing")) overallHealth = "failing";
  else if (healths.includes("warning")) overallHealth = "warning";

  return {
    structuralIssues,
    scenarioResults,
    rubricResults,
    totalScore,
    maxScore,
    overallHealth,
    nodeStates,
  };
}

function healthPriority(health: NodeSimulationState["health"]): number {
  switch (health) {
    case "healthy":
      return 0;
    case "warning":
      return 1;
    case "failing":
      return 2;
  }
}
```

- [ ] **Step 11: Write compiler integration test**

Create `src/engine/__tests__/compiler.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { compile } from "../compiler";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, Challenge } from "../types";
import urlShortener from "@/data/challenges/url-shortener.json";

function makeNode(
  id: string,
  typeId: string,
  config: Record<string, unknown> = {}
): Node<ComponentNodeData> {
  return {
    id,
    type: "component-node",
    position: { x: 0, y: 0 },
    data: {
      typeId: typeId as ComponentNodeData["typeId"],
      label: typeId,
      config: config as Record<string, number | string | boolean>,
      expanded: false,
    },
  };
}

function makeEdge(source: string, target: string): Edge {
  return { id: `${source}-${target}`, source, target };
}

describe("compile", () => {
  const challenge = urlShortener as Challenge;

  it("scores a minimal bad design low", () => {
    const nodes = [makeNode("srv", "api-server", { replicas: 1 })];
    const edges: Edge[] = [];
    const result = compile(nodes, edges, challenge);

    expect(result.totalScore).toBeLessThan(30);
    expect(result.structuralIssues.length).toBeGreaterThan(0);
  });

  it("scores a well-designed system high", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("srv", "api-server", { replicas: 3, throughput: 5000 }),
      makeNode("cache", "redis-cache", { memory: 10, sentinel: true }),
      makeNode("db", "postgresql", { readReplicas: 2, maxConnections: 1000 }),
      makeNode("cdn", "cdn", { regions: 5 }),
    ];
    const edges = [
      makeEdge("cdn", "lb"),
      makeEdge("lb", "srv"),
      makeEdge("srv", "cache"),
      makeEdge("cache", "db"),
    ];
    const result = compile(nodes, edges, challenge);

    expect(result.totalScore).toBeGreaterThan(50);
    expect(result.rubricResults.filter((r) => r.passed).length).toBeGreaterThan(3);
  });

  it("detects SPOFs and marks them in node states", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("srv", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql", { readReplicas: 0 }),
    ];
    const edges = [makeEdge("lb", "srv"), makeEdge("srv", "db")];
    const result = compile(nodes, edges, challenge);

    const spofNodes = Object.entries(result.nodeStates).filter(
      ([, state]) => state.isSPOF
    );
    expect(spofNodes.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 12: Run all engine tests**

```bash
npm test -- src/engine/
```

Expected: All tests PASS.

- [ ] **Step 13: Commit**

```bash
git add src/engine/
git commit -m "feat: implement compile engine — structural analysis, scenario simulation, rubric scoring with tests"
```

---

### Task 6: Custom Component Node

**Files:**
- Create: `src/components/canvas/ComponentNode.tsx`

- [ ] **Step 1: Build the ComponentNode with collapsed/expanded/compile states**

Create `src/components/canvas/ComponentNode.tsx`:

```tsx
"use client";

import { memo, useMemo } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { motion, AnimatePresence } from "framer-motion";
import type { ComponentNodeData, NodeHealth } from "@/engine/types";
import { COMPONENT_MAP } from "@/data/components";
import { usePlaygroundStore } from "@/store/playground-store";
import { useSimulationStore } from "@/store/simulation-store";

const CATEGORY_COLORS: Record<string, { accent: string; dim: string }> = {
  network: { accent: "var(--accent-blue)", dim: "var(--accent-blue-dim)" },
  compute: { accent: "var(--accent-green)", dim: "var(--accent-green-dim)" },
  storage: { accent: "var(--accent-orange)", dim: "var(--accent-orange-dim)" },
  messaging: { accent: "var(--accent-purple)", dim: "var(--accent-purple-dim)" },
};

const HEALTH_COLORS: Record<NodeHealth, string> = {
  healthy: "var(--accent-green)",
  warning: "var(--accent-orange)",
  failing: "var(--accent-red)",
};

function NumberStepper({
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        className="w-5 h-5 rounded bg-[var(--bg-tertiary)] border border-[var(--border-default)] text-[var(--text-secondary)] text-xs flex items-center justify-center hover:border-[var(--border-hover)]"
        onClick={(e) => {
          e.stopPropagation();
          onChange(Math.max(min, value - step));
        }}
      >
        -
      </button>
      <span className="text-xs font-mono text-[var(--text-primary)] min-w-[24px] text-center">
        {value}
        {unit ? <span className="text-[var(--text-tertiary)] ml-0.5">{unit}</span> : null}
      </span>
      <button
        className="w-5 h-5 rounded bg-[var(--bg-tertiary)] border border-[var(--border-default)] text-[var(--text-secondary)] text-xs flex items-center justify-center hover:border-[var(--border-hover)]"
        onClick={(e) => {
          e.stopPropagation();
          onChange(Math.min(max, value + step));
        }}
      >
        +
      </button>
    </div>
  );
}

function Toggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      className="w-7 h-4 rounded-full relative transition-colors"
      style={{ background: value ? "var(--accent-blue)" : "var(--bg-tertiary)" }}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!value);
      }}
    >
      <div
        className="w-3 h-3 rounded-full absolute top-0.5 transition-[left]"
        style={{
          background: value ? "#fff" : "var(--text-secondary)",
          left: value ? 14 : 2,
        }}
      />
    </button>
  );
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      className="bg-[var(--bg-tertiary)] border border-[var(--border-default)] rounded px-1.5 py-0.5 text-xs text-[var(--text-primary)] cursor-pointer hover:border-[var(--border-hover)]"
      value={value}
      onChange={(e) => {
        e.stopPropagation();
        onChange(e.target.value);
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function ComponentNodeInner({ id, data }: NodeProps<Node<ComponentNodeData>>) {
  const def = COMPONENT_MAP.get(data.typeId);
  const toggleExpanded = usePlaygroundStore((s) => s.toggleNodeExpanded);
  const updateConfig = usePlaygroundStore((s) => s.updateNodeConfig);
  const selectedNodeId = usePlaygroundStore((s) => s.selectedNodeId);
  const setSelectedNode = usePlaygroundStore((s) => s.setSelectedNode);
  const simulationNodeStates = useSimulationStore((s) => s.nodeStates);
  const simPhase = useSimulationStore((s) => s.phase);

  const isSelected = selectedNodeId === id;
  const simState = simulationNodeStates[id];
  const isSimulating = simPhase !== "idle";
  const colors = def ? CATEGORY_COLORS[def.category] : CATEGORY_COLORS.network;

  // Group config fields by section
  const sections = useMemo(() => {
    if (!def) return {};
    const grouped: Record<string, typeof def.configFields> = {};
    for (const field of def.configFields) {
      if (!grouped[field.section]) grouped[field.section] = [];
      grouped[field.section].push(field);
    }
    return grouped;
  }, [def]);

  // Build summary string
  const summary = useMemo(() => {
    if (!def) return "";
    let s = def.summaryTemplate;
    for (const [key, value] of Object.entries(data.config)) {
      s = s.replace(`{${key}}`, String(value));
    }
    return s;
  }, [def, data.config]);

  // Badge text
  const badgeText = useMemo(() => {
    if (!def) return "";
    if (data.typeId === "api-server" || data.typeId === "worker") {
      const replicas = data.config.replicas ?? 1;
      return `×${replicas}`;
    }
    return def.badge;
  }, [def, data.typeId, data.config]);

  if (!def) return null;

  const borderColor = isSimulating && simState
    ? HEALTH_COLORS[simState.health]
    : isSelected
      ? "var(--accent-blue)"
      : "var(--border-default)";

  const boxShadow = isSimulating && simState
    ? `0 0 12px ${HEALTH_COLORS[simState.health]}25`
    : isSelected
      ? "0 0 0 2px var(--accent-blue-dim)"
      : "none";

  return (
    <div
      className="bg-[var(--bg-secondary)] rounded-lg min-w-[240px] max-w-[280px] text-[13px] transition-[border-color,box-shadow] duration-150 cursor-pointer"
      style={{ border: `1px solid ${borderColor}`, boxShadow }}
      onClick={() => {
        setSelectedNode(id);
        toggleExpanded(id);
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-[var(--border-default)] !border-[1.5px] !border-[var(--border-hover)] hover:!bg-[var(--accent-blue)] hover:!border-[var(--accent-blue)]"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-[var(--border-default)] !border-[1.5px] !border-[var(--border-hover)] hover:!bg-[var(--accent-blue)] hover:!border-[var(--accent-blue)]"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[var(--border-subtle)]">
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center text-sm flex-shrink-0"
          style={{ background: colors.dim, color: colors.accent }}
        >
          {def.icon}
        </div>
        <span className="font-medium text-[var(--text-primary)] flex-1 truncate">
          {data.label}
        </span>

        {isSimulating && simState ? (
          <>
            {simState.badges.map((badge) => (
              <span
                key={badge}
                className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                style={{
                  background: "var(--accent-red-dim)",
                  color: "var(--accent-red)",
                }}
              >
                {badge}
              </span>
            ))}
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background: HEALTH_COLORS[simState.health],
                boxShadow: `0 0 6px ${HEALTH_COLORS[simState.health]}80`,
              }}
            />
          </>
        ) : (
          <>
            <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
              {badgeText}
            </span>
            <span
              className="text-[var(--text-tertiary)] text-xs transition-transform duration-200"
              style={{ transform: data.expanded ? "rotate(90deg)" : "none" }}
            >
              ▶
            </span>
          </>
        )}
      </div>

      {/* Summary (collapsed) or status during simulation */}
      {!data.expanded && (
        <div className="px-3 py-1.5 text-[11px] text-[var(--text-secondary)]">
          {isSimulating && simState ? (
            <span style={{ color: HEALTH_COLORS[simState.health] }}>
              {simState.statusMessage}
            </span>
          ) : (
            summary
          )}
        </div>
      )}

      {/* Expanded detail */}
      <AnimatePresence>
        {data.expanded && !isSimulating && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            {Object.entries(sections).map(([sectionName, fields]) => (
              <div
                key={sectionName}
                className="px-3 py-2 border-t border-[var(--border-subtle)]"
              >
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-1.5">
                  {sectionName}
                </div>
                {fields.map((field) => (
                  <div
                    key={field.key}
                    className="flex items-center justify-between py-1 text-xs text-[var(--text-secondary)]"
                  >
                    <span>{field.label}</span>
                    {field.type === "number" && (
                      <NumberStepper
                        value={(data.config[field.key] as number) ?? field.default}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        unit={field.unit}
                        onChange={(v) => updateConfig(id, field.key, v)}
                      />
                    )}
                    {field.type === "toggle" && (
                      <Toggle
                        value={(data.config[field.key] as boolean) ?? field.default}
                        onChange={(v) => updateConfig(id, field.key, v)}
                      />
                    )}
                    {field.type === "select" && (
                      <Select
                        value={(data.config[field.key] as string) ?? field.default}
                        options={field.options}
                        onChange={(v) => updateConfig(id, field.key, v)}
                      />
                    )}
                  </div>
                ))}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const ComponentNode = memo(ComponentNodeInner);
```

- [ ] **Step 2: Commit**

```bash
git add src/components/canvas/ComponentNode.tsx
git commit -m "feat: build ComponentNode with collapsed/expanded/compile states and inline config controls"
```

---

### Task 7: Canvas, Palette & Playground Page

**Files:**
- Create: `src/components/canvas/ComponentPalette.tsx`
- Create: `src/components/canvas/AnimatedEdge.tsx`
- Create: `src/components/canvas/PlaygroundCanvas.tsx`
- Create: `src/components/canvas/CompileButton.tsx`
- Create: `src/components/canvas/ChallengeBrief.tsx`
- Create: `src/app/challenge/[id]/page.tsx`

- [ ] **Step 1: Build the component palette (drag source)**

Create `src/components/canvas/ComponentPalette.tsx`:

```tsx
"use client";

import { COMPONENT_DEFINITIONS } from "@/data/components";
import type { ComponentCategory } from "@/engine/types";

const CATEGORY_ORDER: ComponentCategory[] = [
  "network",
  "compute",
  "storage",
  "messaging",
];

const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  network: "Network",
  compute: "Compute",
  storage: "Storage",
  messaging: "Messaging",
};

const CATEGORY_COLORS: Record<ComponentCategory, string> = {
  network: "var(--accent-blue)",
  compute: "var(--accent-green)",
  storage: "var(--accent-orange)",
  messaging: "var(--accent-purple)",
};

const CATEGORY_DIM_COLORS: Record<ComponentCategory, string> = {
  network: "var(--accent-blue-dim)",
  compute: "var(--accent-green-dim)",
  storage: "var(--accent-orange-dim)",
  messaging: "var(--accent-purple-dim)",
};

export function ComponentPalette() {
  const onDragStart = (
    event: React.DragEvent,
    typeId: string
  ) => {
    event.dataTransfer.setData("application/reactflow", typeId);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="w-[200px] bg-[var(--bg-primary)] border-r border-[var(--border-subtle)] overflow-y-auto flex-shrink-0">
      <div className="px-3 py-3 border-b border-[var(--border-subtle)]">
        <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
          Components
        </h2>
      </div>

      {CATEGORY_ORDER.map((category) => {
        const components = COMPONENT_DEFINITIONS.filter(
          (c) => c.category === category
        );
        if (components.length === 0) return null;

        return (
          <div key={category} className="px-2 py-2">
            <div
              className="text-[10px] uppercase tracking-wider px-1 mb-1.5 font-medium"
              style={{ color: CATEGORY_COLORS[category] }}
            >
              {CATEGORY_LABELS[category]}
            </div>
            <div className="flex flex-col gap-1">
              {components.map((comp) => (
                <div
                  key={comp.typeId}
                  draggable
                  onDragStart={(e) => onDragStart(e, comp.typeId)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md cursor-grab active:cursor-grabbing hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  <div
                    className="w-6 h-6 rounded flex items-center justify-center text-xs flex-shrink-0"
                    style={{
                      background: CATEGORY_DIM_COLORS[category],
                      color: CATEGORY_COLORS[category],
                    }}
                  >
                    {comp.icon}
                  </div>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {comp.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Build the animated edge**

Create `src/components/canvas/AnimatedEdge.tsx`:

```tsx
"use client";

import { memo } from "react";
import {
  BaseEdge,
  getBezierPath,
  type EdgeProps,
  type Edge,
} from "@xyflow/react";
import { useSimulationStore } from "@/store/simulation-store";

function AnimatedEdgeInner({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
}: EdgeProps<Edge>) {
  const phase = useSimulationStore((s) => s.phase);
  const isSimulating = phase !== "idle";

  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: isSimulating ? "var(--accent-blue)" : "var(--border-default)",
          strokeWidth: isSimulating ? 2 : 1.5,
          ...style,
        }}
      />
      {isSimulating && (
        <circle r="3" fill="var(--accent-blue)">
          <animateMotion dur="1.5s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}
    </>
  );
}

export const AnimatedEdge = memo(AnimatedEdgeInner);
```

- [ ] **Step 3: Build the playground canvas**

Create `src/components/canvas/PlaygroundCanvas.tsx`:

```tsx
"use client";

import { useCallback, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { usePlaygroundStore } from "@/store/playground-store";
import type { ComponentTypeId } from "@/engine/types";
import { ComponentNode } from "./ComponentNode";
import { AnimatedEdge } from "./AnimatedEdge";

const nodeTypes = { "component-node": ComponentNode };
const edgeTypes = { "animated-edge": AnimatedEdge };

export function PlaygroundCanvas() {
  const reactFlowRef = useRef<ReactFlowInstance | null>(null);
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    setSelectedNode,
    deleteSelected,
  } = usePlaygroundStore();

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const typeId = event.dataTransfer.getData("application/reactflow");
      if (!typeId || !reactFlowRef.current) return;

      const position = reactFlowRef.current.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addNode(typeId as ComponentTypeId, position);
    },
    [addNode]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Delete" || event.key === "Backspace") {
        deleteSelected();
      }
    },
    [deleteSelected]
  );

  return (
    <div className="flex-1 h-full" onKeyDown={onKeyDown} tabIndex={0}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={(instance) => {
          reactFlowRef.current = instance;
        }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onPaneClick={() => setSelectedNode(null)}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={{ type: "animated-edge" }}
        fitView
        snapToGrid
        snapGrid={[20, 20]}
        className="bg-[var(--bg-secondary)]"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--bg-tertiary)"
        />
        <Controls
          className="!bg-[var(--bg-tertiary)] !border-[var(--border-default)] !rounded-lg !shadow-none [&>button]:!bg-[var(--bg-tertiary)] [&>button]:!border-[var(--border-default)] [&>button]:!text-[var(--text-primary)] [&>button>svg]:!fill-[var(--text-primary)]"
        />
        <MiniMap
          className="!bg-[var(--bg-tertiary)] !border-[var(--border-default)] !rounded-lg"
          nodeColor="var(--bg-tertiary)"
          maskColor="rgba(0,0,0,0.5)"
        />
      </ReactFlow>
    </div>
  );
}
```

- [ ] **Step 4: Build the compile button**

Create `src/components/canvas/CompileButton.tsx`:

```tsx
"use client";

import { motion } from "framer-motion";
import { usePlaygroundStore } from "@/store/playground-store";
import { useSimulationStore } from "@/store/simulation-store";
import { compile } from "@/engine/compiler";
import { CHALLENGE_MAP } from "@/data/challenges";

export function CompileButton() {
  const { nodes, edges, challengeId } = usePlaygroundStore();
  const { phase, startCompile, setResult, resetSimulation } =
    useSimulationStore();

  const isCompiling = phase === "compiling";
  const isDone = phase === "done";

  const handleCompile = () => {
    if (!challengeId) return;
    const challenge = CHALLENGE_MAP.get(challengeId);
    if (!challenge) return;

    if (isDone) {
      resetSimulation();
      return;
    }

    startCompile();

    // Run compile with a small delay for visual effect
    setTimeout(() => {
      const result = compile(nodes, edges, challenge);
      setResult(result);
    }, 800);
  };

  const disabled = !challengeId || nodes.length === 0;

  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.02 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      onClick={handleCompile}
      disabled={disabled || isCompiling}
      className="px-5 py-2.5 rounded-lg font-semibold text-sm text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
      style={{
        background: isDone
          ? "var(--bg-tertiary)"
          : "linear-gradient(135deg, #4d90fe, #af82ff)",
        boxShadow: isDone
          ? "none"
          : "0 0 20px rgba(77, 144, 254, 0.3)",
      }}
    >
      {isCompiling ? (
        <span className="flex items-center gap-2">
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            className="inline-block"
          >
            ⟳
          </motion.span>
          Compiling...
        </span>
      ) : isDone ? (
        "Reset"
      ) : (
        "▶ Compile"
      )}
    </motion.button>
  );
}
```

- [ ] **Step 5: Build the challenge brief panel**

Create `src/components/canvas/ChallengeBrief.tsx`:

```tsx
"use client";

import type { Challenge } from "@/engine/types";

export function ChallengeBrief({ challenge }: { challenge: Challenge }) {
  const { reads, writes } = parseRatio(challenge.constraints.readWriteRatio);

  return (
    <div className="bg-[var(--bg-primary)] border-l border-[var(--border-subtle)] w-[260px] flex-shrink-0 overflow-y-auto">
      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          {challenge.title}
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          {challenge.description}
        </p>
      </div>

      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
        <h3 className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
          Constraints
        </h3>
        <div className="space-y-1.5">
          <Stat label="Daily Active Users" value={formatNumber(challenge.constraints.dailyActiveUsers)} />
          <Stat label="Read:Write Ratio" value={`${reads}:${writes}`} />
          <Stat label="P99 Latency" value={`< ${challenge.constraints.latencyP99}ms`} />
          <Stat label="Uptime SLA" value={`${challenge.constraints.uptime}%`} />
        </div>
      </div>

      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
        <h3 className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
          Scenarios
        </h3>
        <div className="space-y-1.5">
          {challenge.scenarios.map((s, i) => (
            <div key={i} className="text-xs text-[var(--text-secondary)]">
              <span className="text-[var(--accent-red)] mr-1">!</span>
              {s.description}
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 py-3">
        <h3 className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
          Hints
        </h3>
        <div className="space-y-1.5">
          {challenge.hints.map((hint, i) => (
            <div key={i} className="text-xs text-[var(--text-secondary)]">
              <span className="text-[var(--accent-blue)] mr-1">?</span>
              {hint}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-[var(--text-secondary)]">{label}</span>
      <span className="text-[var(--text-primary)] font-mono">{value}</span>
    </div>
  );
}

function formatNumber(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(0)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

function parseRatio(ratio: string): { reads: number; writes: number } {
  const [r, w] = ratio.split(":").map(Number);
  return { reads: r, writes: w };
}
```

- [ ] **Step 6: Build the playground page**

Create `src/app/challenge/[id]/page.tsx`:

```tsx
import { CHALLENGE_MAP } from "@/data/challenges";
import { notFound } from "next/navigation";
import { PlaygroundClient } from "./PlaygroundClient";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PlaygroundPage({ params }: Props) {
  const { id } = await params;
  const challenge = CHALLENGE_MAP.get(id);
  if (!challenge) notFound();

  return <PlaygroundClient challenge={challenge} />;
}

export function generateStaticParams() {
  return Array.from(CHALLENGE_MAP.keys()).map((id) => ({ id }));
}
```

Create `src/app/challenge/[id]/PlaygroundClient.tsx`:

```tsx
"use client";

import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import type { Challenge } from "@/engine/types";
import { usePlaygroundStore } from "@/store/playground-store";
import { useSimulationStore } from "@/store/simulation-store";
import { ComponentPalette } from "@/components/canvas/ComponentPalette";
import { PlaygroundCanvas } from "@/components/canvas/PlaygroundCanvas";
import { ChallengeBrief } from "@/components/canvas/ChallengeBrief";
import { CompileButton } from "@/components/canvas/CompileButton";
import { ScorePanel } from "@/components/simulation/ScorePanel";
import Link from "next/link";

export function PlaygroundClient({ challenge }: { challenge: Challenge }) {
  const setChallengeId = usePlaygroundStore((s) => s.setChallengeId);
  const reset = usePlaygroundStore((s) => s.reset);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);
  const showResults = useSimulationStore((s) => s.showResults);

  useEffect(() => {
    reset();
    resetSimulation();
    setChallengeId(challenge.id);
  }, [challenge.id, setChallengeId, reset, resetSimulation]);

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <div className="h-12 bg-[var(--bg-primary)] border-b border-[var(--border-subtle)] flex items-center px-4 justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors"
          >
            ← Back
          </Link>
          <span className="text-sm font-medium text-[var(--text-primary)]">
            {challenge.title}
          </span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-medium"
            style={{
              background:
                challenge.difficulty === "easy"
                  ? "var(--accent-green-dim)"
                  : challenge.difficulty === "medium"
                    ? "var(--accent-orange-dim)"
                    : "var(--accent-red-dim)",
              color:
                challenge.difficulty === "easy"
                  ? "var(--accent-green)"
                  : challenge.difficulty === "medium"
                    ? "var(--accent-orange)"
                    : "var(--accent-red)",
            }}
          >
            {challenge.difficulty}
          </span>
        </div>
        <CompileButton />
      </div>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        <ComponentPalette />
        <ReactFlowProvider>
          <PlaygroundCanvas />
        </ReactFlowProvider>
        <div className="flex flex-col">
          <ChallengeBrief challenge={challenge} />
          {showResults && <ScorePanel />}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add src/components/canvas/ src/app/challenge/
git commit -m "feat: build playground page with canvas, palette, challenge brief, compile button"
```

---

### Task 8: Simulation Results Panel

**Files:**
- Create: `src/components/simulation/ScorePanel.tsx`
- Create: `src/components/simulation/SimulationOverlay.tsx`

- [ ] **Step 1: Build the score panel**

Create `src/components/simulation/ScorePanel.tsx`:

```tsx
"use client";

import { motion } from "framer-motion";
import { useSimulationStore } from "@/store/simulation-store";

export function ScorePanel() {
  const result = useSimulationStore((s) => s.result);

  if (!result) return null;

  const percentage = result.maxScore > 0
    ? Math.round((result.totalScore / result.maxScore) * 100)
    : 0;

  const scoreColor =
    percentage >= 80
      ? "var(--accent-green)"
      : percentage >= 50
        ? "var(--accent-orange)"
        : "var(--accent-red)";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[var(--bg-primary)] border-l border-t border-[var(--border-subtle)] w-[260px] overflow-y-auto flex-shrink-0"
    >
      {/* Score header */}
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
          Results
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold" style={{ color: scoreColor }}>
            {result.totalScore}
          </span>
          <span className="text-xs text-[var(--text-tertiary)]">
            / {result.maxScore}
          </span>
        </div>
      </div>

      {/* Structural issues */}
      {result.structuralIssues.length > 0 && (
        <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
          <h3 className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
            Issues
          </h3>
          <div className="space-y-1.5">
            {result.structuralIssues.map((issue, i) => (
              <div
                key={i}
                className="text-xs flex items-start gap-1.5"
              >
                <span
                  className="mt-0.5 flex-shrink-0"
                  style={{
                    color:
                      issue.severity === "error"
                        ? "var(--accent-red)"
                        : "var(--accent-orange)",
                  }}
                >
                  {issue.severity === "error" ? "✕" : "!"}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {issue.message}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scenarios */}
      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
        <h3 className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
          Scenarios
        </h3>
        <div className="space-y-2">
          {result.scenarioResults.map((sr, i) => (
            <div key={i} className="text-xs">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span
                  style={{
                    color: sr.passed
                      ? "var(--accent-green)"
                      : "var(--accent-red)",
                  }}
                >
                  {sr.passed ? "✓" : "✕"}
                </span>
                <span className="text-[var(--text-primary)] font-medium">
                  {sr.scenario.description}
                </span>
              </div>
              <p className="text-[var(--text-tertiary)] ml-4">
                {sr.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Rubric */}
      <div className="px-4 py-3">
        <h3 className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mb-2">
          Rubric
        </h3>
        <div className="space-y-1.5">
          {result.rubricResults.map((rr, i) => (
            <div
              key={i}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-1.5">
                <span
                  style={{
                    color: rr.passed
                      ? "var(--accent-green)"
                      : "var(--accent-red)",
                  }}
                >
                  {rr.passed ? "✓" : "✕"}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {rr.item.description}
                </span>
              </div>
              <span
                className="font-mono"
                style={{
                  color: rr.passed
                    ? "var(--accent-green)"
                    : "var(--text-tertiary)",
                }}
              >
                {rr.earnedPoints}/{rr.item.points}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/simulation/
git commit -m "feat: add score panel with structural issues, scenario results, and rubric breakdown"
```

---

### Task 9: Challenge Browser (Home Page)

**Files:**
- Create: `src/components/ui/ChallengeCard.tsx`
- Create: `src/components/ui/Header.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Build the header**

Create `src/components/ui/Header.tsx`:

```tsx
import Link from "next/link";

export function Header() {
  return (
    <header className="h-12 bg-[var(--bg-primary)] border-b border-[var(--border-subtle)] flex items-center px-6">
      <Link href="/" className="flex items-center gap-2">
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          System Design Playground
        </span>
      </Link>
    </header>
  );
}
```

- [ ] **Step 2: Build the challenge card**

Create `src/components/ui/ChallengeCard.tsx`:

```tsx
import Link from "next/link";
import type { Challenge } from "@/engine/types";

const DIFFICULTY_STYLES = {
  easy: { bg: "var(--accent-green-dim)", color: "var(--accent-green)" },
  medium: { bg: "var(--accent-orange-dim)", color: "var(--accent-orange)" },
  hard: { bg: "var(--accent-red-dim)", color: "var(--accent-red)" },
};

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const diff = DIFFICULTY_STYLES[challenge.difficulty];

  return (
    <Link href={`/challenge/${challenge.id}`}>
      <div className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-lg p-5 hover:border-[var(--border-hover)] transition-colors cursor-pointer group">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-white transition-colors">
            {challenge.title}
          </h3>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ml-2"
            style={{ background: diff.bg, color: diff.color }}
          >
            {challenge.difficulty}
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)] mb-4 line-clamp-2">
          {challenge.description}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {challenge.tags.map((tag) => (
            <span
              key={tag}
              className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <span className="text-[10px] text-[var(--text-tertiary)]">
            {challenge.scenarios.length} scenarios
          </span>
          <span className="text-[10px] text-[var(--text-tertiary)]">
            {challenge.rubric.reduce((sum, r) => sum + r.points, 0)} pts
          </span>
        </div>
      </div>
    </Link>
  );
}
```

- [ ] **Step 3: Build the home page**

Replace `src/app/page.tsx`:

```tsx
import { CHALLENGES } from "@/data/challenges";
import { Header } from "@/components/ui/Header";
import { ChallengeCard } from "@/components/ui/ChallengeCard";

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <Header />
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
            Challenges
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Design a system, compile it, and see if it survives real-world scenarios.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHALLENGES.map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} />
          ))}
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/ui/ src/app/page.tsx
git commit -m "feat: add challenge browser home page with header and challenge cards"
```

---

### Task 10: Integration Test & Polish

**Files:**
- Modify: `src/app/globals.css` (add any missing React Flow overrides)
- Run all tests, fix any issues

- [ ] **Step 1: Run all tests**

```bash
npm test
```

Expected: All tests PASS.

- [ ] **Step 2: Run dev server and smoke test**

```bash
npm run dev
```

Verify:
1. Home page shows 3 challenge cards
2. Click "URL Shortener" → playground page loads
3. Drag a Load Balancer from palette onto canvas
4. Drag an API Server, connect them with an edge
5. Click a node to expand config
6. Click Compile → simulation runs, nodes animate, score panel appears

- [ ] **Step 3: Run build**

```bash
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 4: Commit any fixes**

```bash
git add -A
git commit -m "fix: polish and integration fixes from smoke testing"
```

---

## Deferred (Not in This Plan)

- **Supabase integration** — auth, save/load designs, progress tracking
- **Dashboard page** — user progress and stats
- **Timeline scrubber** — step-through simulation replay
- **Save as Pattern** — group components into reusable patterns
- **Sandbox mode** — freeform canvas without challenges
- **LLM feedback** — hybrid compile with AI-powered suggestions
