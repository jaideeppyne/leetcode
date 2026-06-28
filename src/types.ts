export type ProblemKind = "auto" | "array" | "stack" | "grid" | "intervals" | "tree" | "graph" | "cache";

export type Language = "javascript" | "cpp" | "java";

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface TraceFrame {
  id: number;
  line?: number;
  title: string;
  note?: string;
  kind: ProblemKind;
  view: Record<string, unknown>;
  variables?: Record<string, unknown>;
  output?: unknown;
  status?: "running" | "success" | "warning" | "error";
  stdout?: string[];
}

export interface ProblemDefinition {
  id: string;
  title: string;
  difficulty: Difficulty;
  pattern: string;
  kind: ProblemKind;
  statement: string;
  defaultInput: unknown;
  expectedOutput: unknown;
  starterCode: string;
  starterCodeByLanguage?: Partial<Record<Language, string>>;
}

export interface RunResult {
  ok: boolean;
  frames: TraceFrame[];
  output?: unknown;
  error?: string;
  stdout: string[];
  durationMs: number;
}

export interface WorkerRunMessage {
  code: string;
  input: unknown;
  kind: ProblemKind;
}

export interface WorkerRunResponse {
  ok: boolean;
  frames: TraceFrame[];
  output?: unknown;
  error?: string;
  stdout: string[];
}
