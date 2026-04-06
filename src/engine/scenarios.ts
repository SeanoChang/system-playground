import type { Node, Edge } from "@xyflow/react";
import type {
  ComponentNodeData,
  ChallengeConstraints,
  Scenario,
  ScenarioResult,
  NodeSimulationState,
} from "./types";
import {
  getNodeNeighbors,
  computeEffectiveThroughput,
} from "./graph-utils";

/**
 * Calculate base requests per second from DAU.
 * Assumes 10 requests per user per day, spread over 86400 seconds.
 */
function baseRPS(constraints: ChallengeConstraints): number {
  return (constraints.dailyActiveUsers * 10) / 86400;
}

/**
 * Find entry nodes (nodes with no upstream connections that have at least one downstream).
 */
function findEntryNodes(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): Node<ComponentNodeData>[] {
  return nodes.filter((n) => {
    const upstream = getNodeNeighbors(n.id, edges, "upstream");
    const downstream = getNodeNeighbors(n.id, edges, "downstream");
    return upstream.length === 0 && downstream.length > 0;
  });
}

/**
 * Propagate load through the graph via BFS from entry nodes.
 * Split load equally among downstream neighbors.
 * Returns a map of nodeId -> load.
 */
function propagateLoad(
  rps: number,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): Map<string, number> {
  const loadMap = new Map<string, number>();
  const entryNodes = findEntryNodes(nodes, edges);

  if (entryNodes.length === 0) {
    // If no entry nodes, distribute to all nodes
    for (const n of nodes) {
      loadMap.set(n.id, rps / nodes.length);
    }
    return loadMap;
  }

  // Split initial load among entry nodes
  const perEntryLoad = rps / entryNodes.length;
  const queue: Array<{ nodeId: string; load: number }> = [];

  for (const entry of entryNodes) {
    const currentLoad = loadMap.get(entry.id) || 0;
    loadMap.set(entry.id, currentLoad + perEntryLoad);
    queue.push({ nodeId: entry.id, load: perEntryLoad });
  }

  const CACHE_HIT_RATE = 0.90;
  // Minimum load threshold to stop propagation (prevents infinite loops in cyclic graphs)
  const MIN_LOAD_THRESHOLD = 1;

  // BFS propagation
  while (queue.length > 0) {
    const { nodeId, load } = queue.shift()!;
    // Stop propagating negligible load (handles cycles via natural decay)
    if (load < MIN_LOAD_THRESHOLD) continue;

    const downstream = getNodeNeighbors(nodeId, edges, "downstream");
    if (downstream.length === 0) continue;

    const currentNode = nodes.find((n) => n.id === nodeId);
    const isCacheNode = currentNode?.data.typeId === "redis-cache";

    // Cache absorption: when a cache node forwards load downstream,
    // only cache misses propagate (the cache absorbs most reads)
    const outboundLoad = isCacheNode ? load * (1 - CACHE_HIT_RATE) : load;

    const perChildLoad = outboundLoad / downstream.length;

    // Additional sibling model: if this node fans out to both cache + DB,
    // DB only gets cache-miss share
    const downstreamNodes = downstream.map((id) =>
      nodes.find((n) => n.id === id)
    );
    const hasCacheChild = downstreamNodes.some(
      (n) => n?.data.typeId === "redis-cache"
    );
    const dbChildIds = new Set(
      downstreamNodes
        .filter(
          (n) =>
            n?.data.typeId === "postgresql" || n?.data.typeId === "mongodb"
        )
        .map((n) => n!.id)
    );

    for (const childId of downstream) {
      let childLoad = perChildLoad;

      // If there's a cache sibling, DB only gets cache misses
      if (hasCacheChild && dbChildIds.has(childId)) {
        childLoad = perChildLoad * (1 - CACHE_HIT_RATE);
      }

      const currentLoad = loadMap.get(childId) || 0;
      loadMap.set(childId, currentLoad + childLoad);
      queue.push({ nodeId: childId, load: childLoad });
    }
  }

  return loadMap;
}

/**
 * Build NodeSimulationState from load map.
 */
function buildNodeStates(
  loadMap: Map<string, number>,
  nodes: Node<ComponentNodeData>[]
): Record<string, NodeSimulationState> {
  const states: Record<string, NodeSimulationState> = {};

  for (const node of nodes) {
    const currentLoad = loadMap.get(node.id) || 0;
    const maxCapacity = computeEffectiveThroughput(node);
    const ratio = maxCapacity > 0 ? currentLoad / maxCapacity : 1;

    let health: NodeSimulationState["health"];
    let statusMessage: string;

    if (ratio > 1) {
      health = "failing";
      statusMessage = `Overloaded: ${Math.round(currentLoad)} / ${maxCapacity} RPS`;
    } else if (ratio > 0.8) {
      health = "warning";
      statusMessage = `High load: ${Math.round(currentLoad)} / ${maxCapacity} RPS`;
    } else {
      health = "healthy";
      statusMessage = `OK: ${Math.round(currentLoad)} / ${maxCapacity} RPS`;
    }

    states[node.id] = {
      health,
      statusMessage,
      currentLoad: Math.round(currentLoad),
      maxCapacity,
      isSPOF: false,
      badges: [],
    };
  }

  return states;
}

/**
 * Check if any node in the states is failing.
 */
function hasFailingNode(states: Record<string, NodeSimulationState>): boolean {
  return Object.values(states).some((s) => s.health === "failing");
}

/**
 * Simulate a traffic spike scenario.
 */
function simulateTrafficSpike(
  scenario: Scenario,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  constraints: ChallengeConstraints
): ScenarioResult {
  const multiplier = scenario.multiplier ?? 3;
  const rps = baseRPS(constraints) * multiplier;
  const loadMap = propagateLoad(rps, nodes, edges);
  const affectedNodes = buildNodeStates(loadMap, nodes);
  const passed = !hasFailingNode(affectedNodes);

  return {
    scenario,
    passed,
    affectedNodes,
    description: passed
      ? `System handles ${multiplier}x traffic spike (${Math.round(rps)} RPS)`
      : `System fails under ${multiplier}x traffic spike (${Math.round(rps)} RPS)`,
  };
}

/**
 * Simulate a node failure scenario.
 */
function simulateNodeFailure(
  scenario: Scenario,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  constraints: ChallengeConstraints
): ScenarioResult {
  const targetType = scenario.target;
  const rps = baseRPS(constraints);

  // Remove one instance of the target type
  const targetNodes = nodes.filter((n) => n.data.typeId === targetType);
  if (targetNodes.length === 0) {
    return {
      scenario,
      passed: false,
      affectedNodes: {},
      description: `No ${targetType} nodes found to fail`,
    };
  }

  // Remove the first instance
  const removedNode = targetNodes[0];
  const remainingNodes = nodes.filter((n) => n.id !== removedNode.id);
  const remainingEdges = edges.filter(
    (e) => e.source !== removedNode.id && e.target !== removedNode.id
  );

  const loadMap = propagateLoad(rps, remainingNodes, remainingEdges);
  const affectedNodes = buildNodeStates(loadMap, remainingNodes);
  const passed = !hasFailingNode(affectedNodes);

  return {
    scenario,
    passed,
    affectedNodes,
    description: passed
      ? `System survives failure of ${targetType}`
      : `System fails when ${targetType} goes down`,
  };
}

/**
 * Simulate a cache stampede scenario.
 */
function simulateCacheStampede(
  scenario: Scenario,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  constraints: ChallengeConstraints
): ScenarioResult {
  // Check if any cache exists
  const cacheNodes = nodes.filter((n) => n.data.typeId === "redis-cache");
  if (cacheNodes.length === 0) {
    return {
      scenario,
      passed: false,
      affectedNodes: {},
      description: "No cache layer present. Cache stampede would overwhelm database.",
    };
  }

  // If any cache node has TTL jitter enabled, the stampede is mitigated
  const hasTtlJitter = cacheNodes.some(
    (n) => n.data.config.ttlJitter === true
  );

  if (hasTtlJitter) {
    // TTL jitter prevents simultaneous expiry — stampede is mitigated
    const rps = baseRPS(constraints);
    const loadMap = propagateLoad(rps, nodes, edges);
    const affectedNodes = buildNodeStates(loadMap, nodes);
    return {
      scenario,
      passed: true,
      affectedNodes,
      description:
        "TTL jitter prevents simultaneous cache expiry — stampede mitigated",
    };
  }

  // No jitter: simulate stampede with 1.5x base load, DB gets extra pressure
  const rps = baseRPS(constraints) * 1.5;
  const loadMap = propagateLoad(rps, nodes, edges);

  // DB nodes get extra pressure during stampede (1.5x on top)
  const dbTypes = new Set(["postgresql", "mongodb"]);
  for (const node of nodes) {
    if (dbTypes.has(node.data.typeId)) {
      const currentLoad = loadMap.get(node.id) || 0;
      loadMap.set(node.id, currentLoad * 1.5);
    }
  }

  const affectedNodes = buildNodeStates(loadMap, nodes);
  const passed = !hasFailingNode(affectedNodes);

  return {
    scenario,
    passed,
    affectedNodes,
    description: passed
      ? "System handles cache stampede gracefully"
      : "Database overwhelmed during cache stampede — consider enabling TTL jitter",
  };
}

/**
 * Simulate a network partition scenario.
 */
function simulateNetworkPartition(
  scenario: Scenario,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): ScenarioResult {
  // Check if graph has redundant paths (any node with >1 downstream connection)
  const hasRedundancy = nodes.some((n) => {
    const downstream = getNodeNeighbors(n.id, edges, "downstream");
    return downstream.length > 1;
  });

  const affectedNodes: Record<string, NodeSimulationState> = {};
  for (const node of nodes) {
    affectedNodes[node.id] = {
      health: hasRedundancy ? "healthy" : "warning",
      statusMessage: hasRedundancy
        ? "Redundant paths available"
        : "No redundant paths",
      currentLoad: 0,
      maxCapacity: computeEffectiveThroughput(node),
      isSPOF: false,
      badges: [],
    };
  }

  return {
    scenario,
    passed: hasRedundancy,
    affectedNodes,
    description: hasRedundancy
      ? "System has redundant paths to survive network partition"
      : "No redundant paths. Network partition would cause outage.",
  };
}

/**
 * Phase 2: Run all scenario simulations.
 */
export function runAllScenarios(
  scenarios: Scenario[],
  nodes: Node<ComponentNodeData>[],
  edges: Edge[],
  constraints: ChallengeConstraints
): ScenarioResult[] {
  return scenarios.map((scenario) => {
    switch (scenario.type) {
      case "traffic_spike":
        return simulateTrafficSpike(scenario, nodes, edges, constraints);
      case "node_failure":
        return simulateNodeFailure(scenario, nodes, edges, constraints);
      case "cache_stampede":
        return simulateCacheStampede(scenario, nodes, edges, constraints);
      case "network_partition":
        return simulateNetworkPartition(scenario, nodes, edges);
      default:
        return {
          scenario,
          passed: false,
          affectedNodes: {},
          description: `Unknown scenario type: ${(scenario as Scenario).type}`,
        };
    }
  });
}
