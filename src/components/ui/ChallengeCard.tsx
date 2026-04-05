import Link from "next/link";
import type { Challenge } from "@/engine/types";

const DIFFICULTY_WEIGHT: Record<string, string> = {
  easy: "font-normal",
  medium: "font-semibold",
  hard: "font-bold",
};

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const weight = DIFFICULTY_WEIGHT[challenge.difficulty] ?? "font-normal";

  return (
    <Link href={`/challenge/${challenge.id}`}>
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[4px] p-4 hover:border-[var(--border-strong)] transition-colors duration-150 cursor-pointer group">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-[12px] font-medium text-[var(--text-primary)] group-hover:text-white transition-colors">
            {challenge.title}
          </h3>
          <span
            className={`text-[10px] ${weight} flex-shrink-0 ml-2 text-[var(--text-secondary)]`}
          >
            {challenge.difficulty}
          </span>
        </div>

        <p className="text-[11px] text-[var(--text-secondary)] mb-3 line-clamp-2 leading-relaxed">
          {challenge.description}
        </p>

        <div className="flex flex-wrap gap-1">
          {challenge.tags.map((tag) => (
            <span
              key={tag}
              className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-[var(--bg-overlay)] text-[var(--text-tertiary)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <span className="text-[10px] text-[var(--text-disabled)]">
            {challenge.scenarios.length} scenarios
          </span>
          <span className="text-[10px] text-[var(--text-disabled)] font-mono tabular-nums">
            {challenge.rubric.reduce((sum, r) => sum + r.points, 0)} pts
          </span>
        </div>
      </div>
    </Link>
  );
}
