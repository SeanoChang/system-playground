"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  SelectionMode,
  MarkerType,
  useReactFlow,
  type NodeTypes,
  type EdgeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { usePlaygroundStore } from "@/store/playground-store";
import { ComponentNode } from "./ComponentNode";
import { AnimatedEdge } from "./AnimatedEdge";
import { ShortcutModal } from "./ShortcutModal";
import type { ComponentTypeId } from "@/engine/types";

const nodeTypes: NodeTypes = {
  "component-node": ComponentNode,
};

const edgeTypes: EdgeTypes = {
  "animated-edge": AnimatedEdge,
};

// Keyboard shortcut mapping: keys 1-0 → component types
const SHORTCUT_MAP: Record<string, ComponentTypeId> = {
  "1": "load-balancer",
  "2": "api-gateway",
  "3": "cdn",
  "4": "api-server",
  "5": "worker",
  "6": "postgresql",
  "7": "mongodb",
  "8": "redis-cache",
  "9": "message-queue",
  "0": "blob-storage",
};

// Reverse lookup for palette display
export const SHORTCUT_LABELS = new Map(
  Object.entries(SHORTCUT_MAP).map(([key, typeId]) => [typeId, key])
);

/**
 * Find the closest edge to a drop point.
 * Uses a simplified distance check: for each edge, compute distance
 * from the drop point to the midpoint of the edge's source/target nodes.
 */
function findClosestEdge(
  dropX: number,
  dropY: number,
  edges: { id: string; source: string; target: string }[],
  nodes: { id: string; position: { x: number; y: number } }[],
  threshold = 60
): string | null {
  const nodeMap = new Map(nodes.map((n) => [n.id, n.position]));
  let closestId: string | null = null;
  let closestDist = threshold;

  for (const edge of edges) {
    const srcPos = nodeMap.get(edge.source);
    const tgtPos = nodeMap.get(edge.target);
    if (!srcPos || !tgtPos) continue;

    // Point-to-segment distance
    const dx = tgtPos.x - srcPos.x;
    const dy = tgtPos.y - srcPos.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) continue;

    // Project drop point onto line segment
    const t = Math.max(0, Math.min(1, ((dropX - srcPos.x) * dx + (dropY - srcPos.y) * dy) / lenSq));
    const projX = srcPos.x + t * dx;
    const projY = srcPos.y + t * dy;

    const dist = Math.sqrt((dropX - projX) ** 2 + (dropY - projY) ** 2);

    if (dist < closestDist) {
      closestDist = dist;
      closestId = edge.id;
    }
  }

  return closestId;
}

const defaultEdgeOptions = {
  type: "animated-edge",
  markerEnd: { type: MarkerType.ArrowClosed, color: "var(--border-default)" },
} as const;

export function PlaygroundCanvas() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    insertNodeOnEdge,
    chainConnectNodes,
    deleteSelected,
    setSelectedNode,
    undo,
    redo,
  } = usePlaygroundStore();
  const { screenToFlowPosition, getViewport } = useReactFlow();
  const [showShortcuts, setShowShortcuts] = useState(false);

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const typeId = event.dataTransfer.getData("application/reactflow") as ComponentTypeId;
      if (!typeId) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      // Check if dropping near an existing edge
      const closestEdgeId = findClosestEdge(position.x, position.y, edges, nodes);
      if (closestEdgeId) {
        insertNodeOnEdge(typeId, closestEdgeId, position);
      } else {
        addNode(typeId, position);
      }
    },
    [addNode, insertNodeOnEdge, edges, nodes, screenToFlowPosition]
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      // Ignore if typing in an input
      const tag = (event.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

      const isMod = event.metaKey || event.ctrlKey;

      // Undo: Cmd/Ctrl+Z
      if (isMod && !event.shiftKey && event.key === "z") {
        event.preventDefault();
        undo();
        return;
      }

      // Redo: Cmd/Ctrl+Shift+Z or Cmd/Ctrl+Y
      if ((isMod && event.shiftKey && event.key === "z") || (isMod && event.key === "y")) {
        event.preventDefault();
        redo();
        return;
      }

      // Shortcut help modal: ?
      if (event.key === "?") {
        setShowShortcuts((prev) => !prev);
        return;
      }

      // Delete selected node
      if (event.key === "Delete" || event.key === "Backspace") {
        deleteSelected();
        return;
      }

      // Chain connect: press C to connect selected nodes
      if (event.key === "c" || event.key === "C") {
        const selectedNodes = nodes.filter((n) => n.selected);
        if (selectedNodes.length >= 2) {
          chainConnectNodes(selectedNodes.map((n) => n.id));
          return;
        }
      }

      // Number shortcuts: 1-0 to add components at viewport center
      const typeId = SHORTCUT_MAP[event.key];
      if (typeId) {
        const viewport = getViewport();
        // Place at center of the current view
        const centerX = (-viewport.x + window.innerWidth / 2) / viewport.zoom;
        const centerY = (-viewport.y + window.innerHeight / 2) / viewport.zoom;
        // Offset slightly randomly so multiple presses don't stack exactly
        const offset = nodes.length * 20;
        addNode(typeId, { x: centerX + offset, y: centerY });
      }
    },
    [deleteSelected, addNode, chainConnectNodes, undo, redo, nodes, getViewport]
  );

  const handlePaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  const proOptions = useMemo(() => ({ hideAttribution: true }), []);

  return (
    <div
      className="flex-1 h-full outline-none relative"
      tabIndex={0}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onKeyDown={handleKeyDown}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        snapToGrid
        snapGrid={[20, 20]}
        fitView
        onPaneClick={handlePaneClick}
        proOptions={proOptions}
        selectionOnDrag
        panOnDrag={[1]}
        selectionMode={SelectionMode.Partial}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--border-subtle)" />
        <Controls />
        <MiniMap
          nodeColor="var(--bg-tertiary)"
          maskColor="rgba(30,30,30,0.6)"
        />
      </ReactFlow>

      {/* Empty canvas overlay */}
      {nodes.length === 0 && (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
        >
          <div
            className="text-center px-6 py-5 rounded-lg"
            style={{
              backgroundColor: "color-mix(in srgb, var(--bg-secondary) 85%, transparent)",
              border: "1px dashed var(--border-default)",
            }}
          >
            <p className="text-[14px] font-medium" style={{ color: "var(--text-secondary)" }}>
              Drag a component from the sidebar to start
            </p>
            <p className="text-[13px] mt-1" style={{ color: "var(--text-tertiary)" }}>
              or press <kbd className="px-1 py-0.5 rounded text-[11px] font-mono bg-[var(--bg-tertiary)] border border-[var(--border-default)]">1</kbd>-<kbd className="px-1 py-0.5 rounded text-[11px] font-mono bg-[var(--bg-tertiary)] border border-[var(--border-default)]">0</kbd> to quick-add
            </p>
            <p className="text-[11px] mt-2" style={{ color: "var(--text-tertiary)" }}>
              <kbd className="px-1 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-tertiary)] border border-[var(--border-default)]">?</kbd> for keyboard shortcuts
            </p>
          </div>
        </div>
      )}

      <ShortcutModal open={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </div>
  );
}
