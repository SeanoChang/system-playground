import type { ChallengeSolution } from "@/engine/types";

/**
 * Reference solutions for each challenge.
 *
 * Layout conventions:
 * - ~320px horizontal spacing between tiers
 * - ~160px vertical spacing between nodes in the same tier
 * - ALL edges flow from lower-X node to higher-X node (left-to-right)
 *
 * Throughput math (base RPS = DAU × 10 / 86400):
 * - URL Shortener: ~11,574 base, spike 10x = ~115K
 * - Chat System: ~5,787 base, spike 5x = ~29K
 * - News Feed: ~23,148 base, spike 20x = ~463K
 * - Rate Limiter: ~57,870 base (500M req/day), spike 5x = ~289K
 * - Notification System: ~1,157 base, spike 10x = ~12K
 * - Video Streaming: ~5,787 base, spike 20x = ~116K
 * - Ride Sharing: ~2,315 base, spike 10x = ~23K
 * - E-Commerce: ~11,574 base, spike 50x = ~579K
 */

export const SOLUTIONS: Record<string, ChallengeSolution> = {
  "url-shortener": {
    nodes: [
      // 0: CDN
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 3600, regions: 5 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers — 10 replicas at 15K each = 150K capacity (handles 10x spike)
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 10, stateless: true, throughput: 15000 } },
      // 3: Redis Cache — sentinel HA, 64GB for URL mappings
      { typeId: "redis-cache", x: 700, y: 80, config: { evictionPolicy: "lru", ttl: 3600, memory: 64, sentinel: true, persistence: "aof" } },
      // 4: PostgreSQL — 3 read replicas
      { typeId: "postgresql", x: 1020, y: 80, config: { readReplicas: 3, sharding: false, storage: 500, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
    ],
  },

  "chat-system": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — 8 replicas at 5K = 40K capacity
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 8, stateless: true, throughput: 5000 } },
      // 2: Redis — presence + recent messages
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 1800, memory: 32, sentinel: true, persistence: "aof" } },
      // 3: Message Queue — Kafka with 12 partitions (clustered = not SPOF)
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 12, retentionHours: 168 } },
      // 4: Workers — fanout
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 6, concurrency: 20, retryPolicy: "exponential" } },
      // 5: MongoDB — replica set
      { typeId: "mongodb", x: 1340, y: 120, config: { replicaSetSize: 3, sharding: true, consistencyLevel: "eventual" } },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 3, to: 4 },
      { from: 2, to: 5 },
      { from: 4, to: 5 },
    ],
  },

  "news-feed": {
    nodes: [
      // 0: CDN
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 86400, regions: 10 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers — 20 replicas at 30K = 600K capacity (handles 20x spike)
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 20, stateless: true, throughput: 30000 } },
      // 3: Redis — feed cache
      { typeId: "redis-cache", x: 700, y: -80, config: { evictionPolicy: "lfu", ttl: 600, memory: 256, sentinel: true, persistence: "none" } },
      // 4: Message Queue — fanout pipeline
      { typeId: "message-queue", x: 700, y: 80, config: { queueType: "kafka", partitions: 24, retentionHours: 72 } },
      // 5: Blob Storage
      { typeId: "blob-storage", x: 700, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 500, accessPattern: "standard" } },
      // 6: Workers — feed generation
      { typeId: "worker", x: 1020, y: 80, config: { replicas: 12, concurrency: 50, retryPolicy: "exponential" } },
      // 7: PostgreSQL — post storage
      { typeId: "postgresql", x: 1340, y: 0, config: { readReplicas: 4, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 2, to: 4 },
      { from: 2, to: 5 },
      { from: 4, to: 6 },
      { from: 6, to: 3 },  // Workers → Cache (pre-compute feeds) — needed for hasPath rubric
      { from: 6, to: 7 },
      { from: 3, to: 7 },
    ],
  },

  "rate-limiter": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 80, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Gateway — rate limiting
      { typeId: "api-gateway", x: 380, y: 80, config: { rateLimit: 500000, authEnabled: true } },
      // 2: Redis — token bucket counters
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "ttl", ttl: 60, memory: 32, sentinel: true, persistence: "none" } },
      // 3: API Servers — 10 replicas at 30K = 300K capacity
      { typeId: "api-server", x: 700, y: 160, config: { replicas: 10, stateless: true, throughput: 30000 } },
      // 4: PostgreSQL
      { typeId: "postgresql", x: 1020, y: 80, config: { readReplicas: 2, sharding: false, storage: 200, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 3, to: 4 },
      { from: 2, to: 4 },
    ],
  },

  "notification-system": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — 4 replicas at 5K = 20K capacity
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 4, stateless: true, throughput: 5000 } },
      // 2: Redis — user preferences cache
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 3600, memory: 16, sentinel: true, persistence: "aof" } },
      // 3: Message Queue — notification pipeline
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 72 } },
      // 4: Workers — push/email/SMS delivery
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 8, concurrency: 30, retryPolicy: "exponential" } },
      // 5: PostgreSQL — notification log
      { typeId: "postgresql", x: 1340, y: 120, config: { readReplicas: 2, sharding: false, storage: 500, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 3, to: 4 },
      { from: 2, to: 5 },
      { from: 4, to: 5 },
    ],
  },

  "video-streaming": {
    nodes: [
      // 0: CDN
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 86400, regions: 12 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers — 12 replicas at 12K = 144K capacity
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 12, stateless: true, throughput: 12000 } },
      // 3: Redis — video metadata cache
      { typeId: "redis-cache", x: 700, y: -80, config: { evictionPolicy: "lfu", ttl: 1800, memory: 64, sentinel: true, persistence: "none" } },
      // 4: Message Queue — transcode pipeline
      { typeId: "message-queue", x: 700, y: 80, config: { queueType: "kafka", partitions: 20, retentionHours: 168 } },
      // 5: Blob Storage — video files
      { typeId: "blob-storage", x: 700, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 5000, accessPattern: "standard" } },
      // 6: Workers — transcoding
      { typeId: "worker", x: 1020, y: 80, config: { replicas: 10, concurrency: 4, retryPolicy: "exponential" } },
      // 7: PostgreSQL — metadata
      { typeId: "postgresql", x: 1340, y: 0, config: { readReplicas: 3, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 2, to: 4 },
      { from: 2, to: 5 },
      { from: 4, to: 6 },
      { from: 6, to: 5 },
      { from: 3, to: 7 },
      { from: 6, to: 7 },
    ],
  },

  "ride-sharing": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 5 } },
      // 1: API Servers — 6 replicas at 8K = 48K capacity
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 6, stateless: true, throughput: 8000 } },
      // 2: Redis — geospatial location cache
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 30, memory: 32, sentinel: true, persistence: "none" } },
      // 3: Message Queue — ride requests + location updates
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 24 } },
      // 4: Workers — matching engine
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 8, concurrency: 20, retryPolicy: "exponential" } },
      // 5: PostgreSQL — ride history, payments
      { typeId: "postgresql", x: 1340, y: 120, config: { readReplicas: 3, sharding: true, storage: 1000, maxConnections: 3000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 3, to: 4 },
      { from: 2, to: 5 },
      { from: 4, to: 5 },
    ],
  },

  "e-commerce": {
    nodes: [
      // 0: CDN
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 86400, regions: 10 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers — 20 replicas at 30K = 600K capacity (handles 50x spike)
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 20, stateless: true, throughput: 30000 } },
      // 3: Redis — catalog/session cache
      { typeId: "redis-cache", x: 700, y: -40, config: { evictionPolicy: "lfu", ttl: 300, memory: 128, sentinel: true, persistence: "aof" } },
      // 4: Message Queue — order pipeline
      { typeId: "message-queue", x: 700, y: 200, config: { queueType: "kafka", partitions: 16, retentionHours: 168 } },
      // 5: Workers — order processing
      { typeId: "worker", x: 1020, y: 200, config: { replicas: 10, concurrency: 20, retryPolicy: "exponential" } },
      // 6: PostgreSQL — products, orders, inventory
      { typeId: "postgresql", x: 1340, y: 80, config: { readReplicas: 4, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 2, to: 4 },
      { from: 4, to: 5 },
      { from: 3, to: 6 },
      { from: 5, to: 6 },
    ],
  },
};
