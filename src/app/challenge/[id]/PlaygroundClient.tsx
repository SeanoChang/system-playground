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

const DIFFICULTY_WEIGHT: Record<string, string> = {
  easy: "font-normal",
  medium: "font-semibold",
  hard: "font-bold",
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

  const weight = DIFFICULTY_WEIGHT[challenge.difficulty] ?? "font-normal";

  return (
    <ReactFlowProvider>
      <div
        className="flex flex-col h-screen overflow-hidden"
        style={{ background: "var(--bg-canvas)" }}
      >
        {/* Top bar */}
        <header
          className="h-10 flex items-center gap-3 px-4 flex-shrink-0"
          style={{
            background: "var(--bg-surface)",
            borderBottom: "1px solid var(--border-default)",
          }}
        >
          <Link
            href="/"
            className="text-[11px] transition-colors hover:text-[var(--text-secondary)] text-[var(--text-disabled)]"
          >
            &larr; Back
          </Link>

          <div
            className="w-px h-4 flex-shrink-0"
            style={{ background: "var(--border-default)" }}
          />

          <h1 className="text-[12px] font-medium truncate text-[var(--text-primary)]">
            {challenge.title}
          </h1>

          <span
            className={`text-[10px] ${weight} flex-shrink-0 text-[var(--text-tertiary)]`}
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
              className="text-[11px] px-2.5 py-1 rounded-[3px] transition-colors text-[var(--text-tertiary)] bg-[var(--bg-raised)] border border-[var(--border-default)] hover:text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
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
            style={{ background: "var(--bg-canvas)" }}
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
