"use client";

import { useState } from "react";
import type { Challenge } from "@/engine/types";
import { ChallengeCard } from "./ChallengeCard";

type Difficulty = "easy" | "medium" | "hard";
type Filter = Difficulty | "all";

const FILTERS: { value: Filter; label: string; color: string; bg: string }[] = [
  { value: "all", label: "All", color: "var(--text-primary)", bg: "var(--bg-tertiary)" },
  { value: "easy", label: "Easy", color: "var(--accent-green)", bg: "var(--accent-green-dim)" },
  { value: "medium", label: "Medium", color: "var(--accent-orange)", bg: "var(--accent-orange-dim)" },
  { value: "hard", label: "Hard", color: "var(--accent-red)", bg: "var(--accent-red-dim)" },
];

export function ChallengeGrid({ challenges }: { challenges: Challenge[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered =
    filter === "all"
      ? challenges
      : challenges.filter((c) => c.difficulty === filter);

  return (
    <>
      <div className="flex items-center gap-2 mb-6">
        {FILTERS.map((f) => {
          const isActive = filter === f.value;
          return (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className="text-[11px] font-semibold uppercase px-2.5 py-1 rounded transition-all duration-150"
              style={{
                color: isActive ? f.color : "var(--text-tertiary)",
                backgroundColor: isActive ? f.bg : "transparent",
                border: isActive
                  ? `1px solid ${f.color}40`
                  : "1px solid transparent",
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((challenge) => (
          <ChallengeCard key={challenge.id} challenge={challenge} />
        ))}
      </div>
    </>
  );
}
