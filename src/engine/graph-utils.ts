import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, ComponentTypeId } from "./types";
import { COMPONENT_MAP } from "@/data/components";

/**
 * Returns downstream or upstream neighbor IDs for a given node.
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
 * Finds nodes with zero connections (not a source or target of any edge).
 */
export function findOrphanedNodes(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[] {
  const connectedIds = new Set<string>();
  for (const edge of edges) {
    connectedIds.add(edge.source);
    connectedIds.add(edge.target);
  }
  return nodes.filter((n) => !connectedIds.has(n.id)).map((n) => n.id);
}

/**
 * DFS to find all paths between source and target nodes.
 */
export function findAllPaths(
  sourceId: string,
  targetId: string,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[][] {
  const nodeIds = new Set(nodes.map((n) => n.id));
  if (!nodeIds.has(sourceId) || !nodeIds.has(targetId)) return [];

  const results: string[][] = [];
  const visited = new Set<string>();

  function dfs(current: string, path: string[]) {
    if (current === targetId) {
      results.push([...path]);
      return;
    }
    visited.add(current);
    const downstream = getNodeNeighbors(current, edges, "downstream");
    for (const next of downstream) {
      if (!visited.has(next) && nodeIds.has(next)) {
        dfs(next, [...path, next]);
      }
    }
    visited.delete(current);
  }

  dfs(sourceId, [sourceId]);
  return results;
}

/**
 * Finds all paths between any node of sourceType and any node of targetType.
 */
export function findPathsBetweenTypes(
  sourceType: ComponentTypeId,
  targetType: ComponentTypeId,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[][] {
  const sourceNodes = nodes.filter((n) => n.data.typeId === sourceType);
  const targetNodes = nodes.filter((n) => n.data.typeId === targetType);

  const allPaths: string[][] = [];
  for (const src of sourceNodes) {
    for (const tgt of targetNodes) {
      const paths = findAllPaths(src.id, tgt.id, nodes, edges);
      allPaths.push(...paths);
    }
  }
  return allPaths;
}

/**
 * Detects single points of failure.
 * A node is SPOF if:
 * - Removing it disconnects upstream from downstream AND it has <=1 effective replicas
 * - Entry/exit nodes with only 1 instance of their type are also SPOFs
 */
export function findSPOFs(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): string[] {
  const spofs: string[] = [];
  const nodeIds = new Set(nodes.map((n) => n.id));

  // Count instances of each type
  const typeCounts = new Map<string, number>();
  for (const node of nodes) {
    const typeId = node.data.typeId;
    typeCounts.set(typeId, (typeCounts.get(typeId) || 0) + 1);
  }

  // Find entry nodes (no upstream) and exit nodes (no downstream)
  const entryNodes = new Set<string>();
  const exitNodes = new Set<string>();
  for (const node of nodes) {
    const upstream = getNodeNeighbors(node.id, edges, "upstream");
    const downstream = getNodeNeighbors(node.id, edges, "downstream");
    if (upstream.length === 0 && downstream.length > 0) {
      entryNodes.add(node.id);
    }
    if (downstream.length === 0 && upstream.length > 0) {
      exitNodes.add(node.id);
    }
  }

  for (const node of nodes) {
    const effectiveReplicas = getEffectiveReplicas(node);

    // Entry/exit nodes: SPOF if only 1 instance of their type
    if (entryNodes.has(node.id) || exitNodes.has(node.id)) {
      const count = typeCounts.get(node.data.typeId) || 1;
      if (count <= 1 && effectiveReplicas <= 1) {
        spofs.push(node.id);
        continue;
      }
    }

    // Bridge detection: check if removing this node disconnects the graph
    if (effectiveReplicas <= 1 && isBridge(node.id, nodes, edges)) {
      spofs.push(node.id);
    }
  }

  return spofs;
}

/**
 * Checks if removing a node disconnects upstream nodes from downstream nodes.
 */
function isBridge(
  nodeId: string,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): boolean {
  // Get the upstream and downstream neighbors of this node
  const upstream = getNodeNeighbors(nodeId, edges, "upstream");
  const downstream = getNodeNeighbors(nodeId, edges, "downstream");

  if (upstream.length === 0 || downstream.length === 0) return false;

  // Create filtered edges and nodes (removing the target node)
  const filteredEdges = edges.filter(
    (e) => e.source !== nodeId && e.target !== nodeId
  );
  const filteredNodeIds = new Set(
    nodes.filter((n) => n.id !== nodeId).map((n) => n.id)
  );

  // Check if any upstream node can still reach any downstream node
  for (const up of upstream) {
    if (!filteredNodeIds.has(up)) continue;
    const reachable = bfsReachable(up, filteredEdges, filteredNodeIds);
    for (const down of downstream) {
      if (reachable.has(down)) return false;
    }
  }

  return true;
}

/**
 * BFS to find all reachable nodes from a starting node.
 */
function bfsReachable(
  start: string,
  edges: Edge[],
  validNodes: Set<string>
): Set<string> {
  const visited = new Set<string>();
  const queue = [start];
  visited.add(start);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const neighbors = getNodeNeighbors(current, edges, "downstream");
    for (const next of neighbors) {
      if (!visited.has(next) && validNodes.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  return visited;
}

/**
 * Gets effective replica count for a node.
 * Accounts for different redundancy mechanisms per component type:
 * - CDN: inherently distributed across regions (regions > 1 = redundant)
 * - Load Balancer: typically deployed as HA pair (layer config implies redundancy)
 * - Redis: sentinel mode provides HA failover
 * - Others: use replicas, replicaSetSize, or 1 + readReplicas
 */
function getEffectiveReplicas(node: Node<ComponentNodeData>): number {
  const config = node.data.config;
  const typeId = node.data.typeId;

  // CDN is inherently multi-region
  if (typeId === "cdn") {
    const regions = typeof config.regions === "number" ? config.regions : 1;
    return regions > 1 ? regions : 1;
  }

  // Load Balancer — in real deployments LBs run as HA pairs.
  // Treat as redundant (not SPOF) since they're a managed infra component.
  if (typeId === "load-balancer") {
    return 2;
  }

  // Redis with sentinel enabled = HA
  if (typeId === "redis-cache" && config.sentinel === true) {
    return 2;
  }

  // Blob storage with standard redundancy = multi-AZ
  if (typeId === "blob-storage" && config.redundancy === "standard") {
    return 3;
  }

  // Message Queue — Kafka/RabbitMQ/SQS are inherently distributed.
  // Partitions > 1 implies a cluster, which provides redundancy.
  if (typeId === "message-queue") {
    const partitions = typeof config.partitions === "number" ? config.partitions : 1;
    return partitions > 1 ? 2 : 1;
  }

  // API Gateway — managed service, inherently HA (like LB)
  if (typeId === "api-gateway") {
    return 2;
  }

  if (typeof config.replicas === "number" && config.replicas > 0) {
    return config.replicas;
  }
  if (typeof config.replicaSetSize === "number" && config.replicaSetSize > 0) {
    return config.replicaSetSize;
  }
  if (typeof config.readReplicas === "number") {
    return 1 + config.readReplicas;
  }
  return 1;
}

/**
 * Computes effective throughput for a node: base throughput * replicas.
 * Uses config.replicas, config.replicaSetSize, or 1 + config.readReplicas.
 * Falls back to defaultThroughput from COMPONENT_MAP.
 */
export function computeEffectiveThroughput(
  node: Node<ComponentNodeData>
): number {
  const def = COMPONENT_MAP.get(node.data.typeId);
  const configThroughput = node.data.config.throughput;
  const baseThroughput =
    typeof configThroughput === "number"
      ? configThroughput
      : (def?.defaultThroughput ?? 1000);
  const replicas = getEffectiveReplicas(node);
  return baseThroughput * replicas;
}

/**
 * Checks if a path exists matching consecutive type pairs.
 * E.g., ["api-server", "redis-cache", "postgresql"] checks:
 *   - api-server -> redis-cache path exists
 *   - redis-cache -> postgresql path exists
 */
export function hasPathMatchingTypes(
  typeSequence: string[],
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): boolean {
  if (typeSequence.length < 2) return true;

  for (let i = 0; i < typeSequence.length - 1; i++) {
    const sourceType = typeSequence[i] as ComponentTypeId;
    const targetType = typeSequence[i + 1] as ComponentTypeId;

    // Handle OR syntax with pipe: "postgresql|mongodb"
    const sourceTypes = sourceType.split("|") as ComponentTypeId[];
    const targetTypes = targetType.split("|") as ComponentTypeId[];

    let found = false;
    for (const st of sourceTypes) {
      for (const tt of targetTypes) {
        const paths = findPathsBetweenTypes(st, tt, nodes, edges);
        if (paths.length > 0) {
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) return false;
  }

  return true;
}
