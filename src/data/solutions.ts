import type { ChallengeSolution } from "@/engine/types";

/**
 * Reference solutions for each challenge.
 * Nodes use index-based edges (from/to are indices into the nodes array).
 * Positions are laid out left-to-right for clear data flow visualization.
 */

export const SOLUTIONS: Record<string, ChallengeSolution> = {
  "url-shortener": {
    nodes: [
      // 0: CDN for static content
      { typeId: "cdn", x: 0, y: 0, config: { cacheTTL: 3600, regions: 5 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 300, y: 100, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers (3 replicas)
      { typeId: "api-server", x: 600, y: 100, config: { replicas: 3, stateless: true, throughput: 5000 } },
      // 3: Redis Cache
      { typeId: "redis-cache", x: 900, y: 0, config: { evictionPolicy: "lru", ttl: 3600, memory: 20, sentinel: true, persistence: "aof" } },
      // 4: PostgreSQL with read replicas
      { typeId: "postgresql", x: 1200, y: 100, config: { readReplicas: 2, sharding: false, storage: 500, maxConnections: 1000, replicationMode: "async" } },
    ],
    edges: [
      { from: 0, to: 1 }, // CDN → LB
      { from: 1, to: 2 }, // LB → API Servers
      { from: 2, to: 3 }, // API Servers → Cache
      { from: 3, to: 4 }, // Cache → DB
    ],
  },

  "chat-system": {
    nodes: [
      // 0: Load Balancer
      { typeId: "load-balancer", x: 0, y: 150, config: { algorithm: "least-connections", layer: "L7", healthCheckInterval: 10 } },
      // 1: API Servers (WebSocket handling)
      { typeId: "api-server", x: 300, y: 150, config: { replicas: 5, stateless: true, throughput: 3000 } },
      // 2: Redis for presence + recent messages
      { typeId: "redis-cache", x: 600, y: 0, config: { evictionPolicy: "lru", ttl: 1800, memory: 16, sentinel: true, persistence: "aof" } },
      // 3: Message Queue (Kafka)
      { typeId: "message-queue", x: 600, y: 300, config: { queueType: "kafka", partitions: 12, retentionHours: 168 } },
      // 4: Workers for fanout/notifications
      { typeId: "worker", x: 900, y: 300, config: { replicas: 4, concurrency: 20, retryPolicy: "exponential" } },
      // 5: MongoDB for message storage
      { typeId: "mongodb", x: 1200, y: 150, config: { replicaSetSize: 3, sharding: true, consistencyLevel: "eventual" } },
    ],
    edges: [
      { from: 0, to: 1 }, // LB → API Servers
      { from: 1, to: 2 }, // API Servers → Redis (presence)
      { from: 1, to: 3 }, // API Servers → Queue (messages)
      { from: 3, to: 4 }, // Queue → Workers
      { from: 4, to: 5 }, // Workers → MongoDB
      { from: 2, to: 5 }, // Redis → MongoDB (cache miss)
    ],
  },

  "news-feed": {
    nodes: [
      // 0: CDN for media
      { typeId: "cdn", x: 0, y: 0, config: { cacheTTL: 86400, regions: 10 } },
      // 1: Load Balancer
      { typeId: "load-balancer", x: 300, y: 150, config: { algorithm: "round-robin", layer: "L7", healthCheckInterval: 10 } },
      // 2: API Servers
      { typeId: "api-server", x: 600, y: 150, config: { replicas: 10, stateless: true, throughput: 5000 } },
      // 3: Redis for feed cache
      { typeId: "redis-cache", x: 900, y: 0, config: { evictionPolicy: "lfu", ttl: 600, memory: 64, sentinel: true, persistence: "none" } },
      // 4: Message Queue for fanout
      { typeId: "message-queue", x: 900, y: 300, config: { queueType: "kafka", partitions: 24, retentionHours: 72 } },
      // 5: Workers for feed generation
      { typeId: "worker", x: 1200, y: 300, config: { replicas: 8, concurrency: 50, retryPolicy: "exponential" } },
      // 6: PostgreSQL for posts
      { typeId: "postgresql", x: 1200, y: 150, config: { readReplicas: 3, sharding: true, storage: 2000, maxConnections: 2000, replicationMode: "async" } },
      // 7: Blob Storage for media
      { typeId: "blob-storage", x: 300, y: -100, config: { redundancy: "standard", maxObjectSizeMB: 500, accessPattern: "standard" } },
    ],
    edges: [
      { from: 7, to: 0 }, // Blob → CDN
      { from: 0, to: 1 }, // CDN → LB
      { from: 1, to: 2 }, // LB → API Servers
      { from: 2, to: 3 }, // API → Cache (feed reads)
      { from: 2, to: 4 }, // API → Queue (new posts)
      { from: 4, to: 5 }, // Queue → Workers
      { from: 5, to: 3 }, // Workers → Cache (pre-compute feeds)
      { from: 3, to: 6 }, // Cache miss → DB
      { from: 5, to: 6 }, // Workers → DB (persist)
    ],
  },
};
