"use client";

import { useState } from "react";
import type { Challenge } from "@/engine/types";
import { ChallengeCard } from "./ChallengeCard";

type Difficulty = "easy" | "medium" | "hard";
type Filter = Difficulty | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export function ChallengeGrid({ challenges }: { challenges: Challenge[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered =
    filter === "all"
      ? challenges
      : challenges.filter((c) => c.difficulty === filter);

  return (
    <>
      <div className="flex items-center gap-1 mb-6">
        {FILTERS.map((f) => {
          const isActive = filter === f.value;
          return (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className="text-[11px] font-medium px-2 py-1 rounded-[3px] transition-colors duration-100"
              style={{
                color: isActive ? "var(--text-primary)" : "var(--text-tertiary)",
                backgroundColor: "transparent",
                borderBottom: isActive ? "1px solid var(--text-primary)" : "1px solid transparent",
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((challenge) => (
          <ChallengeCard key={challenge.id} challenge={challenge} />
        ))}
      </div>
    </>
  );
}
