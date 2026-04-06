import { describe, it, expect } from "vitest";
import type { Node, Edge } from "@xyflow/react";
import type { ComponentNodeData } from "@/engine/types";
import {
  getNodeNeighbors,
  findOrphanedNodes,
  findSPOFs,
  findAllPaths,
  computeEffectiveThroughput,
  findPathsBetweenTypes,
  hasPathMatchingTypes,
} from "../graph-utils";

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

describe("getNodeNeighbors", () => {
  const edges: Edge[] = [
    makeEdge("a", "b"),
    makeEdge("a", "c"),
    makeEdge("b", "d"),
  ];

  it("returns downstream neighbors", () => {
    const result = getNodeNeighbors("a", edges, "downstream");
    expect(result).toEqual(["b", "c"]);
  });

  it("returns upstream neighbors", () => {
    const result = getNodeNeighbors("b", edges, "upstream");
    expect(result).toEqual(["a"]);
  });

  it("returns empty for node with no connections in that direction", () => {
    const result = getNodeNeighbors("d", edges, "downstream");
    expect(result).toEqual([]);
  });
});

describe("findOrphanedNodes", () => {
  it("detects nodes with zero connections", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "postgresql"), makeNode("c", "redis-cache")];
    const edges: Edge[] = [makeEdge("a", "b")];
    const orphans = findOrphanedNodes(nodes, edges);
    expect(orphans).toEqual(["c"]);
  });

  it("returns empty when all nodes are connected", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "postgresql")];
    const edges: Edge[] = [makeEdge("a", "b")];
    const orphans = findOrphanedNodes(nodes, edges);
    expect(orphans).toEqual([]);
  });

  it("returns all nodes when there are no edges", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "postgresql")];
    const orphans = findOrphanedNodes(nodes, []);
    expect(orphans).toEqual(["a", "b"]);
  });
});

describe("findAllPaths", () => {
  it("finds a simple path", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "redis-cache"), makeNode("c", "postgresql")];
    const edges: Edge[] = [makeEdge("a", "b"), makeEdge("b", "c")];
    const paths = findAllPaths("a", "c", nodes, edges);
    expect(paths).toEqual([["a", "b", "c"]]);
  });

  it("finds multiple paths", () => {
    const nodes = [
      makeNode("a", "load-balancer"),
      makeNode("b", "api-server"),
      makeNode("c", "api-server"),
      makeNode("d", "postgresql"),
    ];
    const edges: Edge[] = [
      makeEdge("a", "b"),
      makeEdge("a", "c"),
      makeEdge("b", "d"),
      makeEdge("c", "d"),
    ];
    const paths = findAllPaths("a", "d", nodes, edges);
    expect(paths).toHaveLength(2);
    expect(paths).toContainEqual(["a", "b", "d"]);
    expect(paths).toContainEqual(["a", "c", "d"]);
  });

  it("returns empty when no path exists", () => {
    const nodes = [makeNode("a", "api-server"), makeNode("b", "postgresql")];
    const edges: Edge[] = [];
    const paths = findAllPaths("a", "b", nodes, edges);
    expect(paths).toEqual([]);
  });
});

describe("findSPOFs", () => {
  it("detects a single point of failure in a chain", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("api", "api-server", { replicas: 1 }),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("lb", "api"), makeEdge("api", "db")];
    const spofs = findSPOFs(nodes, edges);
    // api is a SPOF because removing it disconnects lb from db
    expect(spofs).toContain("api");
  });

  it("does not flag nodes with multiple replicas as SPOF (bridge test)", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("api", "api-server", { replicas: 3 }),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("lb", "api"), makeEdge("api", "db")];
    const spofs = findSPOFs(nodes, edges);
    // api has 3 replicas, so it is not a SPOF even though it's a bridge
    expect(spofs).not.toContain("api");
  });

  it("detects exit node with single instance as SPOF", () => {
    // PostgreSQL with 0 read replicas = 1 effective instance, and it's the exit node
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("api", "api-server", { replicas: 3 }),
      makeNode("db", "postgresql", { readReplicas: 0 }),
    ];
    const edges: Edge[] = [makeEdge("lb", "api"), makeEdge("api", "db")];
    const spofs = findSPOFs(nodes, edges);
    // db is an exit node with 1 effective replica (1 + 0 readReplicas)
    expect(spofs).toContain("db");
  });

  it("returns empty for well-connected graph with redundancy", () => {
    const nodes = [
      makeNode("lb", "load-balancer"),
      makeNode("lb2", "load-balancer"),
      makeNode("api1", "api-server", { replicas: 2 }),
      makeNode("api2", "api-server", { replicas: 2 }),
      makeNode("db", "postgresql", { readReplicas: 2 }),
    ];
    const edges: Edge[] = [
      makeEdge("lb", "api1"),
      makeEdge("lb", "api2"),
      makeEdge("lb2", "api1"),
      makeEdge("lb2", "api2"),
      makeEdge("api1", "db"),
      makeEdge("api2", "db"),
    ];
    const spofs = findSPOFs(nodes, edges);
    // db has readReplicas=2 so effective replicas=3, lb has 2 instances, api has 2 nodes
    expect(spofs).toEqual([]);
  });
});

describe("computeEffectiveThroughput", () => {
  it("uses replicas config for api-server", () => {
    const node = makeNode("api", "api-server", { replicas: 3, throughput: 2000 });
    const throughput = computeEffectiveThroughput(node);
    // defaultThroughput for api-server is 2000, replicas=3
    expect(throughput).toBe(6000);
  });

  it("uses replicaSetSize for mongodb", () => {
    const node = makeNode("db", "mongodb", { replicaSetSize: 3 });
    const throughput = computeEffectiveThroughput(node);
    // defaultThroughput for mongodb is 10000, replicaSetSize=3
    expect(throughput).toBe(30000);
  });

  it("uses 1 + readReplicas for postgresql", () => {
    const node = makeNode("db", "postgresql", { readReplicas: 2 });
    const throughput = computeEffectiveThroughput(node);
    // defaultThroughput for postgresql is 5000, effective replicas = 1 + 2 = 3
    expect(throughput).toBe(15000);
  });

  it("falls back to default throughput with no replica config", () => {
    // LB now returns replicas=2 (HA pair), so throughput = 100000 * 2
    const node = makeNode("lb", "load-balancer");
    const throughput = computeEffectiveThroughput(node);
    expect(throughput).toBe(200000);
  });

  it("treats CDN with multiple regions as redundant", () => {
    const node = makeNode("cdn", "cdn", { regions: 5 });
    const throughput = computeEffectiveThroughput(node);
    // CDN defaultThroughput=500000, regions=5
    expect(throughput).toBe(2500000);
  });

  it("treats Redis with sentinel as HA (2 replicas)", () => {
    const node = makeNode("cache", "redis-cache", { sentinel: true });
    const throughput = computeEffectiveThroughput(node);
    // Redis defaultThroughput=100000, sentinel=true → 2 replicas
    expect(throughput).toBe(200000);
  });
});

describe("findPathsBetweenTypes", () => {
  it("finds paths between node types", () => {
    const nodes = [
      makeNode("api", "api-server"),
      makeNode("cache", "redis-cache"),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("api", "cache"), makeEdge("cache", "db")];
    const paths = findPathsBetweenTypes("api-server", "postgresql", nodes, edges);
    expect(paths.length).toBeGreaterThan(0);
    expect(paths[0]).toEqual(["api", "cache", "db"]);
  });
});

describe("hasPathMatchingTypes", () => {
  it("returns true when consecutive type pairs have connecting paths", () => {
    const nodes = [
      makeNode("api", "api-server"),
      makeNode("cache", "redis-cache"),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [makeEdge("api", "cache"), makeEdge("cache", "db")];
    expect(hasPathMatchingTypes(["api-server", "redis-cache", "postgresql"], nodes, edges)).toBe(true);
  });

  it("returns false when path is missing", () => {
    const nodes = [
      makeNode("api", "api-server"),
      makeNode("db", "postgresql"),
    ];
    const edges: Edge[] = [];
    expect(hasPathMatchingTypes(["api-server", "postgresql"], nodes, edges)).toBe(false);
  });
});
