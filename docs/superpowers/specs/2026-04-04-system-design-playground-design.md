# System Design Playground — Design Spec

## Overview

An interactive web app where users drag-and-drop infrastructure components onto a canvas, wire them together, and "compile" their design to validate it against real-world scenarios. Targets students prepping for system design interviews and working engineers.

## Core Loop

1. User picks a guided challenge (e.g., "Design a URL Shortener — 100M DAU")
2. Drags components from palette onto React Flow canvas, connects them with edges
3. Configures component properties via collapsible detail panels (replicas, throughput, storage, consistency)
4. Clicks **COMPILE**
5. Client-side rule engine traverses the graph, runs failure scenarios
6. Simulation animates request flow (particles along edges, nodes flash green/amber/red)
7. Rubric panel shows score + pass/fail per requirement

## Tech Stack

- **Next.js 15** (App Router) — framework, routing, SSR
- **React Flow** — drag-and-drop canvas (nodes, edges, zoom, pan, snap-to-grid)
- **Zustand** — state management
- **Framer Motion** — animations (panels, transitions, simulation effects)
- **Tailwind CSS** — styling
- **Supabase** — auth, PostgreSQL database (save designs, progress, scores)

## Design System

Minimalist, Figma-inspired. Three background grays (#1e1e1e, #2c2c2c, #3a3a3a). Five accent colors:

| Category   | Color   | Hex       |
|------------|---------|-----------|
| Network    | Blue    | `#4d90fe` |
| Compute    | Green   | `#34c759` |
| Storage    | Orange  | `#ff9f0a` |
| Messaging  | Purple  | `#af82ff` |
| Errors     | Red     | `#ff453a` |

## Component Nodes

Each component is a React Flow custom node with:

- **Collapsed state** (default): icon, name, type badge, one-line summary, connection ports
- **Expanded state** (on click): collapsible detail sections with steppers, toggles, dropdowns for configuration
- **Compile state**: colored border glow, status dot (green/amber/red), status message, SPOF badge if applicable

### Component Types

| Component      | Category  | Key Config                                           |
|----------------|-----------|------------------------------------------------------|
| Load Balancer  | Network   | Algorithm (round-robin, least-conn), L4/L7, health check interval |
| API Gateway    | Network   | Rate limiting, auth, routing rules                   |
| API Server     | Compute   | Replicas, stateless/stateful, throughput per instance |
| Worker         | Compute   | Concurrency, job types, retry policy                 |
| PostgreSQL     | Storage   | Replicas, sharding, max connections, replication mode |
| MongoDB        | Storage   | Replica set size, sharding key, consistency level    |
| Redis Cache    | Storage   | Eviction policy, TTL, memory, persistence (AOF/RDB)  |
| Message Queue  | Messaging | Type (Kafka/RabbitMQ/SQS), partitions, retention     |
| CDN            | Network   | Cache TTL, origins, geographic distribution          |
| Blob Storage   | Storage   | Redundancy, max object size, access pattern          |

## Compile / Rule Engine

Runs entirely client-side. No backend calls.

### Phase 1: Structural Analysis
- Graph connectivity check (orphaned nodes, unreachable paths)
- Single point of failure detection
- Missing critical layers (e.g., no cache for read-heavy system)

### Phase 2: Scenario Simulation
Each challenge defines scenarios. Examples for "URL Shortener":
- **10x traffic spike**: can the system handle 10x normal load?
- **Primary DB goes down**: is there failover?
- **Cache stampede**: what happens when cache expires under load?
- **Network partition**: does the system degrade gracefully?

Scenarios traverse the graph, compute throughput at each node, and identify where capacity is exceeded or paths break.

### Phase 3: Rubric Scoring
Each challenge has a rubric of best practices. Score out of 100.

Example rubric items:
- "Has a caching layer for read-heavy access pattern" (10 pts)
- "Database has read replicas for read scaling" (10 pts)
- "No single point of failure in the critical path" (15 pts)
- "Uses a CDN for static content delivery" (5 pts)

## Simulation Visualization

During compile, the canvas animates:
- **Particles along edges** — showing request flow direction and volume
- **Node border glow** — green (healthy), amber (near capacity), red (failing/overloaded)
- **Status dots** — appear on node headers during simulation
- **Bottleneck highlighting** — pulsing glow on bottleneck nodes
- **SPOF badges** — red badge appears on single-point-of-failure nodes
- **Timeline scrubber** — step through the simulation frame by frame

## Challenge Format (JSON Config)

```json
{
  "id": "url-shortener",
  "title": "Design a URL Shortener",
  "description": "Design a URL shortening service like bit.ly",
  "constraints": {
    "dailyActiveUsers": 100000000,
    "readWriteRatio": "100:1",
    "latencyP99": 200,
    "uptime": 99.99
  },
  "scenarios": [
    { "type": "traffic_spike", "multiplier": 10 },
    { "type": "node_failure", "target": "primary_db" },
    { "type": "cache_stampede" }
  ],
  "rubric": [
    { "id": "has_cache", "description": "Caching layer for reads", "points": 10, "rule": "hasNodeType('cache')" },
    { "id": "no_spof", "description": "No single point of failure", "points": 15, "rule": "noSPOF()" },
    { "id": "read_replicas", "description": "Database read replicas", "points": 10, "rule": "hasReadReplicas()" }
  ]
}
```

## Pages

1. **Challenge Browser** (`/`) — grid of available challenges with difficulty, tags, user's best score
2. **Playground** (`/challenge/[id]`) — the main canvas with palette, properties panel, challenge brief, compile button
3. **Results** (panel/overlay on playground) — score breakdown, scenario results, suggestions
4. **Dashboard** (`/dashboard`) — progress across challenges, stats, saved designs

## Data Model (Supabase)

- **users** — Supabase Auth (email/GitHub OAuth)
- **designs** — user_id, challenge_id, graph_json, created_at, updated_at
- **scores** — user_id, challenge_id, design_id, score, scenario_results, rubric_results, created_at

## Patterns (Future)

Users can select a group of connected nodes and "Save as Pattern" with a name. Patterns appear in a separate palette tab and can be dragged as a single unit. Not in v1.

## Sandbox Mode (Future)

Freeform canvas with no challenge constraints. Compile runs general analysis (SPOFs, bottleneck detection, connectivity). Not in v1.

## LLM Feedback (Future)

Hybrid compile: hardcoded rules for structural checks + LLM for nuanced feedback ("your caching strategy won't help here because the access pattern is write-heavy"). Not in v1.
