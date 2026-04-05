import type { ChallengeSolution } from "@/engine/types";

/**
 * Reference solutions for each challenge.
 *
 * Layout conventions:
 * - ~320px horizontal spacing between tiers
 * - ~160px vertical spacing between nodes in the same tier
 * - ALL edges flow from lower-X node to higher-X node (left-to-right)
 * - Entry points (CDN, LB) on the left, compute in the middle, storage on the right
 *
 * Throughput math for reference:
 * - URL Shortener: 100M DAU × 10 req/day / 86400 = ~11,574 base RPS, spike 10x = ~115,740 RPS
 * - Chat System: 50M DAU = ~5,787 base RPS, spike 5x = ~28,935 RPS
 * - News Feed: 200M DAU = ~23,148 base RPS, spike 20x = ~462,963 RPS
 * - Rate Limiter: 500M req/day / 86400 = ~5,787 base RPS
 * - Notification System: 10M DAU = ~1,157 base RPS
 * - Video Streaming: 50M DAU = ~5,787 base RPS
 * - Ride Sharing: 20M DAU = ~2,315 base RPS
 * - E-Commerce: 100M DAU = ~11,574 base RPS
 */

export const SOLUTIONS: Record<string, ChallengeSolution> = {
  "url-shortener": {
    nodes: [
      // Tier 0 (x: 60): Entry points
      // 0: CDN — caches redirect responses at the edge
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 3600, regions: 5 } },
      // 1: Load Balancer — distributes to API servers
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // Tier 1 (x: 380): Compute
      // 2: API Servers — 5 replicas at 10K rps each = 50K capacity
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 5, stateless: true, throughput: 10000 } },
      // Tier 2 (x: 700): Caching
      // 3: Redis Cache — caches URL mappings, sentinel HA
      { typeId: "redis-cache", x: 700, y: 80, config: { evictionPolicy: "lru", ttl: 3600, memory: 32, sentinel: true, persistence: "aof" } },
      // Tier 3 (x: 1020): Storage
      // 4: PostgreSQL — 3 read replicas for read scaling
      { typeId: "postgresql", x: 1020, y: 80, config: { readReplicas: 3, sharding: false, storage: 500, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 }, // CDN → API Servers (cache miss)
      { from: 1, to: 2 }, // LB → API Servers
      { from: 2, to: 3 }, // API → Cache
      { from: 3, to: 4 }, // Cache miss → DB
    ],
  },

  "chat-system": {
    nodes: [
      // Tier 0 (x: 60): Entry
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 10 } },
      // Tier 1 (x: 380): Compute
      // 1: API Servers — handle WebSocket connections
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 6, stateless: true, throughput: 5000 } },
      // Tier 2 (x: 700): Caching + Messaging (fan-out)
      // 2: Redis — presence tracking + recent messages
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 1800, memory: 16, sentinel: true, persistence: "aof" } },
      // 3: Message Queue (Kafka) — async message delivery
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 12, retentionHours: 168 } },
      // Tier 3 (x: 1020): Workers + Storage
      // 4: Workers — fanout, notifications
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 4, concurrency: 20, retryPolicy: "exponential" } },
      // 5: MongoDB — message storage (replica set)
      { typeId: "mongodb", x: 1340, y: 120, config: { replicaSetSize: 3, sharding: true, consistencyLevel: "eventual" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API Servers
      { from: 1, to: 2 }, // API → Redis (presence)
      { from: 1, to: 3 }, // API → Queue (messages)
      { from: 3, to: 4 }, // Queue → Workers
      { from: 2, to: 5 }, // Redis cache miss → MongoDB
      { from: 4, to: 5 }, // Workers → MongoDB
    ],
  },

  "news-feed": {
    nodes: [
      // Tier 0 (x: 60): Entry points
      // 0: CDN — serves media content
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 86400, regions: 10 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // Tier 1 (x: 380): Compute
      // 2: API Servers — 10 replicas, high throughput
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 10, stateless: true, throughput: 20000 } },
      // Tier 2 (x: 700): Caching + Messaging + Blob (fan-out)
      // 3: Redis — feed cache (large memory for materialized feeds)
      { typeId: "redis-cache", x: 700, y: -80, config: { evictionPolicy: "lfu", ttl: 600, memory: 128, sentinel: true, persistence: "none" } },
      // 4: Message Queue — fanout pipeline
      { typeId: "message-queue", x: 700, y: 80, config: { queueType: "kafka", partitions: 24, retentionHours: 72 } },
      // 5: Blob Storage — images/video (CDN pulls from here)
      { typeId: "blob-storage", x: 700, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 500, accessPattern: "standard" } },
      // Tier 3 (x: 1020): Workers
      // 6: Workers — feed generation/fanout
      { typeId: "worker", x: 1020, y: 80, config: { replicas: 8, concurrency: 50, retryPolicy: "exponential" } },
      // Tier 4 (x: 1340): Storage
      // 7: PostgreSQL — post storage with read replicas
      { typeId: "postgresql", x: 1340, y: 0, config: { readReplicas: 4, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 },  // CDN cache miss → API Servers
      { from: 1, to: 2 },  // LB → API Servers
      { from: 2, to: 3 },  // API → Cache (feed reads)
      { from: 2, to: 4 },  // API → Queue (new posts)
      { from: 2, to: 5 },  // API → Blob Storage (media uploads)
      { from: 4, to: 6 },  // Queue → Workers
      { from: 3, to: 7 },  // Cache miss → DB
      { from: 6, to: 7 },  // Workers → DB (persist + feed generation)
    ],
  },

  "rate-limiter": {
    nodes: [
      // Tier 0 (x: 60): Entry
      // 0: Load Balancer — distributes to API gateways
      { typeId: "load-balancer", x: 60, y: 80, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // Tier 1 (x: 380): Gateway
      // 1: API Gateway — enforces rate limits per user/IP
      { typeId: "api-gateway", x: 380, y: 80, config: { rateLimit: 50000, authEnabled: true } },
      // Tier 2 (x: 700): Caching + Compute (fan-out)
      // 2: Redis Cache — token bucket counters
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "ttl", ttl: 60, memory: 16, sentinel: true, persistence: "none" } },
      // 3: API Servers — handle allowed requests
      { typeId: "api-server", x: 700, y: 160, config: { replicas: 4, stateless: true, throughput: 8000 } },
      // Tier 3 (x: 1020): Storage
      // 4: PostgreSQL — rate limit rules + analytics
      { typeId: "postgresql", x: 1020, y: 80, config: { readReplicas: 2, sharding: false, storage: 200, maxConnections: 1000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API Gateway
      { from: 1, to: 2 }, // Gateway → Redis (check/update counters)
      { from: 1, to: 3 }, // Gateway → API Servers (allowed requests)
      { from: 3, to: 4 }, // API Servers → DB (persist)
      { from: 2, to: 4 }, // Redis → DB (analytics sync)
    ],
  },

  "notification-system": {
    nodes: [
      // Tier 0 (x: 60): Entry
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // Tier 1 (x: 380): Compute
      // 1: API Servers — receive notification requests
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 4, stateless: true, throughput: 5000 } },
      // Tier 2 (x: 700): Caching + Messaging (fan-out)
      // 2: Redis Cache — user preference/device token cache
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 3600, memory: 16, sentinel: true, persistence: "aof" } },
      // 3: Message Queue — notification pipeline
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 72 } },
      // Tier 3 (x: 1020): Workers
      // 4: Workers — push/email/SMS delivery
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 6, concurrency: 30, retryPolicy: "exponential" } },
      // Tier 4 (x: 1340): Storage
      // 5: PostgreSQL — notification log + user preferences
      { typeId: "postgresql", x: 1340, y: 120, config: { readReplicas: 2, sharding: false, storage: 500, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API Servers
      { from: 1, to: 2 }, // API → Redis (lookup user prefs)
      { from: 1, to: 3 }, // API → Queue (enqueue notifications)
      { from: 3, to: 4 }, // Queue → Workers (process delivery)
      { from: 2, to: 5 }, // Redis miss → DB (user prefs)
      { from: 4, to: 5 }, // Workers → DB (log delivery status)
    ],
  },

  "video-streaming": {
    nodes: [
      // Tier 0 (x: 60): Entry
      // 0: CDN — serves video segments at the edge
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 86400, regions: 12 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // Tier 1 (x: 380): Compute
      // 2: API Servers — upload + metadata + playback APIs
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 8, stateless: true, throughput: 10000 } },
      // Tier 2 (x: 700): Caching + Messaging + Blob (fan-out)
      // 3: Redis Cache — video metadata + hot video cache
      { typeId: "redis-cache", x: 700, y: -80, config: { evictionPolicy: "lfu", ttl: 1800, memory: 64, sentinel: true, persistence: "none" } },
      // 4: Message Queue — transcode pipeline
      { typeId: "message-queue", x: 700, y: 80, config: { queueType: "kafka", partitions: 20, retentionHours: 168 } },
      // 5: Blob Storage — raw + transcoded video storage
      { typeId: "blob-storage", x: 700, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 5000, accessPattern: "standard" } },
      // Tier 3 (x: 1020): Workers
      // 6: Workers — video transcoding
      { typeId: "worker", x: 1020, y: 80, config: { replicas: 10, concurrency: 4, retryPolicy: "exponential" } },
      // Tier 4 (x: 1340): Storage
      // 7: PostgreSQL — video metadata, user data
      { typeId: "postgresql", x: 1340, y: 0, config: { readReplicas: 3, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 },  // CDN cache miss → API Servers
      { from: 1, to: 2 },  // LB → API Servers
      { from: 2, to: 3 },  // API → Cache (metadata reads)
      { from: 2, to: 4 },  // API → Queue (upload triggers transcode)
      { from: 2, to: 5 },  // API → Blob (raw video upload)
      { from: 4, to: 6 },  // Queue → Workers (transcode jobs)
      { from: 6, to: 5 },  // Workers → Blob (store transcoded video)
      { from: 3, to: 7 },  // Cache miss → DB
      { from: 6, to: 7 },  // Workers → DB (update metadata)
    ],
  },

  "ride-sharing": {
    nodes: [
      // Tier 0 (x: 60): Entry
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 5 } },
      // Tier 1 (x: 380): Compute
      // 1: API Servers — rider/driver requests
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 6, stateless: true, throughput: 8000 } },
      // Tier 2 (x: 700): Caching + Messaging (fan-out)
      // 2: Redis Cache — driver location data + geospatial index
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 30, memory: 32, sentinel: true, persistence: "none" } },
      // 3: Message Queue — ride matching + location updates
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 24 } },
      // Tier 3 (x: 1020): Workers
      // 4: Workers — matching engine, ETA computation, surge pricing
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 8, concurrency: 20, retryPolicy: "exponential" } },
      // Tier 4 (x: 1340): Storage
      // 5: PostgreSQL — ride history, users, payments
      { typeId: "postgresql", x: 1340, y: 120, config: { readReplicas: 3, sharding: true, storage: 1000, maxConnections: 3000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API Servers
      { from: 1, to: 2 }, // API → Redis (location reads/writes)
      { from: 1, to: 3 }, // API → Queue (ride requests, location updates)
      { from: 3, to: 4 }, // Queue → Workers (matching, ETA)
      { from: 2, to: 5 }, // Redis → DB (persist location history)
      { from: 4, to: 5 }, // Workers → DB (ride records, payments)
    ],
  },

  "e-commerce": {
    nodes: [
      // Tier 0 (x: 60): Entry
      // 0: CDN — static assets, product images
      { typeId: "cdn", x: 60, y: 0, config: { cacheTTL: 86400, regions: 8 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 60, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // Tier 1 (x: 380): Compute
      // 2: API Servers — catalog, cart, checkout
      { typeId: "api-server", x: 380, y: 80, config: { replicas: 8, stateless: true, throughput: 10000 } },
      // Tier 2 (x: 700): Caching + Messaging (fan-out)
      // 3: Redis Cache — product catalog + session + inventory cache
      { typeId: "redis-cache", x: 700, y: -40, config: { evictionPolicy: "lfu", ttl: 300, memory: 64, sentinel: true, persistence: "aof" } },
      // 4: Message Queue — order processing pipeline
      { typeId: "message-queue", x: 700, y: 200, config: { queueType: "kafka", partitions: 16, retentionHours: 168 } },
      // Tier 3 (x: 1020): Workers
      // 5: Workers — order fulfillment, inventory updates, payment processing
      { typeId: "worker", x: 1020, y: 200, config: { replicas: 6, concurrency: 20, retryPolicy: "exponential" } },
      // Tier 4 (x: 1340): Storage
      // 6: PostgreSQL — products, orders, inventory, users
      { typeId: "postgresql", x: 1340, y: 80, config: { readReplicas: 4, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 2 },  // CDN cache miss → API Servers
      { from: 1, to: 2 },  // LB → API Servers
      { from: 2, to: 3 },  // API → Cache (catalog/session reads)
      { from: 2, to: 4 },  // API → Queue (order placement)
      { from: 4, to: 5 },  // Queue → Workers (order processing)
      { from: 3, to: 6 },  // Cache miss → DB
      { from: 5, to: 6 },  // Workers → DB (update inventory, orders)
    ],
  },
};
