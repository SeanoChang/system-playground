import Link from "next/link";
import type { Challenge } from "@/engine/types";

const DIFFICULTY_STYLES = {
  easy: { bg: "var(--accent-green-dim)", color: "var(--accent-green)", border: "var(--accent-green)" },
  medium: { bg: "var(--accent-orange-dim)", color: "var(--accent-orange)", border: "var(--accent-orange)" },
  hard: { bg: "var(--accent-red-dim)", color: "var(--accent-red)", border: "var(--accent-red)" },
};

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const diff = DIFFICULTY_STYLES[challenge.difficulty];

  return (
    <Link href={`/challenge/${challenge.id}`}>
      <div
        className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-lg p-5 hover:border-[var(--border-hover)] hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 cursor-pointer group"
        style={{ borderLeft: `2px solid ${diff.border}` }}
      >
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-white transition-colors">
            {challenge.title}
          </h3>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ml-2"
            style={{ background: diff.bg, color: diff.color }}
          >
            {challenge.difficulty}
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)] mb-4 line-clamp-2">
          {challenge.description}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {challenge.tags.map((tag) => (
            <span
              key={tag}
              className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <span className="text-[10px] text-[var(--text-tertiary)]">
            {challenge.scenarios.length} scenarios
          </span>
          <span className="text-[10px] text-[var(--text-tertiary)]">
            {challenge.rubric.reduce((sum, r) => sum + r.points, 0)} pts
          </span>
        </div>
      </div>
    </Link>
  );
}
