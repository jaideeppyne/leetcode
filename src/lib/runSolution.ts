import type { Language, ProblemDefinition, RunResult, TraceFrame, WorkerRunResponse } from "../types";
import { cloneJson } from "./format";

const RUN_TIMEOUT_MS = 4000;

export function runSolution(problem: ProblemDefinition, input: unknown, code: string, language: Language): Promise<RunResult> {
  if (language !== "javascript") {
    return runNativeSolution(problem, input, code, language);
  }

  const startedAt = performance.now();
  const worker = new Worker(new URL("../worker/traceWorker.ts", import.meta.url), { type: "module" });

  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => {
      worker.terminate();
      resolve({
        ok: false,
        frames: [fallbackFrame(problem, input, undefined, "Execution timed out after 4 seconds.", "error")],
        error: "Execution timed out after 4 seconds.",
        stdout: [],
        durationMs: performance.now() - startedAt,
      });
    }, RUN_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<WorkerRunResponse>) => {
      window.clearTimeout(timeout);
      worker.terminate();
      const response = event.data;
      const frames = response.frames.length
        ? response.frames
        : [fallbackFrame(problem, input, response.output, "No debug frames were emitted.", response.ok ? "success" : "error")];

      resolve({
        ok: response.ok,
        frames,
        output: response.output,
        error: response.error,
        stdout: response.stdout,
        durationMs: performance.now() - startedAt,
      });
    };

    worker.onerror = (event) => {
      window.clearTimeout(timeout);
      worker.terminate();
      resolve({
        ok: false,
        frames: [fallbackFrame(problem, input, undefined, event.message, "error")],
        error: event.message,
        stdout: [],
        durationMs: performance.now() - startedAt,
      });
    };

    worker.postMessage({ code, input: cloneJson(input), kind: problem.kind });
  });
}

async function runNativeSolution(problem: ProblemDefinition, input: unknown, code: string, language: Exclude<Language, "javascript">): Promise<RunResult> {
  const startedAt = performance.now();

  try {
    const response = await fetch("/api/run-native", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, code, input: cloneJson(input), kind: problem.kind }),
    });
    const payload = (await response.json()) as WorkerRunResponse;
    const frames = payload.frames.length
      ? payload.frames
      : [fallbackFrame(problem, input, payload.output, "No debug frames were emitted.", payload.ok ? "success" : "error")];

    return {
      ok: payload.ok && response.ok,
      frames,
      output: payload.output,
      error: payload.error,
      stdout: payload.stdout,
      durationMs: performance.now() - startedAt,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      frames: [fallbackFrame(problem, input, undefined, `Native runner unavailable: ${message}`, "error")],
      error: message,
      stdout: [],
      durationMs: performance.now() - startedAt,
    };
  }
}

function fallbackFrame(
  problem: ProblemDefinition,
  input: unknown,
  output: unknown,
  note: string,
  status: TraceFrame["status"],
): TraceFrame {
  const base = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : { input };
  return {
    id: 0,
    kind: problem.kind,
    title: status === "error" ? "Run failed" : "Run finished",
    note,
    status,
    view: { ...base, result: output },
    variables: { input, output },
    output,
  };
}
