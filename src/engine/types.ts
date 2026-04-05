// ─── Component Categories ─────────────────────────────
export type ComponentCategory = "network" | "compute" | "storage" | "messaging";

// ─── Component Type IDs ───────────────────────────────
export type ComponentTypeId =
  | "load-balancer"
  | "api-gateway"
  | "cdn"
  | "api-server"
  | "worker"
  | "postgresql"
  | "mongodb"
  | "redis-cache"
  | "message-queue"
  | "blob-storage";

// ─── Config Field Types ───────────────────────────────
export interface ConfigFieldBase {
  key: string;
  label: string;
  section: string;
}

export interface NumberField extends ConfigFieldBase {
  type: "number";
  default: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export interface SelectField extends ConfigFieldBase {
  type: "select";
  default: string;
  options: { value: string; label: string }[];
}

export interface ToggleField extends ConfigFieldBase {
  type: "toggle";
  default: boolean;
}

export type ConfigField = NumberField | SelectField | ToggleField;

// ─── Component Definition (static) ───────────────────
export interface ComponentDefinition {
  typeId: ComponentTypeId;
  label: string;
  icon: string;
  category: ComponentCategory;
  badge: string;
  summaryTemplate: string;
  configFields: ConfigField[];
  defaultThroughput: number;
}

// ─── Node Instance (runtime) ──────────────────────────
export interface ComponentNodeData extends Record<string, unknown> {
  typeId: ComponentTypeId;
  label: string;
  config: Record<string, number | string | boolean>;
  expanded: boolean;
}

// ─── Simulation State per Node ────────────────────────
export type NodeHealth = "healthy" | "warning" | "failing";

export interface NodeSimulationState {
  health: NodeHealth;
  statusMessage: string;
  currentLoad: number;
  maxCapacity: number;
  isSPOF: boolean;
  badges: string[];
}

// ─── Challenge ────────────────────────────────────────
export interface ChallengeConstraints {
  dailyActiveUsers: number;
  readWriteRatio: string;
  latencyP99: number;
  uptime: number;
}

export interface Scenario {
  type: "traffic_spike" | "node_failure" | "cache_stampede" | "network_partition";
  multiplier?: number;
  target?: string;
  description: string;
}

export interface RubricItem {
  id: string;
  description: string;
  points: number;
  rule: string;
}

export interface SolutionNode {
  typeId: ComponentTypeId;
  x: number;
  y: number;
  config?: Record<string, number | string | boolean>;
}

export interface SolutionEdge {
  from: number; // index into solution nodes array
  to: number;
}

export interface ChallengeSolution {
  nodes: SolutionNode[];
  edges: SolutionEdge[];
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  constraints: ChallengeConstraints;
  scenarios: Scenario[];
  rubric: RubricItem[];
  hints: string[];
  solution?: ChallengeSolution;
}

// ─── Compile Results ──────────────────────────────────
export interface StructuralIssue {
  type: "spof" | "orphaned" | "missing_layer" | "no_path";
  nodeIds: string[];
  message: string;
  severity: "error" | "warning";
}

export interface ScenarioResult {
  scenario: Scenario;
  passed: boolean;
  affectedNodes: Record<string, NodeSimulationState>;
  description: string;
}

export interface RubricResult {
  item: RubricItem;
  passed: boolean;
  earnedPoints: number;
}

export interface CompileResult {
  structuralIssues: StructuralIssue[];
  scenarioResults: ScenarioResult[];
  rubricResults: RubricResult[];
  totalScore: number;
  maxScore: number;
  overallHealth: NodeHealth;
  nodeStates: Record<string, NodeSimulationState>;
}
