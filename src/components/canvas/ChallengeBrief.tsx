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
  return `${ratio} read/write`;
}

const DIFFICULTY_WEIGHT: Record<string, string> = {
  easy: "font-normal",
  medium: "font-semibold",
  hard: "font-bold",
};

export function ChallengeBrief({ challenge }: Props) {
  const weight = DIFFICULTY_WEIGHT[challenge.difficulty] ?? "font-normal";
  const [visibleHints, setVisibleHints] = useState(1);

  return (
    <aside
      className="w-[248px] flex-shrink-0 overflow-y-auto flex flex-col"
      style={{
        background: "var(--bg-surface)",
        borderLeft: "1px solid var(--border-default)",
      }}
    >
      {/* Title + difficulty */}
      <div
        className="px-3 py-2.5"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <div className="flex items-start justify-between gap-2 mb-1">
          <h2 className="text-[12px] font-semibold text-[var(--text-primary)]">
            {challenge.title}
          </h2>
          <span
            className={`text-[10px] ${weight} flex-shrink-0 text-[var(--text-secondary)]`}
          >
            {challenge.difficulty}
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {challenge.description}
        </p>
      </div>

      {/* Constraints */}
      <div
        className="px-3 py-2.5"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <SectionHeader label="Constraints" />
        <div className="flex flex-col gap-1 mt-1.5">
          <ConstraintRow label="DAU" value={formatNumber(challenge.constraints.dailyActiveUsers)} />
          <ConstraintRow label="R/W Ratio" value={parseRatio(challenge.constraints.readWriteRatio)} />
          <ConstraintRow label="P99 Latency" value={`${challenge.constraints.latencyP99}ms`} />
          <ConstraintRow label="Uptime SLA" value={`${challenge.constraints.uptime}%`} />
        </div>
      </div>

      {/* Scenarios */}
      {challenge.scenarios.length > 0 && (
        <div
          className="px-3 py-2.5"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <SectionHeader label="Scenarios" />
          <ul className="flex flex-col gap-1 mt-1.5">
            {challenge.scenarios.map((scenario, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-[10px] font-mono flex-shrink-0 mt-0.5 text-[var(--text-disabled)]">
                  {i + 1}.
                </span>
                <span className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {scenario.description}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hints */}
      {challenge.hints.length > 0 && (
        <div className="px-3 py-2.5">
          <SectionHeader label="Hints" />
          <ul className="flex flex-col gap-1 mt-1.5">
            {challenge.hints.slice(0, visibleHints).map((hint, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-[10px] flex-shrink-0 mt-0.5 text-[var(--text-disabled)]">
                  {"\u2022"}
                </span>
                <span className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {hint}
                </span>
              </li>
            ))}
          </ul>
          {visibleHints < challenge.hints.length && (
            <button
              onClick={() => setVisibleHints((v) => v + 1)}
              className="mt-2 text-[11px] text-[var(--text-secondary)] hover:underline transition-colors"
            >
              Show next hint
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="text-[9px] font-semibold uppercase tracking-wider pb-0.5 text-[var(--text-disabled)] border-b border-[var(--border-subtle)]">
      {label}
    </div>
  );
}

function ConstraintRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-[var(--text-tertiary)]">
        {label}
      </span>
      <span className="text-[11px] font-mono tabular-nums text-[var(--text-primary)]">
        {value}
      </span>
    </div>
  );
}
