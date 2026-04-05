import type { ChallengeSolution } from "@/engine/types";

/**
 * Reference solutions for each challenge.
 *
 * Throughput math for reference:
 * - URL Shortener: 100M DAU × 10 req/day / 86400 = ~11,574 base RPS
 *   Traffic spike 10x = ~115,740 RPS
 * - Chat System: 50M DAU = ~5,787 base RPS, spike 5x = ~28,935 RPS
 * - News Feed: 200M DAU = ~23,148 base RPS, spike 20x = ~462,963 RPS
 */

export const SOLUTIONS: Record<string, ChallengeSolution> = {
  "url-shortener": {
    nodes: [
      // 0: CDN — caches redirect responses at the edge
      { typeId: "cdn", x: 60, y: -60, config: { cacheTTL: 3600, regions: 5 } },
      // 1: Load Balancer — distributes to API servers
      { typeId: "load-balancer", x: 60, y: 140, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers — 5 replicas at 10K rps each = 50K capacity
      { typeId: "api-server", x: 380, y: 40, config: { replicas: 5, stateless: true, throughput: 10000 } },
      // 3: Redis Cache — caches URL mappings, sentinel HA
      { typeId: "redis-cache", x: 700, y: 40, config: { evictionPolicy: "lru", ttl: 3600, memory: 32, sentinel: true, persistence: "aof" } },
      // 4: PostgreSQL — 3 read replicas for read scaling
      { typeId: "postgresql", x: 1020, y: 40, config: { readReplicas: 3, sharding: false, storage: 500, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // CDN → LB
      { from: 1, to: 2 }, // LB → API Servers
      { from: 2, to: 3 }, // API → Cache
      { from: 3, to: 4 }, // Cache miss → DB
    ],
  },

  "chat-system": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — handle WebSocket connections
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 6, stateless: true, throughput: 5000 } },
      // 2: Redis — presence tracking + recent messages
      { typeId: "redis-cache", x: 700, y: -20, config: { evictionPolicy: "lru", ttl: 1800, memory: 16, sentinel: true, persistence: "aof" } },
      // 3: Message Queue (Kafka) — async message delivery
      { typeId: "message-queue", x: 700, y: 260, config: { queueType: "kafka", partitions: 12, retentionHours: 168 } },
      // 4: Workers — fanout, notifications
      { typeId: "worker", x: 1020, y: 260, config: { replicas: 4, concurrency: 20, retryPolicy: "exponential" } },
      // 5: MongoDB — message storage (replica set)
      { typeId: "mongodb", x: 1020, y: 80, config: { replicaSetSize: 3, sharding: true, consistencyLevel: "eventual" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API Servers
      { from: 1, to: 2 }, // API → Redis (presence)
      { from: 1, to: 3 }, // API → Queue (messages)
      { from: 3, to: 4 }, // Queue → Workers
      { from: 4, to: 5 }, // Workers → MongoDB
      { from: 2, to: 5 }, // Redis cache miss → MongoDB
    ],
  },

  "news-feed": {
    nodes: [
      // 0: CDN — serves media content
      { typeId: "cdn", x: 60, y: -80, config: { cacheTTL: 86400, regions: 10 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: Blob Storage — images/video
      { typeId: "blob-storage", x: 380, y: -80, config: { redundancy: "standard", maxObjectSizeMB: 500, accessPattern: "standard" } },
      // 3: API Servers — 10 replicas, high throughput
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 10, stateless: true, throughput: 20000 } },
      // 4: Redis — feed cache (large memory for materialized feeds)
      { typeId: "redis-cache", x: 700, y: -20, config: { evictionPolicy: "lfu", ttl: 600, memory: 128, sentinel: true, persistence: "none" } },
      // 5: Message Queue — fanout pipeline
      { typeId: "message-queue", x: 700, y: 260, config: { queueType: "kafka", partitions: 24, retentionHours: 72 } },
      // 6: Workers — feed generation/fanout
      { typeId: "worker", x: 1020, y: 260, config: { replicas: 8, concurrency: 50, retryPolicy: "exponential" } },
      // 7: PostgreSQL — post storage with read replicas
      { typeId: "postgresql", x: 1020, y: 80, config: { readReplicas: 4, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 },  // CDN → LB (static requests)
      { from: 1, to: 3 },  // LB → API Servers
      { from: 3, to: 2 },  // API → Blob Storage (media uploads)
      { from: 2, to: 0 },  // Blob → CDN (media serving)
      { from: 3, to: 4 },  // API → Cache (feed reads)
      { from: 3, to: 5 },  // API → Queue (new posts)
      { from: 5, to: 6 },  // Queue → Workers
      { from: 6, to: 4 },  // Workers → Cache (pre-compute feeds)
      { from: 4, to: 7 },  // Cache miss → DB
      { from: 6, to: 7 },  // Workers → DB (persist)
    ],
  },
};
