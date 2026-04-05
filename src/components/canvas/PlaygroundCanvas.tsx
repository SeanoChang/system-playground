"use client";

import { useCallback, useMemo } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useReactFlow,
  type NodeTypes,
  type EdgeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { usePlaygroundStore } from "@/store/playground-store";
import { ComponentNode } from "./ComponentNode";
import { AnimatedEdge } from "./AnimatedEdge";
import type { ComponentTypeId } from "@/engine/types";

const nodeTypes: NodeTypes = {
  "component-node": ComponentNode,
};

const edgeTypes: EdgeTypes = {
  "animated-edge": AnimatedEdge,
};

export function PlaygroundCanvas() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    deleteSelected,
    setSelectedNode,
  } = usePlaygroundStore();
  const { screenToFlowPosition } = useReactFlow();

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const typeId = event.dataTransfer.getData("application/reactflow") as ComponentTypeId;
      if (!typeId) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addNode(typeId, position);
    },
    [addNode, screenToFlowPosition]
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Delete" || event.key === "Backspace") {
        deleteSelected();
      }
    },
    [deleteSelected]
  );

  const handlePaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  const proOptions = useMemo(() => ({ hideAttribution: true }), []);

  return (
    <div
      className="flex-1 h-full outline-none"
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
        snapToGrid
        snapGrid={[20, 20]}
        fitView
        onPaneClick={handlePaneClick}
        proOptions={proOptions}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--border-subtle)" />
        <Controls />
        <MiniMap
          nodeColor="var(--bg-tertiary)"
          maskColor="rgba(30,30,30,0.6)"
        />
      </ReactFlow>
    </div>
  );
}
