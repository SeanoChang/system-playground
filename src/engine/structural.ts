import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, StructuralIssue } from "./types";
import { findOrphanedNodes, findSPOFs } from "./graph-utils";

/**
 * Phase 1: Structural analysis.
 * Checks for orphaned nodes, SPOFs, and missing connections.
 */
export function analyzeStructure(
  nodes: Node<ComponentNodeData>[],
  edges: Edge[]
): StructuralIssue[] {
  const issues: StructuralIssue[] = [];

  // Check for no connections when there are multiple nodes
  if (nodes.length > 1 && edges.length === 0) {
    issues.push({
      type: "no_path",
      nodeIds: nodes.map((n) => n.id),
      message: "No connections between components. Connect nodes to define data flow.",
      severity: "error",
    });
  }

  // Check for orphaned nodes
  const orphanIds = findOrphanedNodes(nodes, edges);
  if (orphanIds.length > 0) {
    for (const id of orphanIds) {
      issues.push({
        type: "orphaned",
        nodeIds: [id],
        message: `Node "${id}" is not connected to any other component.`,
        severity: "warning",
      });
    }
  }

  // Check for SPOFs
  const spofIds = findSPOFs(nodes, edges);
  if (spofIds.length > 0) {
    for (const id of spofIds) {
      issues.push({
        type: "spof",
        nodeIds: [id],
        message: `Node "${id}" is a single point of failure. Add redundancy.`,
        severity: "error",
      });
    }
  }

  return issues;
}
