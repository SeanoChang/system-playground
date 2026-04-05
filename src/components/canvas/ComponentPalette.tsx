"use client";

import { useMemo } from "react";
import { COMPONENT_DEFINITIONS } from "@/data/components";
import type { ComponentCategory } from "@/engine/types";
import { SHORTCUT_LABELS } from "./PlaygroundCanvas";

const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  network: "Network",
  compute: "Compute",
  storage: "Storage",
  messaging: "Messaging",
};

const NODE_LABELS: Record<string, string> = {
  "load-balancer": "LB",
  "api-gateway": "GW",
  "cdn": "CDN",
  "api-server": "API",
  "worker": "WK",
  "postgresql": "PG",
  "mongodb": "MG",
  "redis-cache": "RD",
  "message-queue": "MQ",
  "blob-storage": "S3",
};

const CATEGORY_ORDER: ComponentCategory[] = ["network", "compute", "storage", "messaging"];

export function ComponentPalette() {
  const grouped = useMemo(() => {
    const map = new Map<ComponentCategory, typeof COMPONENT_DEFINITIONS>();
    for (const cat of CATEGORY_ORDER) {
      map.set(cat, []);
    }
    for (const def of COMPONENT_DEFINITIONS) {
      map.get(def.category)?.push(def);
    }
    return map;
  }, []);

  const handleDragStart = (event: React.DragEvent, typeId: string) => {
    event.dataTransfer.setData("application/reactflow", typeId);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <aside
      className="w-[192px] flex-shrink-0 overflow-y-auto"
      style={{
        background: "var(--bg-surface)",
        borderRight: "1px solid var(--border-default)",
      }}
    >
      <div
        className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider"
        style={{ color: "var(--text-disabled)", borderBottom: "1px solid var(--border-subtle)" }}
      >
        Components
      </div>

      {/* Shortcut hints */}
      <div
        className="px-3 py-1.5 text-[10px] leading-relaxed"
        style={{
          color: "var(--text-disabled)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <span style={{ color: "var(--text-tertiary)" }}>Keys</span>{" "}
        1-0 add, C chain, drop on edge
      </div>

      {CATEGORY_ORDER.map((cat) => {
        const defs = grouped.get(cat) ?? [];
        if (defs.length === 0) return null;

        return (
          <div key={cat}>
            {/* Category header — neutral, no color */}
            <div
              className="px-3 py-1 text-[9px] font-semibold uppercase tracking-wider text-[var(--text-disabled)] border-b border-[var(--border-subtle)]"
            >
              {CATEGORY_LABELS[cat]}
            </div>

            {/* Items */}
            {defs.map((def) => (
              <div
                key={def.typeId}
                draggable
                onDragStart={(e) => handleDragStart(e, def.typeId)}
                className="flex items-center gap-2 px-3 py-1.5 cursor-grab active:cursor-grabbing transition-colors hover:bg-[var(--bg-raised)]"
                style={{
                  borderBottom: "1px solid var(--border-subtle)",
                  userSelect: "none",
                }}
              >
                {/* Icon: 2-letter abbreviation in neutral square */}
                <div className="w-5 h-5 rounded-[2px] flex items-center justify-center flex-shrink-0 bg-[var(--bg-overlay)] text-[var(--text-secondary)] text-[9px] font-mono font-semibold">
                  {NODE_LABELS[def.typeId] ?? "??"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-medium truncate text-[var(--text-primary)]">
                    {def.label}
                  </div>
                </div>
                {SHORTCUT_LABELS.get(def.typeId) && (
                  <span className="text-[10px] font-mono px-1 py-0 rounded-[2px] flex-shrink-0 text-[var(--text-disabled)] bg-[var(--bg-overlay)]">
                    {SHORTCUT_LABELS.get(def.typeId)}
                  </span>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </aside>
  );
}
