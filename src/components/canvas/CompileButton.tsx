"use client";

import { useCallback } from "react";
import { motion } from "framer-motion";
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
    <motion.button
      onClick={handleClick}
      disabled={isDisabled || isCompiling}
      whileHover={isDisabled || isCompiling ? {} : { scale: 1.03 }}
      whileTap={isDisabled || isCompiling ? {} : { scale: 0.97 }}
      className="flex items-center gap-2 px-4 py-1.5 rounded-md text-[13px] font-semibold text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
      style={{
        background: isDone
          ? "var(--bg-tertiary)"
          : "linear-gradient(135deg, #4d90fe, #af82ff)",
        border: isDone ? "1px solid var(--border-default)" : "none",
        color: isDone ? "var(--text-primary)" : "white",
      }}
    >
      {isCompiling && (
        <span
          className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin"
          aria-hidden
        />
      )}
      {label}
    </motion.button>
  );
}
