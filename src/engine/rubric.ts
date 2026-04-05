import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, RubricItem, RubricResult } from "./types";
import {
  findSPOFs,
  findPathsBetweenTypes,
  hasPathMatchingTypes,
} from "./graph-utils";
import type { ComponentTypeId } from "./types";

/**
 * Evaluate a single rubric rule against the current graph.
 */
function evaluateRule(
  rule: string,
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): boolean {
  // hasNodeType:redis-cache  or  hasNodeType:postgresql|mongodb
  if (rule.startsWith("hasNodeType:")) {
    const types = rule.slice("hasNodeType:".length).split("|");
    return types.some((t) => nodes.some((n) => n.data.typeId === t));
  }

  // noSPOF
  if (rule === "noSPOF") {
    return findSPOFs(nodes, edges).length === 0;
  }

  // hasReadReplicas
  if (rule === "hasReadReplicas") {
    return nodes.some((n) => {
      const rr = n.data.config.readReplicas;
      return typeof rr === "number" && rr > 0;
    });
  }

  // hasMultipleReplicas:api-server
  if (rule.startsWith("hasMultipleReplicas:")) {
    const typeId = rule.slice("hasMultipleReplicas:".length);
    return nodes.some((n) => {
      if (n.data.typeId !== typeId) return false;
      const replicas = n.data.config.replicas;
      return typeof replicas === "number" && replicas > 1;
    });
  }

  // cacheBeforeDB — path exists: api-server -> redis-cache -> (postgresql|mongodb)
  if (rule === "cacheBeforeDB") {
    return hasPathMatchingTypes(
      ["api-server", "redis-cache", "postgresql|mongodb"],
      nodes,
      edges
    );
  }

  // hasPath:load-balancer->api-server->redis-cache->postgresql|mongodb
  if (rule.startsWith("hasPath:")) {
    const pathStr = rule.slice("hasPath:".length);
    const typeSequence = pathStr.split("->");
    return hasPathMatchingTypes(typeSequence, nodes, edges);
  }

  // Unknown rule — fail safe
  return false;
}

/**
 * Phase 3: Evaluate all rubric items against the current graph.
 */
export function evaluateRubric(
  rubricItems: RubricItem[],
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): RubricResult[] {
  return rubricItems.map((item) => {
    const passed = evaluateRule(item.rule, nodes, edges);
    return {
      item,
      passed,
      earnedPoints: passed ? item.points : 0,
    };
  });
}
