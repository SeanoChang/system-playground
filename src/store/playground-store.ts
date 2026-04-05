import { create } from "zustand";
import {
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from "@xyflow/react";
import type { ComponentNodeData, ComponentTypeId, ChallengeSolution } from "@/engine/types";
import { COMPONENT_MAP } from "@/data/components";

export interface PlaygroundState {
  nodes: Node<ComponentNodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  challengeId: string | null;

  onNodesChange: OnNodesChange<Node<ComponentNodeData>>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (typeId: ComponentTypeId, position: { x: number; y: number }) => string;
  insertNodeOnEdge: (typeId: ComponentTypeId, edgeId: string, position: { x: number; y: number }) => void;
  chainConnectNodes: (nodeIds: string[]) => void;
  updateNodeConfig: (nodeId: string, key: string, value: number | string | boolean) => void;
  toggleNodeExpanded: (nodeId: string) => void;
  setSelectedNode: (nodeId: string | null) => void;
  deleteSelected: () => void;
  setChallengeId: (id: string) => void;
  getGraphJSON: () => { nodes: Node<ComponentNodeData>[]; edges: Edge[] };
  loadGraphJSON: (data: { nodes: Node<ComponentNodeData>[]; edges: Edge[] }) => void;
  loadSolution: (solution: ChallengeSolution) => void;
  reset: () => void;
}

let nodeCounter = 0;
let edgeCounter = 0;

export const usePlaygroundStore = create<PlaygroundState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  challengeId: null,

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection) => {
    set({ edges: addEdge({ ...connection, type: "animated-edge" }, get().edges) });
  },

  addNode: (typeId, position) => {
    const def = COMPONENT_MAP.get(typeId);
    if (!def) return "";

    const defaults: Record<string, number | string | boolean> = {};
    for (const field of def.configFields) {
      defaults[field.key] = field.default;
    }

    const id = `${typeId}-${++nodeCounter}`;
    const newNode: Node<ComponentNodeData> = {
      id,
      type: "component-node",
      position,
      data: {
        typeId,
        label: def.label,
        config: defaults,
        expanded: false,
      },
    };

    set({ nodes: [...get().nodes, newNode] });
    return id;
  },

  insertNodeOnEdge: (typeId, edgeId, position) => {
    const { edges } = get();
    const edge = edges.find((e) => e.id === edgeId);
    if (!edge) return;

    // Add the new node
    const newNodeId = get().addNode(typeId, position);
    if (!newNodeId) return;

    // Remove old edge, add two new edges: source → new → target
    set({
      edges: [
        ...get().edges.filter((e) => e.id !== edgeId),
        { id: `e-${++edgeCounter}`, source: edge.source, target: newNodeId, type: "animated-edge" },
        { id: `e-${++edgeCounter}`, source: newNodeId, target: edge.target, type: "animated-edge" },
      ],
    });
  },

  chainConnectNodes: (nodeIds) => {
    const { nodes, edges } = get();
    if (nodeIds.length < 2) return;

    // Sort nodes by x position (left to right)
    const sorted = [...nodeIds].sort((a, b) => {
      const nodeA = nodes.find((n) => n.id === a);
      const nodeB = nodes.find((n) => n.id === b);
      return (nodeA?.position.x ?? 0) - (nodeB?.position.x ?? 0);
    });

    // Create edges between consecutive nodes (skip if already connected in either direction)
    const existingEdgeKeys = new Set(
      edges.flatMap((e) => [`${e.source}->${e.target}`, `${e.target}->${e.source}`])
    );
    const newEdges: Edge[] = [];
    for (let i = 0; i < sorted.length - 1; i++) {
      const key = `${sorted[i]}->${sorted[i + 1]}`;
      if (!existingEdgeKeys.has(key)) {
        newEdges.push({
          id: `e-${++edgeCounter}`,
          source: sorted[i],
          target: sorted[i + 1],
          type: "animated-edge",
        });
      }
    }

    if (newEdges.length > 0) {
      set({ edges: [...edges, ...newEdges] });
    }
  },

  updateNodeConfig: (nodeId, key, value) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, config: { ...n.data.config, [key]: value } } }
          : n
      ),
    });
  },

  toggleNodeExpanded: (nodeId) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, expanded: !n.data.expanded } }
          : n
      ),
    });
  },

  setSelectedNode: (nodeId) => {
    set({ selectedNodeId: nodeId });
  },

  deleteSelected: () => {
    const { nodes, edges } = get();

    // Collect all selected node IDs (React Flow marks nodes with .selected)
    const selectedIds = new Set(
      nodes.filter((n) => n.selected).map((n) => n.id)
    );

    // Also include the single selectedNodeId as fallback
    const { selectedNodeId } = get();
    if (selectedNodeId) selectedIds.add(selectedNodeId);

    if (selectedIds.size === 0) return;

    // Also delete selected edges
    set({
      nodes: nodes.filter((n) => !selectedIds.has(n.id)),
      edges: edges.filter(
        (e) =>
          !selectedIds.has(e.source) &&
          !selectedIds.has(e.target) &&
          !e.selected
      ),
      selectedNodeId: null,
    });
  },

  setChallengeId: (id) => set({ challengeId: id }),

  getGraphJSON: () => {
    const { nodes, edges } = get();
    return { nodes, edges };
  },

  loadGraphJSON: (data) => {
    set({ nodes: data.nodes, edges: data.edges, selectedNodeId: null });
  },

  loadSolution: (solution) => {
    nodeCounter = 0;
    edgeCounter = 0;

    // Create nodes from solution definition
    const newNodes: Node<ComponentNodeData>[] = [];
    for (const sn of solution.nodes) {
      const def = COMPONENT_MAP.get(sn.typeId);
      if (!def) continue; // Skip unknown types gracefully

      const defaults: Record<string, number | string | boolean> = {};
      for (const field of def.configFields) {
        defaults[field.key] = field.default;
      }

      newNodes.push({
        id: `${sn.typeId}-${++nodeCounter}`,
        type: "component-node" as const,
        position: { x: sn.x, y: sn.y },
        data: {
          typeId: sn.typeId,
          label: def.label,
          config: { ...defaults, ...sn.config },
          expanded: false,
        },
      });
    }

    // Create edges using index mapping
    const newEdges: Edge[] = [];
    for (const se of solution.edges) {
      const sourceNode = newNodes[se.from];
      const targetNode = newNodes[se.to];
      if (!sourceNode || !targetNode) continue; // Skip if index out of bounds
      newEdges.push({
        id: `e-${++edgeCounter}`,
        source: sourceNode.id,
        target: targetNode.id,
        type: "animated-edge",
      });
    }

    set({ nodes: newNodes, edges: newEdges, selectedNodeId: null });
  },

  reset: () => {
    nodeCounter = 0;
    edgeCounter = 0;
    set({ nodes: [], edges: [], selectedNodeId: null });
  },
}));
