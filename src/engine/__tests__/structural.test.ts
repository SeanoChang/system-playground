import { describe, it, expect } from "vitest";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData } from "@/engine/types";
import { analyzeStructure } from "../structural";

function makeNode(
  id: string,
  typeId: string,
  config: Record<string, number | string | boolean> = {}
): Node<ComponentNodeData> {
  return {
    id,
    type: "component-node",
    position: { x: 0, y: 0 },
    data: { typeId: typeId as ComponentNodeData["typeId"], label: typeId, config, expanded: false },
  };
}

function makeEdge(source: string, target: string): Edge {
  return { id: `${source}-${target}`, source, target };
}

describe("analyzeStructure", () => {
  it("detects orphaned nodes as warnings", () => {
    const nodes = [
      makeNode("a", "api-server"),
      makeNode("b", "postgresql"),
      makeNode("c", "redis-cache"),
    ];
    const edges: Edge[] = [makeEdge("a", "b")];
    const issues = analyzeStructure(nodes, edges);
    const orphanIssues = issues.filter((i) => i.type === "orphaned");
    expect(orphanIssues).toHaveLength(1);
    expect(orphanIssues[0].nodeIds).toContain("c");
    expect(orphanIssues[0].severity).toBe("warning");
  });

  it("detects SPOFs as errors", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("api", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("lb", "api"), makeEdge("api", "db")];
    const issues = analyzeStructure(nodes, edges);
    const spofIssues = issues.filter((i) => i.type === "spof");
    expect(spofIssues.length).toBeGreaterThan(0);
    expect(spofIssues[0].severity).toBe("error");
  });

  it("detects no connections when multiple nodes have no edges", () => {
    const nodes = [
      makeNode("a", "api-server"),
      makeNode("b", "postgresql"),
    ];
    const edges: Edge[] = [];
    const issues = analyzeStructure(nodes, edges);
    const noConnIssues = issues.filter(
      (i) => i.message.toLowerCase().includes("no connections")
    );
    expect(noConnIssues.length).toBeGreaterThan(0);
    expect(noConnIssues[0].severity).toBe("error");
  });

  it("well-designed system has fewer structural issues", () => {
    const nodes = [
      makeNode("lb1", "load-balancer"),
      makeNode("lb2", "load-balancer"),
      makeNode("api1", "api-server", { replicas: 3 }),
      makeNode("api2", "api-server", { replicas: 3 }),
      makeNode("cache", "redis-cache"),
      makeNode("db", "postgresql", { readReplicas: 2 }),
    ];
    const edges: Edge[] = [
      makeEdge("lb1", "api1"),
      makeEdge("lb1", "api2"),
      makeEdge("lb2", "api1"),
      makeEdge("lb2", "api2"),
      makeEdge("api1", "cache"),
      makeEdge("api2", "cache"),
      makeEdge("cache", "db"),
    ];
    const issues = analyzeStructure(nodes, edges);
    const errors = issues.filter((i) => i.severity === "error");
    // A well-designed system should have few or no errors
    expect(errors.length).toBeLessThanOrEqual(1);
  });

  it("returns empty for a single node with no edges", () => {
    const nodes = [makeNode("a", "api-server")];
    const edges: Edge[] = [];
    const issues = analyzeStructure(nodes, edges);
    // Single node with no edges: should not trigger "no connections" (needs >1 node)
    const noConnIssues = issues.filter(
      (i) => i.message.toLowerCase().includes("no connections")
    );
    expect(noConnIssues).toHaveLength(0);
  });
});
