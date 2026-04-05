"use client";

import { memo, useMemo } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { AnimatePresence } from "framer-motion";
import type { ComponentNodeData, NodeHealth, ConfigField, NumberField, SelectField } from "@/engine/types";
import { COMPONENT_MAP } from "@/data/components";
import { usePlaygroundStore } from "@/store/playground-store";
import { useSimulationStore } from "@/store/simulation-store";

// ─── Node Labels (2-letter abbreviations) ────────────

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

// ─── Health Colors (only during compile) ─────────────

const HEALTH_COLORS: Record<NodeHealth, string> = {
  healthy: "var(--status-healthy)",
  warning: "var(--status-warning)",
  failing: "var(--status-error)",
};

const HEALTH_DIM_COLORS: Record<NodeHealth, string> = {
  healthy: "var(--status-healthy-dim)",
  warning: "var(--status-warning-dim)",
  failing: "var(--status-error-dim)",
};

// ─── NumberStepper ────────────────────────────────────

interface NumberStepperProps {
  field: NumberField;
  value: number;
  onChange: (value: number) => void;
}

function NumberStepper({ field, value, onChange }: NumberStepperProps) {
  const decrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = Math.max(field.min, value - field.step);
    onChange(next);
  };

  const increment = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = Math.min(field.max, value + field.step);
    onChange(next);
  };

  return (
    <div
      className="flex items-center gap-1"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={decrement}
        disabled={value <= field.min}
        className="w-5 h-5 flex items-center justify-center rounded-[2px] text-[11px] bg-[var(--bg-overlay)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-strong)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        -
      </button>
      <span className="min-w-[36px] text-center text-[11px] text-[var(--text-primary)] tabular-nums font-mono">
        {value}
        {field.unit ? <span className="text-[var(--text-tertiary)] ml-0.5">{field.unit}</span> : null}
      </span>
      <button
        onClick={increment}
        disabled={value >= field.max}
        className="w-5 h-5 flex items-center justify-center rounded-[2px] text-[11px] bg-[var(--bg-overlay)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-strong)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        +
      </button>
    </div>
  );
}

// ─── Toggle ───────────────────────────────────────────

interface ToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
}

function Toggle({ value, onChange }: ToggleProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(!value);
  };

  return (
    <button
      onClick={handleClick}
      className="relative w-7 h-3.5 rounded-full transition-colors flex-shrink-0"
      style={{
        backgroundColor: value ? "var(--accent)" : "var(--bg-overlay)",
        border: `1px solid ${value ? "var(--accent)" : "var(--border-strong)"}`,
      }}
    >
      <span
        className="absolute top-[1px] w-2.5 h-2.5 rounded-full bg-white transition-transform"
        style={{
          transform: value ? "translateX(13px)" : "translateX(1px)",
        }}
      />
    </button>
  );
}

// ─── Select ───────────────────────────────────────────

interface SelectProps {
  field: SelectField;
  value: string;
  onChange: (value: string) => void;
}

function Select({ field, value, onChange }: SelectProps) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    onChange(e.target.value);
  };

  return (
    <select
      value={value}
      onChange={handleChange}
      onClick={(e) => e.stopPropagation()}
      className="bg-[var(--bg-overlay)] border border-[var(--border-default)] rounded-[2px] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)] cursor-pointer hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] transition-colors"
    >
      {field.options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

// ─── Config Field Renderer ────────────────────────────

interface ConfigFieldRowProps {
  field: ConfigField;
  value: number | string | boolean;
  onChange: (value: number | string | boolean) => void;
}

function ConfigFieldRow({ field, value, onChange }: ConfigFieldRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 py-0.5">
      <span className="text-[10px] text-[var(--text-tertiary)] flex-1 min-w-0 truncate">
        {field.label}
      </span>
      <div className="flex-shrink-0">
        {field.type === "number" && (
          <NumberStepper
            field={field as NumberField}
            value={value as number}
            onChange={(v) => onChange(v)}
          />
        )}
        {field.type === "toggle" && (
          <Toggle
            value={value as boolean}
            onChange={(v) => onChange(v)}
          />
        )}
        {field.type === "select" && (
          <Select
            field={field as SelectField}
            value={value as string}
            onChange={(v) => onChange(v)}
          />
        )}
      </div>
    </div>
  );
}

// ─── Main Component Node ──────────────────────────────

function ComponentNodeInner({ id, data }: NodeProps<Node<ComponentNodeData>>) {
  const { toggleNodeExpanded, updateNodeConfig, selectedNodeId, setSelectedNode } =
    usePlaygroundStore();
  const { nodeStates, phase } = useSimulationStore();

  const def = useMemo(() => COMPONENT_MAP.get(data.typeId), [data.typeId]);

  const isSelected = selectedNodeId === id;
  const isExpanded = data.expanded;
  const isSimulating = phase !== "idle";
  const simState = nodeStates[id];

  const abbr = NODE_LABELS[data.typeId] ?? "??";

  // Build summary from template
  const summary = useMemo(() => {
    if (!def) return "";
    return def.summaryTemplate.replace(/\{(\w+)\}/g, (_, key) => {
      const val = data.config[key];
      return val !== undefined ? String(val) : key;
    });
  }, [def, data.config]);

  // Badge: replica count for api-server/worker, else def.badge
  const badge = useMemo(() => {
    if (!def) return "";
    if (data.typeId === "api-server" || data.typeId === "worker") {
      const replicas = data.config["replicas"];
      return `x${replicas ?? 1}`;
    }
    return def.badge;
  }, [def, data.typeId, data.config]);

  // Group config fields by section
  const fieldsBySection = useMemo(() => {
    if (!def) return new Map<string, ConfigField[]>();
    const map = new Map<string, ConfigField[]>();
    for (const field of def.configFields) {
      const existing = map.get(field.section) ?? [];
      map.set(field.section, [...existing, field]);
    }
    return map;
  }, [def]);

  const handleHeaderClick = () => {
    toggleNodeExpanded(id);
    setSelectedNode(id);
  };

  if (!def) return null;

  // Border color: neutral by default, accent on select, status during compile
  const borderColor = isSimulating && simState
    ? HEALTH_COLORS[simState.health]
    : isSelected
    ? "var(--accent)"
    : "var(--border-default)";

  // Icon square background: neutral at rest, status color during compile
  const iconBg = isSimulating && simState
    ? HEALTH_DIM_COLORS[simState.health]
    : "var(--bg-overlay)";

  const iconTextColor = isSimulating && simState
    ? HEALTH_COLORS[simState.health]
    : "var(--text-secondary)";

  return (
    <div
      className="bg-[var(--bg-surface)] rounded-[4px] min-w-[220px] max-w-[240px] text-[12px] select-none overflow-hidden"
      style={{
        border: `1px solid ${borderColor}`,
        transition: "border-color 0.15s",
      }}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !rounded-full !border !border-[var(--border-strong)] !bg-[var(--bg-raised)] hover:!border-[var(--accent)] hover:!bg-[var(--accent)] transition-all duration-100"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !rounded-full !border !border-[var(--border-strong)] !bg-[var(--bg-raised)] hover:!border-[var(--accent)] hover:!bg-[var(--accent)] transition-all duration-100"
      />

      {/* Header */}
      <div
        className="flex items-center gap-2 px-2.5 py-2 cursor-pointer hover:bg-[var(--bg-raised)] transition-colors"
        style={{
          borderBottom: isExpanded ? `1px solid var(--border-subtle)` : "none",
        }}
        onClick={handleHeaderClick}
      >
        {/* Icon: 2-letter abbreviation in a small square */}
        <div
          className="w-5 h-5 rounded-[2px] flex items-center justify-center flex-shrink-0 text-[9px] font-mono font-semibold"
          style={{
            backgroundColor: iconBg,
            color: iconTextColor,
            transition: "background-color 0.15s, color 0.15s",
          }}
        >
          {abbr}
        </div>

        {/* Name + badge */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-[var(--text-primary)] truncate text-[12px]">
              {data.label}
            </span>
            <span className="text-[9px] font-mono px-1 py-0 rounded-[2px] leading-4 flex-shrink-0 bg-[var(--bg-overlay)] text-[var(--text-tertiary)]">
              {badge}
            </span>
          </div>

          {/* Summary or health status */}
          {isSimulating && simState ? (
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: HEALTH_COLORS[simState.health] }}
              />
              <span
                className="text-[10px] truncate"
                style={{ color: HEALTH_COLORS[simState.health] }}
              >
                {simState.statusMessage}
              </span>
            </div>
          ) : (
            <div className="text-[10px] text-[var(--text-tertiary)] truncate mt-0.5">
              {summary}
            </div>
          )}
        </div>

        {/* Expand indicator */}
        <span
          className="text-[var(--text-disabled)] flex-shrink-0 text-[10px] font-mono"
        >
          {isExpanded ? "-" : "+"}
        </span>
      </div>

      {/* SPOF / simulation badges */}
      {isSimulating && simState && simState.isSPOF && (
        <div
          className="px-2.5 py-1"
          style={{
            backgroundColor: "var(--status-error-dim)",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <span className="text-[10px] font-medium text-[var(--status-error)]">
            SPOF -- Single Point of Failure
          </span>
        </div>
      )}

      {isSimulating && simState && simState.badges.length > 0 && (
        <div className="flex flex-wrap gap-1 px-2.5 py-1 border-b border-[var(--border-subtle)]">
          {simState.badges.map((b) => (
            <span
              key={b}
              className="text-[9px] px-1 py-0 rounded-[2px] bg-[var(--bg-overlay)] text-[var(--text-tertiary)] border border-[var(--border-default)]"
            >
              {b}
            </span>
          ))}
        </div>
      )}

      {/* Expanded config panel */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <div className="overflow-hidden">
            <div className="px-2.5 pb-2 pt-1">
              {Array.from(fieldsBySection.entries()).map(([section, fields]) => (
                <div key={section} className="mt-1.5 first:mt-0.5">
                  {/* Section header */}
                  <div
                    className="text-[9px] font-semibold uppercase tracking-wider mb-0.5 pb-0.5 text-[var(--text-disabled)] border-b border-[var(--border-subtle)]"
                  >
                    {section}
                  </div>

                  {/* Fields */}
                  {fields.map((field) => (
                    <ConfigFieldRow
                      key={field.key}
                      field={field}
                      value={data.config[field.key] ?? field.default}
                      onChange={(value) => updateNodeConfig(id, field.key, value)}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const ComponentNode = memo(ComponentNodeInner);
export default ComponentNode;
