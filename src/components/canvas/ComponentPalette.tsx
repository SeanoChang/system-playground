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

const CATEGORY_COLORS: Record<ComponentCategory, { accent: string; dim: string }> = {
  network: { accent: "var(--accent-blue)", dim: "var(--accent-blue-dim)" },
  compute: { accent: "var(--accent-green)", dim: "var(--accent-green-dim)" },
  storage: { accent: "var(--accent-orange)", dim: "var(--accent-orange-dim)" },
  messaging: { accent: "var(--accent-purple)", dim: "var(--accent-purple-dim)" },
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
      className="w-[200px] flex-shrink-0 overflow-y-auto"
      style={{
        background: "var(--bg-secondary)",
        borderRight: "1px solid var(--border-default)",
      }}
    >
      <div
        className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider"
        style={{ color: "var(--text-tertiary)", borderBottom: "1px solid var(--border-subtle)" }}
      >
        Components
      </div>

      {/* Shortcut hints */}
      <div
        className="px-3 py-2 text-[10px] leading-relaxed"
        style={{
          color: "var(--text-tertiary)",
          borderBottom: "1px solid var(--border-subtle)",
          background: "var(--bg-tertiary)",
        }}
      >
        <span style={{ color: "var(--text-secondary)" }}>Shortcuts:</span>{" "}
        <kbd>1</kbd>-<kbd>0</kbd> add ·{" "}
        <kbd>C</kbd> chain connect ·{" "}
        Drop on edge to insert
      </div>

      {CATEGORY_ORDER.map((cat) => {
        const defs = grouped.get(cat) ?? [];
        if (defs.length === 0) return null;
        const colors = CATEGORY_COLORS[cat];

        return (
          <div key={cat}>
            {/* Category header */}
            <div
              className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: colors.accent, borderBottom: `1px solid var(--border-subtle)` }}
            >
              {CATEGORY_LABELS[cat]}
            </div>

            {/* Items */}
            {defs.map((def) => (
              <div
                key={def.typeId}
                draggable
                onDragStart={(e) => handleDragStart(e, def.typeId)}
                className="flex items-center gap-2 px-3 py-2 cursor-grab active:cursor-grabbing transition-colors"
                style={{
                  borderBottom: "1px solid var(--border-subtle)",
                  userSelect: "none",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.backgroundColor = colors.dim;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.backgroundColor = "";
                }}
              >
                <span className="text-[16px] leading-none flex-shrink-0">{def.icon}</span>
                <div className="flex-1 min-w-0">
                  <div
                    className="text-[12px] font-medium truncate"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {def.label}
                  </div>
                  <div
                    className="text-[10px] font-mono truncate mt-0.5"
                    style={{ color: colors.accent }}
                  >
                    {def.badge}
                  </div>
                </div>
                {SHORTCUT_LABELS.get(def.typeId) && (
                  <span
                    className="text-[10px] font-mono px-1 py-0.5 rounded flex-shrink-0"
                    style={{
                      color: "var(--text-tertiary)",
                      background: "var(--bg-tertiary)",
                    }}
                  >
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
