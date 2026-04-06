/**
 * Validates all solutions against their challenges.
 * Run with: npx tsx scripts/validate-solutions.ts
 */
import { compile } from "../src/engine/compiler";
import { CHALLENGES } from "../src/data/challenges";
import { SOLUTIONS } from "../src/data/solutions";
import { COMPONENT_MAP } from "../src/data/components";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, ChallengeSolution } from "../src/engine/types";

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

console.log("Validating all solutions...\n");

let allPass = true;

for (const challenge of CHALLENGES) {
  const solution = SOLUTIONS[challenge.id];
  if (!solution) {
    console.log(`⚠ ${challenge.id}: NO SOLUTION DEFINED`);
    continue;
  }

  const { nodes, edges } = loadSolution(solution);
  const result = compile(nodes, edges, challenge);
  const pct = result.maxScore > 0 ? Math.round((result.totalScore / result.maxScore) * 100) : 0;
  const icon = pct >= 80 ? "✓" : pct >= 70 ? "~" : "✕";

  console.log(`${icon} ${challenge.id}: ${result.totalScore}/${result.maxScore} (${pct}%)`);

  const failedRubric = result.rubricResults.filter((r) => !r.passed);
  if (failedRubric.length > 0) {
    for (const r of failedRubric) {
      console.log(`    ✕ rubric: ${r.item.description} (${r.item.points}pts) — rule: ${r.item.rule}`);
    }
  }

  const failedScenarios = result.scenarioResults.filter((r) => !r.passed);
  if (failedScenarios.length > 0) {
    for (const s of failedScenarios) {
      console.log(`    ✕ scenario: ${s.scenario.description}`);
      console.log(`      ${s.description}`);
    }
  }

  if (result.structuralIssues.length > 0) {
    for (const i of result.structuralIssues) {
      console.log(`    ${i.severity === "error" ? "✕" : "!"} structural: ${i.message}`);
    }
  }

  if (pct < 70) allPass = false;
}

console.log(allPass ? "\n✓ All solutions pass" : "\n✕ Some solutions need fixing");
process.exit(allPass ? 0 : 1);
