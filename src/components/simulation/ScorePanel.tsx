"use client";

import { useSimulationStore } from "@/store/simulation-store";

const SCENARIO_SUGGESTIONS: Record<string, string> = {
  traffic_spike: "Add more server replicas or increase throughput per instance to handle the spike",
  node_failure: "Add redundancy -- read replicas for databases, sentinel for Redis, or multiple instances",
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
      ? "var(--status-healthy)"
      : percentage >= 50
      ? "var(--status-warning)"
      : "var(--status-error)";

  const hasIssues = result.structuralIssues.length > 0;

  return (
    <div
      className="w-[248px] flex-shrink-0 overflow-y-auto flex flex-col"
      style={{
        background: "var(--bg-surface)",
        borderLeft: "1px solid var(--border-default)",
      }}
    >
      {/* Back to Brief */}
      {onShowBrief && (
        <div className="px-3 py-1.5 border-b border-[var(--border-subtle)]">
          <button
            onClick={onShowBrief}
            className="text-[11px] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors"
          >
            &larr; Brief
          </button>
        </div>
      )}

      {/* Score Header */}
      <div className="px-3 py-2.5 border-b border-[var(--border-subtle)]">
        <div className="text-[9px] uppercase tracking-wider mb-1.5 text-[var(--text-disabled)] font-semibold">
          Score
        </div>
        <div className="flex items-baseline gap-1.5">
          <span
            className="text-[24px] font-bold leading-none tabular-nums font-mono"
            style={{ color: scoreColor }}
          >
            {result.totalScore}
          </span>
          <span className="text-[12px] font-mono text-[var(--text-disabled)]">
            / {result.maxScore}
          </span>
          <span
            className="ml-auto text-[11px] font-semibold tabular-nums font-mono"
            style={{ color: scoreColor }}
          >
            {percentage}%
          </span>
        </div>
      </div>

      {/* Structural Issues */}
      {hasIssues && (
        <div className="px-3 py-2.5 border-b border-[var(--border-subtle)]">
          <div className="text-[9px] uppercase tracking-wider mb-1.5 text-[var(--text-disabled)] font-semibold">
            Issues
          </div>
          <ul className="flex flex-col gap-1">
            {result.structuralIssues.map((issue, i) => {
              const isError = issue.severity === "error";
              const iconColor = isError
                ? "var(--status-error)"
                : "var(--status-warning)";
              const icon = isError ? "\u2715" : "!";
              return (
                <li key={i} className="flex items-start gap-1.5">
                  <span
                    className="flex-shrink-0 text-[10px] font-bold leading-[1.4]"
                    style={{ color: iconColor }}
                  >
                    {icon}
                  </span>
                  <span className="text-[10px] leading-[1.4] text-[var(--text-secondary)]">
                    {issue.message}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Scenario Results */}
      <div className="px-3 py-2.5 border-b border-[var(--border-subtle)]">
        <div className="text-[9px] uppercase tracking-wider mb-1.5 text-[var(--text-disabled)] font-semibold">
          Scenarios
        </div>
        <ul className="flex flex-col gap-1.5">
          {result.scenarioResults.map((sr, i) => {
            const passColor = sr.passed
              ? "var(--status-healthy)"
              : "var(--status-error)";
            const passIcon = sr.passed ? "\u2713" : "\u2715";
            return (
              <li key={i} className="flex items-start gap-1.5">
                <span
                  className="flex-shrink-0 text-[10px] font-bold leading-[1.5]"
                  style={{ color: passColor }}
                >
                  {passIcon}
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-medium leading-[1.4] truncate text-[var(--text-primary)]">
                    {sr.scenario.description}
                  </span>
                  <span className="text-[10px] leading-[1.4] text-[var(--text-disabled)]">
                    {sr.description}
                  </span>
                  {!sr.passed && SCENARIO_SUGGESTIONS[sr.scenario.type] && (
                    <span className="text-[10px] leading-[1.4] pl-1 mt-0.5 italic text-[var(--text-tertiary)]">
                      Tip: {SCENARIO_SUGGESTIONS[sr.scenario.type]}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Rubric Breakdown */}
      <div className="px-3 py-2.5">
        <div className="text-[9px] uppercase tracking-wider mb-1.5 text-[var(--text-disabled)] font-semibold">
          Rubric
        </div>
        <ul className="flex flex-col gap-1">
          {result.rubricResults.map((rr, i) => {
            const passColor = rr.passed
              ? "var(--status-healthy)"
              : "var(--status-error)";
            const passIcon = rr.passed ? "\u2713" : "\u2715";
            return (
              <li key={i} className="flex items-start gap-1.5">
                <span
                  className="flex-shrink-0 text-[10px] font-bold leading-[1.4]"
                  style={{ color: passColor }}
                >
                  {passIcon}
                </span>
                <span className="flex-1 text-[10px] leading-[1.4] text-[var(--text-secondary)]">
                  {rr.item.description}
                </span>
                <span className="flex-shrink-0 text-[10px] font-mono ml-1 leading-[1.4] text-[var(--text-disabled)] tabular-nums">
                  {rr.earnedPoints}/{rr.item.points}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default ScorePanel;
