"use client";

import { memo, useMemo } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { motion, AnimatePresence } from "framer-motion";
import type { ComponentNodeData, NodeHealth, ConfigField, NumberField, SelectField } from "@/engine/types";
import { COMPONENT_MAP } from "@/data/components";
import { usePlaygroundStore } from "@/store/playground-store";
import { useSimulationStore } from "@/store/simulation-store";

// ─── Color Maps ───────────────────────────────────────

const CATEGORY_COLORS: Record<string, { accent: string; dim: string }> = {
  network: {
    accent: "var(--accent-blue)",
    dim: "var(--accent-blue-dim)",
  },
  compute: {
    accent: "var(--accent-green)",
    dim: "var(--accent-green-dim)",
  },
  storage: {
    accent: "var(--accent-orange)",
    dim: "var(--accent-orange-dim)",
  },
  messaging: {
    accent: "var(--accent-purple)",
    dim: "var(--accent-purple-dim)",
  },
};

const HEALTH_COLORS: Record<NodeHealth, string> = {
  healthy: "var(--accent-green)",
  warning: "var(--accent-orange)",
  failing: "var(--accent-red)",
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
        className="w-5 h-5 flex items-center justify-center rounded text-[11px] bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-default)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        −
      </button>
      <span className="min-w-[40px] text-center text-[12px] text-[var(--text-primary)] tabular-nums">
        {value}
        {field.unit ? <span className="text-[var(--text-tertiary)] ml-0.5">{field.unit}</span> : null}
      </span>
      <button
        onClick={increment}
        disabled={value >= field.max}
        className="w-5 h-5 flex items-center justify-center rounded text-[11px] bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-default)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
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
      className="relative w-8 h-4 rounded-full transition-colors flex-shrink-0"
      style={{
        backgroundColor: value ? "var(--accent-green)" : "var(--bg-tertiary)",
        border: `1px solid ${value ? "var(--accent-green)" : "var(--border-default)"}`,
      }}
    >
      <span
        className="absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform"
        style={{
          transform: value ? "translateX(16px)" : "translateX(1px)",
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
      className="bg-[var(--bg-tertiary)] border border-[var(--border-default)] rounded px-1.5 py-0.5 text-[11px] text-[var(--text-primary)] cursor-pointer hover:border-[var(--border-hover)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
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
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-[11px] text-[var(--text-secondary)] flex-1 min-w-0 truncate">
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

  const colors = def ? CATEGORY_COLORS[def.category] ?? CATEGORY_COLORS.network : CATEGORY_COLORS.network;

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
      return `×${replicas ?? 1}`;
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

  // Border color based on state
  const borderColor = isSimulating && simState
    ? HEALTH_COLORS[simState.health]
    : isSelected
    ? colors.accent
    : "var(--border-default)";

  const borderGlow = isSimulating && simState
    ? `0 0 0 2px ${HEALTH_COLORS[simState.health]}40`
    : isSelected
    ? `0 0 0 2px ${colors.accent}30`
    : "none";

  return (
    <div
      className="bg-[var(--bg-secondary)] rounded-lg min-w-[240px] max-w-[280px] text-[13px] select-none overflow-hidden"
      style={{
        border: `1px solid ${borderColor}`,
        boxShadow: borderGlow,
        transition: "border-color 0.2s, box-shadow 0.2s",
      }}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !rounded-full !border-2 !border-[var(--border-default)] !bg-[var(--bg-tertiary)] hover:!w-3.5 hover:!h-3.5 hover:!border-[var(--accent-blue)] hover:!bg-[var(--accent-blue)] hover:!shadow-[0_0_6px_var(--accent-blue)] transition-all duration-150"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !rounded-full !border-2 !border-[var(--border-default)] !bg-[var(--bg-tertiary)] hover:!w-3.5 hover:!h-3.5 hover:!border-[var(--accent-blue)] hover:!bg-[var(--accent-blue)] hover:!shadow-[0_0_6px_var(--accent-blue)] transition-all duration-150"
      />

      {/* Header */}
      <div
        className="flex items-center gap-2 px-3 py-2.5 cursor-pointer hover:bg-[var(--bg-tertiary)] transition-colors rounded-t-lg"
        style={{
          borderBottom: isExpanded ? `1px solid var(--border-subtle)` : "none",
        }}
        onClick={handleHeaderClick}
      >
        {/* Icon */}
        <span className="text-[18px] leading-none flex-shrink-0">{def.icon}</span>

        {/* Name + badge */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-[var(--text-primary)] truncate text-[13px]">
              {data.label}
            </span>
            <span
              className="text-[10px] font-mono px-1 py-0 rounded leading-5 flex-shrink-0"
              style={{
                color: colors.accent,
                backgroundColor: colors.dim,
              }}
            >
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
                className="text-[11px] truncate"
                style={{ color: HEALTH_COLORS[simState.health] }}
              >
                {simState.statusMessage}
              </span>
            </div>
          ) : (
            <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
              {summary}
            </div>
          )}
        </div>

        {/* Expand chevron */}
        <motion.span
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.15 }}
          className="text-[var(--text-tertiary)] flex-shrink-0 text-[10px]"
        >
          ▾
        </motion.span>
      </div>

      {/* SPOF / simulation badges */}
      {isSimulating && simState && simState.isSPOF && (
        <div className="px-3 py-1 bg-[var(--accent-red-dim)] border-b border-[var(--accent-red)] border-opacity-30">
          <span className="text-[10px] font-medium text-[var(--accent-red)]">
            ⚠ SPOF — Single Point of Failure
          </span>
        </div>
      )}

      {isSimulating && simState && simState.badges.length > 0 && (
        <div className="flex flex-wrap gap-1 px-3 py-1.5 border-b border-[var(--border-subtle)]">
          {simState.badges.map((b) => (
            <span
              key={b}
              className="text-[10px] px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: "var(--bg-tertiary)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-default)",
              }}
            >
              {b}
            </span>
          ))}
        </div>
      )}

      {/* Expanded config panel */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="config-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-2 pt-1">
              {Array.from(fieldsBySection.entries()).map(([section, fields]) => (
                <div key={section} className="mt-2 first:mt-1">
                  {/* Section header */}
                  <div
                    className="text-[10px] font-semibold uppercase tracking-wider mb-1 pb-0.5"
                    style={{
                      color: colors.accent,
                      borderBottom: `1px solid ${colors.dim}`,
                    }}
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const ComponentNode = memo(ComponentNodeInner);
export default ComponentNode;
