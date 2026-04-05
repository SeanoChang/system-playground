"use client";

import { motion } from "framer-motion";
import { useSimulationStore } from "@/store/simulation-store";

const SCENARIO_SUGGESTIONS: Record<string, string> = {
  traffic_spike: "Add more server replicas or increase throughput per instance to handle the spike",
  node_failure: "Add redundancy — read replicas for databases, sentinel for Redis, or multiple instances",
  cache_stampede: "Enable cache sentinel/HA and consider TTL jitter to prevent simultaneous expiration",
  network_partition: "Add redundant paths between components so traffic can reroute during partitions",
};

interface ScorePanelProps {
  onShowBrief?: () => void;
}

export function ScorePanel({ onShowBrief }: ScorePanelProps) {
  const result = useSimulationStore((s) => s.result);

  if (result === null) return null;

  const percentage =
    result.maxScore > 0
      ? Math.round((result.totalScore / result.maxScore) * 100)
      : 0;

  const scoreColor =
    percentage >= 80
      ? "var(--accent-green)"
      : percentage >= 50
      ? "var(--accent-orange)"
      : "var(--accent-red)";

  const hasIssues = result.structuralIssues.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="w-[260px] flex-shrink-0 overflow-y-auto flex flex-col"
      style={{
        background: "var(--bg-secondary)",
        borderLeft: "1px solid var(--border-default)",
      }}
    >
      {/* ── Back to Brief ─────────────────────────────── */}
      {onShowBrief && (
        <div className="px-4 py-2 border-b border-[var(--border-subtle)]">
          <button
            onClick={onShowBrief}
            className="text-[12px] font-medium transition-opacity hover:opacity-80"
            style={{ color: "var(--accent-blue)" }}
          >
            &larr; Challenge Brief
          </button>
        </div>
      )}

      {/* ── Score Header ─────────────────────────────── */}
      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
        <div
          className="text-[10px] uppercase tracking-wider mb-2"
          style={{ color: "var(--text-tertiary)" }}
        >
          Score
        </div>
        <div className="flex items-baseline gap-1.5">
          <span
            className="text-[28px] font-bold leading-none tabular-nums"
            style={{ color: scoreColor }}
          >
            {result.totalScore}
          </span>
          <span
            className="text-[14px] font-medium"
            style={{ color: "var(--text-tertiary)" }}
          >
            / {result.maxScore}
          </span>
          <span
            className="ml-auto text-[12px] font-semibold tabular-nums"
            style={{ color: scoreColor }}
          >
            {percentage}%
          </span>
        </div>
      </div>

      {/* ── Structural Issues ─────────────────────────── */}
      {hasIssues && (
        <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
          <div
            className="text-[10px] uppercase tracking-wider mb-2"
            style={{ color: "var(--text-tertiary)" }}
          >
            Issues
          </div>
          <ul className="flex flex-col gap-1.5">
            {result.structuralIssues.map((issue, i) => {
              const isError = issue.severity === "error";
              const iconColor = isError
                ? "var(--accent-red)"
                : "var(--accent-orange)";
              const icon = isError ? "✕" : "!";
              return (
                <li key={i} className="flex items-start gap-1.5">
                  <span
                    className="flex-shrink-0 text-[11px] font-bold leading-[1.4]"
                    style={{ color: iconColor }}
                  >
                    {icon}
                  </span>
                  <span
                    className="text-[11px] leading-[1.4]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {issue.message}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ── Scenario Results ──────────────────────────── */}
      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
        <div
          className="text-[10px] uppercase tracking-wider mb-2"
          style={{ color: "var(--text-tertiary)" }}
        >
          Scenarios
        </div>
        <ul className="flex flex-col gap-2">
          {result.scenarioResults.map((sr, i) => {
            const passColor = sr.passed
              ? "var(--accent-green)"
              : "var(--accent-red)";
            const passIcon = sr.passed ? "✓" : "✕";
            return (
              <li key={i} className="flex items-start gap-1.5">
                <span
                  className="flex-shrink-0 text-[11px] font-bold leading-[1.5]"
                  style={{ color: passColor }}
                >
                  {passIcon}
                </span>
                <div className="flex flex-col min-w-0">
                  <span
                    className="text-[11px] font-semibold leading-[1.4] truncate"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {sr.scenario.description}
                  </span>
                  <span
                    className="text-[10px] leading-[1.4] pl-1"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {sr.description}
                  </span>
                  {!sr.passed && SCENARIO_SUGGESTIONS[sr.scenario.type] && (
                    <span
                      className="text-[10px] leading-[1.4] pl-2 mt-0.5 italic"
                      style={{ color: "var(--accent-blue)" }}
                    >
                      Tip: {SCENARIO_SUGGESTIONS[sr.scenario.type]}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── Rubric Breakdown ──────────────────────────── */}
      <div className="px-4 py-3">
        <div
          className="text-[10px] uppercase tracking-wider mb-2"
          style={{ color: "var(--text-tertiary)" }}
        >
          Rubric
        </div>
        <ul className="flex flex-col gap-1.5">
          {result.rubricResults.map((rr, i) => {
            const passColor = rr.passed
              ? "var(--accent-green)"
              : "var(--accent-red)";
            const passIcon = rr.passed ? "✓" : "✕";
            return (
              <li key={i} className="flex items-start gap-1.5">
                <span
                  className="flex-shrink-0 text-[11px] font-bold leading-[1.4]"
                  style={{ color: passColor }}
                >
                  {passIcon}
                </span>
                <span
                  className="flex-1 text-[11px] leading-[1.4]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {rr.item.description}
                </span>
                <span
                  className="flex-shrink-0 text-[11px] font-mono ml-2 leading-[1.4]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {rr.earnedPoints}/{rr.item.points}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </motion.div>
  );
}

export default ScorePanel;
