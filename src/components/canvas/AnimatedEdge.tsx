"use client";
import { memo } from "react";
import { BaseEdge, getBezierPath, type EdgeProps, type Edge } from "@xyflow/react";
import { useSimulationStore } from "@/store/simulation-store";

function AnimatedEdgeInner({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, markerEnd, style = {} }: EdgeProps<Edge>) {
  const phase = useSimulationStore((s) => s.phase);
  const isSimulating = phase !== "idle";

  const [edgePath] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });

  return (
    <>
      <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={{
        stroke: isSimulating ? "var(--accent-blue)" : "var(--border-default)",
        strokeWidth: isSimulating ? 2 : 1.5,
        ...style,
      }} />
      {isSimulating && (
        <circle r="3" fill="var(--accent-blue)">
          <animateMotion dur="1.5s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}
    </>
  );
}

export const AnimatedEdge = memo(AnimatedEdgeInner);
