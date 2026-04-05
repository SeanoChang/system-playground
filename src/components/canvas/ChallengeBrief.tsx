"use client";

import { useState } from "react";
import type { Challenge } from "@/engine/types";

interface Props {
  challenge: Challenge;
}

function formatNumber(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(0)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(0)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

function parseRatio(ratio: string): string {
  // e.g. "100:1" → "100:1 read/write"
  return `${ratio} read/write`;
}

const DIFFICULTY_COLORS: Record<string, { text: string; bg: string }> = {
  easy: { text: "var(--accent-green)", bg: "var(--accent-green-dim)" },
  medium: { text: "var(--accent-orange)", bg: "var(--accent-orange-dim)" },
  hard: { text: "var(--accent-red)", bg: "var(--accent-red-dim)" },
};

export function ChallengeBrief({ challenge }: Props) {
  const diffColors = DIFFICULTY_COLORS[challenge.difficulty] ?? DIFFICULTY_COLORS.easy;
  const [visibleHints, setVisibleHints] = useState(1);

  return (
    <aside
      className="w-[260px] flex-shrink-0 overflow-y-auto flex flex-col"
      style={{
        background: "var(--bg-secondary)",
        borderLeft: "1px solid var(--border-default)",
      }}
    >
      {/* Title + difficulty */}
      <div
        className="px-4 py-3"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <div className="flex items-start justify-between gap-2 mb-1">
          <h2 className="text-[14px] font-semibold" style={{ color: "var(--text-primary)" }}>
            {challenge.title}
          </h2>
          <span
            className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded flex-shrink-0"
            style={{ color: diffColors.text, backgroundColor: diffColors.bg }}
          >
            {challenge.difficulty}
          </span>
        </div>
        <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {challenge.description}
        </p>
      </div>

      {/* Constraints */}
      <div
        className="px-4 py-3"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <SectionHeader label="Constraints" color="var(--accent-blue)" />
        <div className="flex flex-col gap-1.5 mt-2">
          <ConstraintRow label="DAU" value={formatNumber(challenge.constraints.dailyActiveUsers)} />
          <ConstraintRow label="R/W Ratio" value={parseRatio(challenge.constraints.readWriteRatio)} />
          <ConstraintRow label="P99 Latency" value={`${challenge.constraints.latencyP99}ms`} />
          <ConstraintRow label="Uptime SLA" value={`${challenge.constraints.uptime}%`} />
        </div>
      </div>

      {/* Scenarios */}
      {challenge.scenarios.length > 0 && (
        <div
          className="px-4 py-3"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <SectionHeader label="Scenarios" color="var(--accent-orange)" />
          <ul className="flex flex-col gap-1.5 mt-2">
            {challenge.scenarios.map((scenario, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span
                  className="text-[11px] font-bold flex-shrink-0 mt-0.5"
                  style={{ color: "var(--accent-red)" }}
                >
                  !
                </span>
                <span className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {scenario.description}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hints */}
      {challenge.hints.length > 0 && (
        <div className="px-4 py-3">
          <SectionHeader label="Hints" color="var(--accent-purple)" />
          <ul className="flex flex-col gap-1.5 mt-2">
            {challenge.hints.slice(0, visibleHints).map((hint, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span
                  className="text-[11px] font-bold flex-shrink-0 mt-0.5"
                  style={{ color: "var(--accent-blue)" }}
                >
                  ?
                </span>
                <span className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {hint}
                </span>
              </li>
            ))}
          </ul>
          {visibleHints < challenge.hints.length && (
            <button
              onClick={() => setVisibleHints((v) => v + 1)}
              className="mt-2 text-[11px] font-medium transition-opacity hover:opacity-80"
              style={{ color: "var(--accent-blue)" }}
            >
              Show next hint
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

function SectionHeader({ label, color }: { label: string; color: string }) {
  return (
    <div
      className="text-[10px] font-semibold uppercase tracking-wider pb-1"
      style={{ color, borderBottom: `1px solid ${color}30` }}
    >
      {label}
    </div>
  );
}

function ConstraintRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
        {label}
      </span>
      <span className="text-[12px] font-mono tabular-nums" style={{ color: "var(--text-primary)" }}>
        {value}
      </span>
    </div>
  );
}
