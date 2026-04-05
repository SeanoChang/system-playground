"use client";
import { useEffect, useState, useCallback } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import Link from "next/link";
import type { Challenge } from "@/engine/types";
import { usePlaygroundStore } from "@/store/playground-store";
import { useSimulationStore } from "@/store/simulation-store";
import { ComponentPalette } from "@/components/canvas/ComponentPalette";
import { PlaygroundCanvas } from "@/components/canvas/PlaygroundCanvas";
import { ChallengeBrief } from "@/components/canvas/ChallengeBrief";
import { CompileButton } from "@/components/canvas/CompileButton";
import { ScorePanel } from "@/components/simulation/ScorePanel";
import { SOLUTIONS } from "@/data/solutions";

interface Props {
  challenge: Challenge;
}

const DIFFICULTY_COLORS: Record<string, { text: string; bg: string }> = {
  easy: { text: "var(--accent-green)", bg: "var(--accent-green-dim)" },
  medium: { text: "var(--accent-orange)", bg: "var(--accent-orange-dim)" },
  hard: { text: "var(--accent-red)", bg: "var(--accent-red-dim)" },
};

export function PlaygroundClient({ challenge }: Props) {
  const { reset, setChallengeId, loadSolution } = usePlaygroundStore();
  const { resetSimulation, showResults } = useSimulationStore();
  const [viewBrief, setViewBrief] = useState(false);
  const handleShowBrief = useCallback(() => setViewBrief(true), []);
  const solution = SOLUTIONS[challenge.id];

  useEffect(() => {
    reset();
    resetSimulation();
    setChallengeId(challenge.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.id]);

  // When results appear (after compile), switch to results view
  useEffect(() => {
    if (showResults) setViewBrief(false);
  }, [showResults]);

  const diffColors = DIFFICULTY_COLORS[challenge.difficulty] ?? DIFFICULTY_COLORS.easy;

  return (
    <ReactFlowProvider>
      <div
        className="flex flex-col h-screen overflow-hidden"
        style={{ background: "var(--bg-primary)" }}
      >
        {/* Top bar */}
        <header
          className="h-12 flex items-center gap-3 px-4 flex-shrink-0"
          style={{
            background: "var(--bg-secondary)",
            borderBottom: "1px solid var(--border-default)",
          }}
        >
          <Link
            href="/"
            className="text-[13px] transition-colors hover:text-[var(--text-primary)]"
            style={{ color: "var(--text-tertiary)" }}
          >
            ← Back
          </Link>

          <div
            className="w-px h-5 flex-shrink-0"
            style={{ background: "var(--border-default)" }}
          />

          <h1
            className="text-[14px] font-semibold truncate"
            style={{ color: "var(--text-primary)" }}
          >
            {challenge.title}
          </h1>

          <span
            className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded flex-shrink-0"
            style={{ color: diffColors.text, backgroundColor: diffColors.bg }}
          >
            {challenge.difficulty}
          </span>

          <div className="flex-1" />

          {solution && (
            <button
              onClick={() => {
                resetSimulation();
                loadSolution(solution);
              }}
              className="text-[12px] px-3 py-1.5 rounded transition-colors"
              style={{
                color: "var(--text-secondary)",
                background: "var(--bg-tertiary)",
                border: "1px solid var(--border-default)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.color = "var(--text-primary)";
                (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border-hover)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.color = "var(--text-secondary)";
                (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border-default)";
              }}
            >
              Show Solution
            </button>
          )}

          <CompileButton />
        </header>

        {/* Main area */}
        <main className="flex flex-1 overflow-hidden">
          <ComponentPalette />

          <div className="flex-1 h-full overflow-hidden">
            <PlaygroundCanvas />
          </div>

          <div
            className="flex flex-col overflow-y-auto"
            style={{ background: "var(--bg-primary)" }}
          >
            {showResults && !viewBrief ? (
              <ScorePanel onShowBrief={handleShowBrief} />
            ) : (
              <ChallengeBrief challenge={challenge} />
            )}
          </div>
        </main>
      </div>
    </ReactFlowProvider>
  );
}
