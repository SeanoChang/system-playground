import type { Node, Edge } from "@xyflow/react";
import type {
  ComponentNodeData,
  Challenge,
  CompileResult,
  NodeHealth,
  NodeSimulationState,
} from "./types";
import { analyzeStructure } from "./structural";
import { runAllScenarios } from "./scenarios";
import { evaluateRubric } from "./rubric";
import { findSPOFs, computeEffectiveThroughput } from "./graph-utils";

const HEALTH_PRIORITY: Record<NodeHealth, number> = {
  healthy: 0,
  warning: 1,
  failing: 2,
};

/**
 * Merge node states from all scenarios.
 * Worst health from any scenario wins.
 */
function mergeNodeStates(
  nodes: Node<ComponentNodeData>[],
  scenarioStates: Array<Record<string, NodeSimulationState>>
): Record<string, NodeSimulationState> {
  const merged: Record<string, NodeSimulationState> = {};

  // Initialize all nodes as healthy
  for (const node of nodes) {
    merged[node.id] = {
      health: "healthy",
      statusMessage: "OK",
      currentLoad: 0,
      maxCapacity: computeEffectiveThroughput(node),
      isSPOF: false,
      badges: [],
    };
  }

  // Apply worst state from each scenario
  for (const states of scenarioStates) {
    for (const [nodeId, state] of Object.entries(states)) {
      const current = merged[nodeId];
      if (!current) continue;

      if (HEALTH_PRIORITY[state.health] > HEALTH_PRIORITY[current.health]) {
        merged[nodeId] = {
          ...state,
          isSPOF: current.isSPOF, // Preserve SPOF marking
          badges: [...current.badges, ...state.badges],
        };
      }

      // Keep the highest load seen
      if (state.currentLoad > current.currentLoad) {
        merged[nodeId].currentLoad = state.currentLoad;
      }
    }
  }

  return merged;
}

/**
 * Determine overall health from all node states and scenario results.
 */
function computeOverallHealth(
  nodeStates: Record<string, NodeSimulationState>,
  scenarioPassed: boolean[]
): NodeHealth {
  const anyFailing = Object.values(nodeStates).some(
    (s) => s.health === "failing"
  );
  const anyScenarioFailed = scenarioPassed.some((p) => !p);

  if (anyFailing || anyScenarioFailed) return "failing";

  const anyWarning = Object.values(nodeStates).some(
    (s) => s.health === "warning"
  );
  if (anyWarning) return "warning";

  return "healthy";
}

/**
 * Orchestrates all 3 phases of compilation:
 * 1. Structural analysis
 * 2. Scenario simulation
 * 3. Rubric evaluation
 */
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

  // Phase 3: Rubric evaluation
  const rubricResults = evaluateRubric(challenge.rubric, nodes, edges);

  // Calculate scores — rubric + scenario bonus
  const rubricEarned = rubricResults.reduce((sum, r) => sum + r.earnedPoints, 0);
  const maxRubricScore = rubricResults.reduce((sum, r) => sum + r.item.points, 0);

  const scenarioBonusPerPass = Math.floor(maxRubricScore * 0.1);
  const scenarioBonusMax = scenarioBonusPerPass * scenarioResults.length;
  const scenarioBonusEarned = scenarioResults.filter((r) => r.passed).length * scenarioBonusPerPass;

  const totalScore = rubricEarned + scenarioBonusEarned;
  const maxScore = maxRubricScore + scenarioBonusMax;

  // Merge node states from all scenarios
  const scenarioStates = scenarioResults.map((r) => r.affectedNodes);
  const nodeStates = mergeNodeStates(nodes, scenarioStates);

  // Mark SPOFs in node states
  const spofIds = findSPOFs(nodes, edges);
  for (const id of spofIds) {
    if (nodeStates[id]) {
      nodeStates[id].isSPOF = true;
      if (!nodeStates[id].badges.includes("SPOF")) {
        nodeStates[id].badges.push("SPOF");
      }
    }
  }

  // Calculate overall health
  const overallHealth = computeOverallHealth(
    nodeStates,
    scenarioResults.map((r) => r.passed)
  );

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
