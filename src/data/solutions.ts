import type { ChallengeSolution } from "@/engine/types";

/**
 * Reference solutions for each challenge.
 *
 * Layout conventions:
 * - ~320px horizontal spacing between tiers
 * - ~160px vertical spacing between nodes in the same tier
 * - ALL edges flow from lower-X node to higher-X node (left-to-right)
 *
 * Connection pattern: CDN → LB → API Servers → Cache/Queue/Storage → Workers → DB
 *
 * All Redis nodes enable sentinel + ttlJitter for HA and cache stampede mitigation.
 *
 * Throughput math (base RPS = DAU × 10 / 86400):
 * - URL Shortener: 100M DAU → ~11,574 base, spike 10x = ~115K
 * - Chat System: 50M DAU → ~5,787 base, spike 5x = ~29K
 * - News Feed: 200M DAU → ~23,148 base, spike 10x = ~231K
 * - Rate Limiter: 50M DAU (500M req/day ÷ 10) → ~5,787 base, spike 5x = ~29K
 * - Notification System: 10M DAU → ~1,157 base, spike 10x = ~12K
 * - Video Streaming: 50M DAU → ~5,787 base, spike 20x = ~116K
 * - Ride Sharing: 20M DAU → ~2,315 base, spike 10x = ~23K
 * - E-Commerce: 100M DAU → ~11,574 base, spike 20x = ~231K
 */

export const SOLUTIONS: Record<string, ChallengeSolution> = {
  "url-shortener": {
    nodes: [
      // 0: CDN — redirect caching at edge
      { typeId: "cdn", x: 60, y: 80, config: { cacheTTL: 3600, regions: 5 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 380, y: 80, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers — 8 replicas × 15K = 120K capacity (handles 10x spike of 115K)
      { typeId: "api-server", x: 700, y: 80, config: { replicas: 8, stateless: true, throughput: 15000 } },
      // 3: Redis Cache — sentinel HA + TTL jitter, 64GB for URL mappings
      { typeId: "redis-cache", x: 1020, y: 0, config: { evictionPolicy: "lru", ttl: 3600, memory: 64, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 4: PostgreSQL — 3 read replicas for URL storage
      { typeId: "postgresql", x: 1340, y: 80, config: { readReplicas: 3, sharding: false, storage: 500, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // CDN → LB
      { from: 1, to: 2 }, // LB → API
      { from: 2, to: 3 }, // API → Cache
      { from: 3, to: 4 }, // Cache → DB
    ],
  },

  "chat-system": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — 8 replicas × 5K = 40K capacity (handles 5x spike of 29K)
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 8, stateless: true, throughput: 5000 } },
      // 2: Redis — presence + recent messages
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 1800, memory: 32, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 3: Message Queue — Kafka with 12 partitions
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 12, retentionHours: 168 } },
      // 4: Workers — 30 replicas × 500 = 15K capacity (handles message fanout)
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 30, concurrency: 20, retryPolicy: "exponential" } },
      // 5: MongoDB — replica set for message storage
      { typeId: "mongodb", x: 1340, y: 120, config: { replicaSetSize: 3, sharding: true, consistencyLevel: "eventual" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API
      { from: 1, to: 2 }, // API → Cache
      { from: 1, to: 3 }, // API → Queue
      { from: 3, to: 4 }, // Queue → Workers
      { from: 2, to: 5 }, // Cache → DB
      { from: 4, to: 5 }, // Workers → DB
    ],
  },

  "news-feed": {
    nodes: [
      // 0: CDN — media delivery at edge
      { typeId: "cdn", x: 60, y: 80, config: { cacheTTL: 86400, regions: 10 } },
      // 1: Load Balancer 1 — HA pair for feed API
      { typeId: "load-balancer", x: 380, y: 0, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: Load Balancer 2 — second LB for capacity
      { typeId: "load-balancer", x: 380, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 3: API Servers — 20 replicas × 30K = 600K capacity (handles 10x spike of 231K)
      { typeId: "api-server", x: 700, y: 80, config: { replicas: 20, stateless: true, throughput: 30000 } },
      // 4: Redis Cache 1 — feed cache shard (handles half the cache load)
      { typeId: "redis-cache", x: 1020, y: 0, config: { evictionPolicy: "lfu", ttl: 600, memory: 128, sentinel: true, ttlJitter: true, persistence: "none" } },
      // 5: Redis Cache 2 — feed cache shard (handles other half)
      { typeId: "redis-cache", x: 1020, y: 160, config: { evictionPolicy: "lfu", ttl: 600, memory: 128, sentinel: true, ttlJitter: true, persistence: "none" } },
      // 6: Message Queue — fanout pipeline
      { typeId: "message-queue", x: 1340, y: 0, config: { queueType: "kafka", partitions: 24, retentionHours: 72 } },
      // 7: Blob Storage — media files (written by workers)
      { typeId: "blob-storage", x: 1660, y: 320, config: { redundancy: "standard", maxObjectSizeMB: 500, accessPattern: "standard" } },
      // 8: Workers — feed generation, 50 replicas × 500 = 25K capacity
      { typeId: "worker", x: 1660, y: 80, config: { replicas: 50, concurrency: 50, retryPolicy: "exponential" } },
      // 9: PostgreSQL — post storage
      { typeId: "postgresql", x: 1660, y: -80, config: { readReplicas: 5, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 },  // CDN → LB1
      { from: 0, to: 2 },  // CDN → LB2
      { from: 1, to: 3 },  // LB1 → API
      { from: 2, to: 3 },  // LB2 → API
      { from: 3, to: 4 },  // API → Cache1
      { from: 3, to: 5 },  // API → Cache2
      { from: 4, to: 6 },  // Cache1 → Queue
      { from: 5, to: 6 },  // Cache2 → Queue
      { from: 4, to: 9 },  // Cache1 → DB
      { from: 5, to: 9 },  // Cache2 → DB
      { from: 6, to: 8 },  // Queue → Workers
      { from: 8, to: 4 },  // Workers → Cache1 (pre-compute feeds)
      { from: 8, to: 7 },  // Workers → Blob
      { from: 8, to: 9 },  // Workers → DB
    ],
  },

  "rate-limiter": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 80, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Gateway — rate limiting enforcement
      { typeId: "api-gateway", x: 380, y: 80, config: { rateLimit: 500000, authEnabled: true } },
      // 2: Redis — token bucket counters
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "ttl", ttl: 60, memory: 32, sentinel: true, ttlJitter: true, persistence: "none" } },
      // 3: API Servers — 6 replicas × 5K = 30K capacity (handles 5x spike of 29K)
      { typeId: "api-server", x: 700, y: 160, config: { replicas: 6, stateless: true, throughput: 5000 } },
      // 4: PostgreSQL — rate limit rules and analytics (4 replicas = 20K capacity)
      { typeId: "postgresql", x: 1020, y: 80, config: { readReplicas: 3, sharding: false, storage: 200, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → Gateway
      { from: 1, to: 2 }, // Gateway → Redis
      { from: 1, to: 3 }, // Gateway → API Servers
      { from: 3, to: 4 }, // API → DB
      { from: 2, to: 4 }, // Redis → DB
    ],
  },

  "notification-system": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — 4 replicas × 5K = 20K capacity (handles 10x spike of 12K)
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 4, stateless: true, throughput: 5000 } },
      // 2: Redis — user preferences cache
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 3600, memory: 16, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 3: Message Queue — notification pipeline
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 72 } },
      // 4: Workers — 12 replicas × 500 = 6K capacity (handles delivery load)
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 12, concurrency: 30, retryPolicy: "exponential" } },
      // 5: PostgreSQL — notification log
      { typeId: "postgresql", x: 1340, y: 120, config: { readReplicas: 2, sharding: false, storage: 500, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API
      { from: 1, to: 2 }, // API → Cache
      { from: 1, to: 3 }, // API → Queue
      { from: 3, to: 4 }, // Queue → Workers
      { from: 2, to: 5 }, // Cache → DB
      { from: 4, to: 5 }, // Workers → DB
    ],
  },

  "video-streaming": {
    nodes: [
      // 0: CDN — video delivery at edge
      { typeId: "cdn", x: 60, y: 80, config: { cacheTTL: 86400, regions: 12 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 380, y: 80, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers — 10 replicas × 12K = 120K capacity (handles 20x spike of 116K)
      { typeId: "api-server", x: 700, y: 80, config: { replicas: 10, stateless: true, throughput: 12000 } },
      // 3: Redis — video metadata cache
      { typeId: "redis-cache", x: 1020, y: -40, config: { evictionPolicy: "lfu", ttl: 1800, memory: 64, sentinel: true, ttlJitter: true, persistence: "none" } },
      // 4: Message Queue — transcode pipeline
      { typeId: "message-queue", x: 1020, y: 160, config: { queueType: "kafka", partitions: 20, retentionHours: 168 } },
      // 5: Workers — transcoding, 120 replicas × 500 = 60K capacity
      { typeId: "worker", x: 1340, y: 160, config: { replicas: 120, concurrency: 4, retryPolicy: "exponential" } },
      // 6: Blob Storage — video files (written by workers)
      { typeId: "blob-storage", x: 1660, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 5000, accessPattern: "standard" } },
      // 7: PostgreSQL — metadata (8 effective replicas = 40K capacity)
      { typeId: "postgresql", x: 1660, y: 0, config: { readReplicas: 7, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // CDN → LB
      { from: 1, to: 2 }, // LB → API
      { from: 2, to: 3 }, // API → Cache (metadata reads)
      { from: 2, to: 4 }, // API → Queue (upload/transcode jobs)
      { from: 4, to: 5 }, // Queue → Workers
      { from: 5, to: 6 }, // Workers → Blob (store transcoded files)
      { from: 5, to: 7 }, // Workers → DB (update metadata)
      { from: 3, to: 7 }, // Cache → DB (cache miss reads)
    ],
  },

  "ride-sharing": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 5 } },
      // 1: API Servers — 6 replicas × 5K = 30K capacity (handles 10x spike of 23K)
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 6, stateless: true, throughput: 5000 } },
      // 2: Redis — geospatial location cache
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 30, memory: 32, sentinel: true, ttlJitter: true, persistence: "none" } },
      // 3: Message Queue — ride requests + location updates
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 24 } },
      // 4: Workers — matching engine, 24 replicas × 500 = 12K capacity
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 24, concurrency: 20, retryPolicy: "exponential" } },
      // 5: PostgreSQL — ride history, payments
      { typeId: "postgresql", x: 1340, y: 120, config: { readReplicas: 3, sharding: true, storage: 1000, maxConnections: 3000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API
      { from: 1, to: 2 }, // API → Cache
      { from: 1, to: 3 }, // API → Queue
      { from: 3, to: 4 }, // Queue → Workers
      { from: 2, to: 5 }, // Cache → DB
      { from: 4, to: 5 }, // Workers → DB
    ],
  },

  "e-commerce": {
    nodes: [
      // 0: CDN — static assets and product images
      { typeId: "cdn", x: 60, y: 80, config: { cacheTTL: 86400, regions: 10 } },
      // 1: Load Balancer 1
      { typeId: "load-balancer", x: 380, y: 0, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: Load Balancer 2 — second LB for flash sale capacity
      { typeId: "load-balancer", x: 380, y: 160, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 3: API Servers — 20 replicas × 15K = 300K capacity (handles 20x spike of 231K)
      { typeId: "api-server", x: 700, y: 80, config: { replicas: 20, stateless: true, throughput: 15000 } },
      // 4: Redis Cache 1 — catalog cache shard
      { typeId: "redis-cache", x: 1020, y: 0, config: { evictionPolicy: "lfu", ttl: 300, memory: 64, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 5: Redis Cache 2 — session cache shard
      { typeId: "redis-cache", x: 1020, y: 160, config: { evictionPolicy: "lfu", ttl: 300, memory: 64, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 6: Message Queue — order pipeline
      { typeId: "message-queue", x: 1340, y: 160, config: { queueType: "kafka", partitions: 16, retentionHours: 168 } },
      // 7: Workers — order processing, 50 replicas × 500 = 25K capacity
      { typeId: "worker", x: 1660, y: 160, config: { replicas: 50, concurrency: 20, retryPolicy: "exponential" } },
      // 8: PostgreSQL — products, orders, inventory
      { typeId: "postgresql", x: 1660, y: 0, config: { readReplicas: 5, sharding: true, storage: 2000, maxConnections: 5000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 },  // CDN → LB1
      { from: 0, to: 2 },  // CDN → LB2
      { from: 1, to: 3 },  // LB1 → API
      { from: 2, to: 3 },  // LB2 → API
      { from: 3, to: 4 },  // API → Cache1
      { from: 3, to: 5 },  // API → Cache2
      { from: 4, to: 6 },  // Cache1 → Queue
      { from: 5, to: 6 },  // Cache2 → Queue
      { from: 4, to: 8 },  // Cache1 → DB
      { from: 5, to: 8 },  // Cache2 → DB
      { from: 6, to: 7 },  // Queue → Workers
      { from: 7, to: 8 },  // Workers → DB
    ],
  },

  /**
   * ML/AI Infrastructure Challenges
   *
   * Throughput math:
   * - ML Serving: 30M DAU → ~3,472 base, spike 10x = ~34,720 RPS
   * - RAG Pipeline: 5M DAU → ~579 base, spike 5x = ~2,894 RPS
   * - Feature Store: 20M DAU → ~2,315 base, spike 10x = ~23,148 RPS
   * - AI Agent Platform: 2M DAU → ~231 base, spike 5x = ~1,157 RPS
   * - ML Training Pipeline: 500K DAU → ~58 base, spike 5x = ~289 RPS
   */

  "ml-serving": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 5 } },
      // 1: API Gateway — rate limiting inference endpoints
      { typeId: "api-gateway", x: 380, y: 120, config: { rateLimit: 100000, authEnabled: true } },
      // 2: API Servers — 8 replicas × 5K = 40K capacity (handles 10x spike of ~35K)
      { typeId: "api-server", x: 700, y: 120, config: { replicas: 8, stateless: true, throughput: 5000 } },
      // 3: Redis Cache — model metadata + feature cache, sentinel HA
      { typeId: "redis-cache", x: 1020, y: 0, config: { evictionPolicy: "lfu", ttl: 300, memory: 64, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 4: Message Queue — async batch inference pipeline
      { typeId: "message-queue", x: 1020, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 24 } },
      // 5: Workers — inference workers (GPU), 70 replicas × 500 = 35K capacity
      { typeId: "worker", x: 1340, y: 240, config: { replicas: 70, concurrency: 4, retryPolicy: "exponential" } },
      // 6: Blob Storage — model registry (weights, artifacts)
      { typeId: "blob-storage", x: 1340, y: 0, config: { redundancy: "standard", maxObjectSizeMB: 10000, accessPattern: "standard" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → Gateway
      { from: 1, to: 2 }, // Gateway → API
      { from: 2, to: 3 }, // API → Cache (model metadata reads)
      { from: 2, to: 4 }, // API → Queue (batch inference)
      { from: 3, to: 6 }, // Cache → Blob (cache miss → model registry)
      { from: 4, to: 5 }, // Queue → Workers
      { from: 5, to: 6 }, // Workers → Blob (load model weights)
    ],
  },

  "rag-pipeline": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — 6 replicas × 500 = 3K capacity (handles 5x spike of ~2.9K)
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 6, stateless: true, throughput: 500 } },
      // 2: Redis Cache — embedding/query cache
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lfu", ttl: 1800, memory: 64, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 3: Message Queue — ingestion pipeline (chunk, embed, index)
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 12, retentionHours: 72 } },
      // 4: Workers — embedding generation + LLM inference, 6 replicas × 500 = 3K
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 6, concurrency: 8, retryPolicy: "exponential" } },
      // 5: Blob Storage — document store (raw files, PDFs)
      { typeId: "blob-storage", x: 1340, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 500, accessPattern: "standard" } },
      // 6: PostgreSQL — metadata + vector index
      { typeId: "postgresql", x: 1340, y: 0, config: { readReplicas: 3, sharding: false, storage: 1000, maxConnections: 2000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API
      { from: 1, to: 2 }, // API → Cache (embedding cache for queries)
      { from: 1, to: 3 }, // API → Queue (document ingestion)
      { from: 3, to: 4 }, // Queue → Workers (chunk, embed, index)
      { from: 4, to: 5 }, // Workers → Blob (store processed docs)
      { from: 4, to: 6 }, // Workers → DB (write embeddings + metadata)
      { from: 2, to: 6 }, // Cache → DB (cache miss → vector search)
    ],
  },

  "feature-store": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 5 } },
      // 1: API Servers — 10 replicas × 2500 = 25K capacity (handles 10x spike of ~23K)
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 10, stateless: true, throughput: 2500 } },
      // 2: Redis Cache — online feature store (sub-10ms serving)
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lfu", ttl: 600, memory: 128, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 3: Message Queue — event stream for feature computation
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 16, retentionHours: 48 } },
      // 4: Workers — batch + streaming feature computation, 48 replicas × 500 = 24K
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 48, concurrency: 20, retryPolicy: "exponential" } },
      // 5: PostgreSQL — feature metadata + offline feature store
      { typeId: "postgresql", x: 1340, y: 120, config: { readReplicas: 3, sharding: true, storage: 2000, maxConnections: 3000, replicationMode: "async" } },
      // 6: Blob Storage — batch feature datasets
      { typeId: "blob-storage", x: 1340, y: 320, config: { redundancy: "standard", maxObjectSizeMB: 5000, accessPattern: "standard" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API
      { from: 1, to: 2 }, // API → Redis (online feature reads)
      { from: 1, to: 3 }, // API → Queue (event ingestion)
      { from: 3, to: 4 }, // Queue → Workers (feature computation)
      { from: 4, to: 2 }, // Workers → Redis (write computed features to online store)
      { from: 4, to: 5 }, // Workers → DB (write to offline store + metadata)
      { from: 2, to: 5 }, // Redis → DB (cache miss fallback)
      { from: 4, to: 6 }, // Workers → Blob (batch feature datasets)
    ],
  },

  "ai-agent-platform": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — 4 replicas × 300 = 1.2K capacity (handles 5x spike of ~1.2K)
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 4, stateless: true, throughput: 300 } },
      // 2: Redis Cache — conversation state + agent memory
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 3600, memory: 32, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 3: Message Queue — tool call dispatch queue
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 8, retentionHours: 48 } },
      // 4: Workers — tool execution workers, 4 replicas × 500 = 2K capacity
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 4, concurrency: 10, retryPolicy: "exponential" } },
      // 5: PostgreSQL — conversation history + agent configs
      { typeId: "postgresql", x: 1340, y: 0, config: { readReplicas: 2, sharding: false, storage: 500, maxConnections: 1000, replicationMode: "async" } },
      // 6: Blob Storage — code sandbox artifacts, file outputs
      { typeId: "blob-storage", x: 1340, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 1000, accessPattern: "standard" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API
      { from: 1, to: 2 }, // API → Redis (conversation state)
      { from: 1, to: 3 }, // API → Queue (dispatch tool calls)
      { from: 3, to: 4 }, // Queue → Workers (execute tools)
      { from: 4, to: 5 }, // Workers → DB (log results)
      { from: 4, to: 6 }, // Workers → Blob (store artifacts)
      { from: 2, to: 5 }, // Redis → DB (persist conversation history)
    ],
  },

  "ml-training-pipeline": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 60, y: 120, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers — 2 replicas × 200 = 400 capacity (handles 5x spike of ~289)
      { typeId: "api-server", x: 380, y: 120, config: { replicas: 2, stateless: true, throughput: 200 } },
      // 2: Redis Cache — job status cache, experiment metadata buffer
      { typeId: "redis-cache", x: 700, y: 0, config: { evictionPolicy: "lru", ttl: 1800, memory: 16, sentinel: true, ttlJitter: true, persistence: "aof" } },
      // 3: Message Queue — job scheduling queue
      { typeId: "message-queue", x: 700, y: 240, config: { queueType: "kafka", partitions: 8, retentionHours: 168 } },
      // 4: Workers — training workers / GPU nodes, 2 replicas × 500 = 1K capacity
      { typeId: "worker", x: 1020, y: 240, config: { replicas: 2, concurrency: 4, retryPolicy: "exponential" } },
      // 5: Blob Storage — model checkpoints, datasets, artifacts
      { typeId: "blob-storage", x: 1340, y: 240, config: { redundancy: "standard", maxObjectSizeMB: 50000, accessPattern: "standard" } },
      // 6: PostgreSQL — experiment tracking DB
      { typeId: "postgresql", x: 1340, y: 0, config: { readReplicas: 2, sharding: false, storage: 1000, maxConnections: 1000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API
      { from: 1, to: 2 }, // API → Redis (job status reads)
      { from: 1, to: 3 }, // API → Queue (submit training jobs)
      { from: 3, to: 4 }, // Queue → Workers (dispatch jobs)
      { from: 4, to: 5 }, // Workers → Blob (checkpoints, artifacts)
      { from: 4, to: 6 }, // Workers → DB (metrics, experiment tracking)
      { from: 2, to: 6 }, // Redis → DB (batch-write buffered metrics)
    ],
  },
};
