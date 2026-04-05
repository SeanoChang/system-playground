"use client";

import { useCallback } from "react";
import { usePlaygroundStore } from "@/store/playground-store";
import { useSimulationStore } from "@/store/simulation-store";
import { compile } from "@/engine/compiler";
import { CHALLENGE_MAP } from "@/data/challenges";

export function CompileButton() {
  const { nodes, edges, challengeId } = usePlaygroundStore();
  const { phase, startCompile, setResult, resetSimulation } = useSimulationStore();

  const isDone = phase === "done";
  const isCompiling = phase === "compiling";
  const challenge = challengeId ? CHALLENGE_MAP.get(challengeId) : null;
  const isDisabled = !challenge || nodes.length === 0;

  const handleClick = useCallback(() => {
    if (!challenge) return;

    if (isDone) {
      resetSimulation();
      return;
    }

    startCompile();
    setTimeout(() => {
      const result = compile(nodes, edges, challenge);
      setResult(result);
    }, 800);
  }, [challenge, isDone, nodes, edges, startCompile, setResult, resetSimulation]);

  const label = isDone ? "Reset" : isCompiling ? "Compiling..." : "Compile & Run";

  return (
    <button
      onClick={handleClick}
      disabled={isDisabled || isCompiling}
      className="flex items-center gap-1.5 px-3 py-1 rounded-[3px] text-[12px] font-medium transition-opacity disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
      style={{
        background: isDone ? "var(--bg-raised)" : "var(--accent)",
        border: isDone ? "1px solid var(--border-default)" : "1px solid transparent",
        color: isDone ? "var(--text-secondary)" : "white",
      }}
    >
      {isCompiling && (
        <span
          className="w-3 h-3 rounded-full border-[1.5px] border-white border-t-transparent animate-spin"
          aria-hidden
        />
      )}
      {label}
    </button>
  );
}
