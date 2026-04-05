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
import type { ComponentNodeData, ComponentTypeId } from "@/engine/types";
import { COMPONENT_MAP } from "@/data/components";

export interface PlaygroundState {
  nodes: Node<ComponentNodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  challengeId: string | null;

  onNodesChange: OnNodesChange<Node<ComponentNodeData>>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (typeId: ComponentTypeId, position: { x: number; y: number }) => void;
  updateNodeConfig: (nodeId: string, key: string, value: number | string | boolean) => void;
  toggleNodeExpanded: (nodeId: string) => void;
  setSelectedNode: (nodeId: string | null) => void;
  deleteSelected: () => void;
  setChallengeId: (id: string) => void;
  getGraphJSON: () => { nodes: Node<ComponentNodeData>[]; edges: Edge[] };
  loadGraphJSON: (data: { nodes: Node<ComponentNodeData>[]; edges: Edge[] }) => void;
  reset: () => void;
}

let nodeCounter = 0;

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
    if (!def) return;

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
    const { selectedNodeId, nodes, edges } = get();
    if (!selectedNodeId) return;
    set({
      nodes: nodes.filter((n) => n.id !== selectedNodeId),
      edges: edges.filter(
        (e) => e.source !== selectedNodeId && e.target !== selectedNodeId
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

  reset: () => {
    nodeCounter = 0;
    set({ nodes: [], edges: [], selectedNodeId: null });
  },
}));
