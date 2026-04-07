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
  MarkerType,
} from "@xyflow/react";
import type { ComponentNodeData, ComponentTypeId, ChallengeSolution } from "@/engine/types";
import { COMPONENT_MAP } from "@/data/components";

const EDGE_MARKER_END = {
  type: MarkerType.ArrowClosed,
  color: "var(--border-default)",
} as const;

const MAX_HISTORY = 50;

export interface PlaygroundState {
  nodes: Node<ComponentNodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  challengeId: string | null;

  // Undo/redo
  _history: Array<{ nodes: Node<ComponentNodeData>[]; edges: Edge[] }>;
  _historyIndex: number;
  canUndo: boolean;
  canRedo: boolean;
  _pushHistory: () => void;
  undo: () => void;
  redo: () => void;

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

  // Undo/redo state
  _history: [],
  _historyIndex: -1,
  canUndo: false,
  canRedo: false,

  _pushHistory: () => {
    const { nodes, edges, _history, _historyIndex } = get();
    // Truncate any redo entries beyond current index
    const truncated = _history.slice(0, _historyIndex + 1);
    // Deep-clone nodes and edges for the snapshot
    const snapshot = {
      nodes: JSON.parse(JSON.stringify(nodes)) as Node<ComponentNodeData>[],
      edges: JSON.parse(JSON.stringify(edges)) as Edge[],
    };
    const newHistory = [...truncated, snapshot].slice(-MAX_HISTORY);
    const newIndex = newHistory.length - 1;
    set({
      _history: newHistory,
      _historyIndex: newIndex,
      canUndo: newIndex > 0,
      canRedo: false,
    });
  },

  undo: () => {
    const { _history, _historyIndex } = get();
    if (_historyIndex <= 0) return;
    const newIndex = _historyIndex - 1;
    const snapshot = _history[newIndex];
    set({
      nodes: JSON.parse(JSON.stringify(snapshot.nodes)) as Node<ComponentNodeData>[],
      edges: JSON.parse(JSON.stringify(snapshot.edges)) as Edge[],
      _historyIndex: newIndex,
      canUndo: newIndex > 0,
      canRedo: true,
      selectedNodeId: null,
    });
  },

  redo: () => {
    const { _history, _historyIndex } = get();
    if (_historyIndex >= _history.length - 1) return;
    const newIndex = _historyIndex + 1;
    const snapshot = _history[newIndex];
    set({
      nodes: JSON.parse(JSON.stringify(snapshot.nodes)) as Node<ComponentNodeData>[],
      edges: JSON.parse(JSON.stringify(snapshot.edges)) as Edge[],
      _historyIndex: newIndex,
      canUndo: true,
      canRedo: newIndex < _history.length - 1,
      selectedNodeId: null,
    });
  },

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection) => {
    get()._pushHistory();
    set({ edges: addEdge({ ...connection, type: "animated-edge", markerEnd: EDGE_MARKER_END }, get().edges) });
  },

  addNode: (typeId, position) => {
    const def = COMPONENT_MAP.get(typeId);
    if (!def) return "";

    get()._pushHistory();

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

    // addNode already pushes history, so the snapshot is captured there
    const newNodeId = get().addNode(typeId, position);
    if (!newNodeId) return;

    // Remove old edge, add two new edges: source -> new -> target
    set({
      edges: [
        ...get().edges.filter((e) => e.id !== edgeId),
        { id: `e-${++edgeCounter}`, source: edge.source, target: newNodeId, type: "animated-edge", markerEnd: EDGE_MARKER_END },
        { id: `e-${++edgeCounter}`, source: newNodeId, target: edge.target, type: "animated-edge", markerEnd: EDGE_MARKER_END },
      ],
    });
  },

  chainConnectNodes: (nodeIds) => {
    const { nodes, edges } = get();
    if (nodeIds.length < 2) return;

    get()._pushHistory();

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
          markerEnd: EDGE_MARKER_END,
        });
      }
    }

    if (newEdges.length > 0) {
      set({ edges: [...edges, ...newEdges] });
    }
  },

  updateNodeConfig: (nodeId, key, value) => {
    // Only push history if the value actually changed (avoids flooding on rapid stepper clicks)
    const currentNode = get().nodes.find((n) => n.id === nodeId);
    if (currentNode && currentNode.data.config[key] !== value) {
      get()._pushHistory();
    }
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

    get()._pushHistory();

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
    get()._pushHistory();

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
        markerEnd: EDGE_MARKER_END,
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
