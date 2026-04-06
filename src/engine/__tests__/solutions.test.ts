import { describe, it, expect } from "vitest";
import { compile } from "../compiler";
import { CHALLENGES, CHALLENGE_MAP } from "@/data/challenges";
import { SOLUTIONS } from "@/data/solutions";
import { COMPONENT_MAP } from "@/data/components";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, ChallengeSolution } from "../types";

function loadSolution(solution: ChallengeSolution) {
  let nodeCounter = 0;
  let edgeCounter = 0;

  const nodes: Node<ComponentNodeData>[] = [];
  for (const sn of solution.nodes) {
    const def = COMPONENT_MAP.get(sn.typeId);
    if (!def) continue;
    const defaults: Record<string, number | string | boolean> = {};
    for (const field of def.configFields) {
      defaults[field.key] = field.default;
    }
    nodes.push({
      id: `${sn.typeId}-${++nodeCounter}`,
      type: "component-node",
      position: { x: sn.x, y: sn.y },
      data: {
        typeId: sn.typeId,
        label: def.label,
        config: { ...defaults, ...sn.config },
        expanded: false,
      },
    });
  }

  const edges: Edge[] = [];
  for (const se of solution.edges) {
    const src = nodes[se.from];
    const tgt = nodes[se.to];
    if (!src || !tgt) continue;
    edges.push({
      id: `e-${++edgeCounter}`,
      source: src.id,
      target: tgt.id,
    });
  }

  return { nodes, edges };
}

describe("solution validation", () => {
  for (const challenge of CHALLENGES) {
    const solution = SOLUTIONS[challenge.id];
    if (!solution) continue;

    it(`${challenge.id}: should score >= 70% on rubric`, () => {
      const { nodes, edges } = loadSolution(solution);
      const result = compile(nodes, edges, challenge);

      const pct = result.maxScore > 0 ? (result.totalScore / result.maxScore) * 100 : 0;

      // Log details for debugging
      const failedRubric = result.rubricResults.filter((r) => !r.passed);
      const failedScenarios = result.scenarioResults.filter((r) => !r.passed);

      {
        console.log(`\n=== ${challenge.id}: ${result.totalScore}/${result.maxScore} (${Math.round(pct)}%) ===`);
        if (failedRubric.length > 0) {
          console.log("Failed rubric items:");
          for (const r of failedRubric) {
            console.log(`  ✕ ${r.item.description} (${r.item.points}pts) — rule: ${r.item.rule}`);
          }
        }
        if (failedScenarios.length > 0) {
          console.log("Failed scenarios:");
          for (const s of failedScenarios) {
            console.log(`  ✕ ${s.scenario.description}: ${s.description}`);
          }
        }
        if (result.structuralIssues.length > 0) {
          console.log("Structural issues:");
          for (const i of result.structuralIssues) {
            console.log(`  ${i.severity}: ${i.message}`);
          }
        }
      }

      expect(pct).toBeGreaterThanOrEqual(70);
    });
  }
});
