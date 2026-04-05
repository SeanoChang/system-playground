import { create } from "zustand";
import type { CompileResult, NodeSimulationState } from "@/engine/types";

export type SimulationPhase = "idle" | "compiling" | "structural" | "scenarios" | "rubric" | "done";

export interface SimulationState {
  phase: SimulationPhase;
  result: CompileResult | null;
  nodeStates: Record<string, NodeSimulationState>;
  currentScenarioIndex: number;
  timelinePosition: number;
  showResults: boolean;

  startCompile: () => void;
  setPhase: (phase: SimulationPhase) => void;
  setResult: (result: CompileResult) => void;
  setNodeStates: (states: Record<string, NodeSimulationState>) => void;
  setCurrentScenarioIndex: (index: number) => void;
  setTimelinePosition: (position: number) => void;
  toggleResults: () => void;
  resetSimulation: () => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  phase: "idle",
  result: null,
  nodeStates: {},
  currentScenarioIndex: 0,
  timelinePosition: 0,
  showResults: false,

  startCompile: () => set({ phase: "compiling", result: null, nodeStates: {}, showResults: false }),

  setPhase: (phase) => set({ phase }),

  setResult: (result) =>
    set({
      result,
      nodeStates: result.nodeStates,
      phase: "done",
      showResults: true,
    }),

  setNodeStates: (nodeStates) => set({ nodeStates }),

  setCurrentScenarioIndex: (index) => set({ currentScenarioIndex: index }),

  setTimelinePosition: (position) => set({ timelinePosition: position }),

  toggleResults: () => set((s) => ({ showResults: !s.showResults })),

  resetSimulation: () =>
    set({
      phase: "idle",
      result: null,
      nodeStates: {},
      currentScenarioIndex: 0,
      timelinePosition: 0,
      showResults: false,
    }),
}));
