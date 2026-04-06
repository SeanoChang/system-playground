import { describe, it, expect } from "vitest";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData, Challenge } from "@/engine/types";
import { compile } from "../compiler";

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

const testChallenge: Challenge = {
  id: "test-challenge",
  title: "Test Challenge",
  description: "A test challenge",
  difficulty: "medium",
  tags: ["test"],
  constraints: {
    dailyActiveUsers: 1000000,
    readWriteRatio: "10:1",
    latencyP99: 200,
    uptime: 99.9,
  },
  scenarios: [
    { type: "traffic_spike", multiplier: 3, description: "3x traffic spike" },
    { type: "node_failure", target: "api-server", description: "API server failure" },
  ],
  rubric: [
    { id: "r1", description: "Has a load balancer", points: 10, rule: "hasNodeType:load-balancer" },
    { id: "r2", description: "Has a database", points: 10, rule: "hasNodeType:postgresql|mongodb" },
    { id: "r3", description: "No SPOFs", points: 20, rule: "noSPOF" },
    { id: "r4", description: "Has cache before DB", points: 10, rule: "cacheBeforeDB" },
  ],
  hints: [],
};

describe("compile", () => {
  it("bad design scores low", () => {
    // Just a single API server and DB with no redundancy
    const nodes = [
      makeNode("api", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("api", "db")];

    const result = compile(nodes, edges, testChallenge);

    // Should have structural issues (SPOFs)
    expect(result.structuralIssues.length).toBeGreaterThan(0);
    // Should fail some rubric items (no load balancer, SPOFs present, no cache)
    expect(result.totalScore).toBeLessThan(result.maxScore);
    // Max score = rubric(50) + scenario bonus(2 × floor(50*0.1) = 10) = 60
    expect(result.maxScore).toBe(60);
    // Should score at most 20 (only has DB = 10pts rubric, possibly some scenario bonus)
    expect(result.totalScore).toBeLessThanOrEqual(20);
  });

  it("good design scores high", () => {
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

    const result = compile(nodes, edges, testChallenge);

    // Should score well
    expect(result.totalScore).toBeGreaterThanOrEqual(30);
    // Has load balancer and DB for sure
    const hasLb = result.rubricResults.find((r) => r.item.id === "r1");
    expect(hasLb?.passed).toBe(true);
    const hasDb = result.rubricResults.find((r) => r.item.id === "r2");
    expect(hasDb?.passed).toBe(true);
    // Has cache before DB
    const cacheBeforeDb = result.rubricResults.find((r) => r.item.id === "r4");
    expect(cacheBeforeDb?.passed).toBe(true);
  });

  it("marks SPOFs in node states", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("api", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("lb", "api"), makeEdge("api", "db")];

    const result = compile(nodes, edges, testChallenge);

    // api should be marked as SPOF in node states
    const apiState = result.nodeStates["api"];
    expect(apiState).toBeDefined();
    expect(apiState.isSPOF).toBe(true);
  });

  it("returns overall health based on scenario results", () => {
    // A system that can't handle the load should report failing health
    // Use a challenge with higher DAU so the load overwhelms the single server
    const heavyChallenge: Challenge = {
      ...testChallenge,
      constraints: {
        ...testChallenge.constraints,
        dailyActiveUsers: 100000000, // 100M DAU -> ~11574 base RPS, 3x = ~34722 RPS
      },
    };
    const nodes = [
      makeNode("api", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("api", "db")];

    const result = compile(nodes, edges, heavyChallenge);

    // With 100M DAU and only 1 api-server (2000 RPS cap), should be failing
    expect(result.overallHealth).toBe("failing");
  });

  it("compiles empty graph without error", () => {
    const result = compile([], [], testChallenge);
    // noSPOF passes on empty graph (20 pts rubric)
    // traffic_spike passes on empty graph (no failing nodes) = 5 pts scenario bonus
    // Other rules fail: no LB, no DB, no cache; node_failure scenario fails
    expect(result.totalScore).toBe(25);
    expect(result.maxScore).toBe(60);
    expect(result.structuralIssues).toEqual([]);
    // Scenarios fail (no nodes to handle traffic), so overall is "failing"
    expect(result.overallHealth).toBe("failing");
  });
});
