import type { ProblemKind, TraceFrame, WorkerRunMessage, WorkerRunResponse } from "../types";

type DebugApi = {
  frame: (
    line: number,
    title: string,
    note?: string,
    view?: Record<string, unknown>,
    variables?: Record<string, unknown>,
    status?: TraceFrame["status"],
  ) => void;
  snapshot: (title: string, view?: Record<string, unknown>, variables?: Record<string, unknown>) => void;
  log: (...args: unknown[]) => void;
};

const ctx = self as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent<WorkerRunMessage>) => {
  const { code, input, kind } = event.data;
  const frames: TraceFrame[] = [];
  const stdout: string[] = [];

  const safeClone = <T>(value: T): T => {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return value;
    }
  };

  const stringify = (value: unknown): string => {
    if (typeof value === "string") return value;
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  };

  const makeView = (source: unknown, output?: unknown): Record<string, unknown> => {
    const base =
      source && typeof source === "object" && !Array.isArray(source) ? (source as Record<string, unknown>) : { input: source };
    return output === undefined ? safeClone(base) : safeClone({ ...base, output });
  };

  const pushFrame = (
    line: number | undefined,
    title: string,
    note: string,
    view: Record<string, unknown>,
    variables: Record<string, unknown>,
    status: TraceFrame["status"] = "running",
  ) => {
    frames.push({
      id: frames.length,
      line,
      title,
      note,
      kind: kind as ProblemKind,
      view: safeClone(view),
      variables: safeClone(variables),
      status,
      stdout: [...stdout],
    });
  };

  const debug: DebugApi = {
    frame(line, title, note = "", view = {}, variables = {}, status = "running") {
      pushFrame(line, title, note, view, variables, status);
    },
    snapshot(title, view = {}, variables = {}) {
      pushFrame(undefined, title, "", view, variables, "running");
    },
    log(...args) {
      stdout.push(args.map(stringify).join(" "));
    },
  };

  const safeConsole = {
    log: (...args: unknown[]) => debug.log(...args),
    warn: (...args: unknown[]) => debug.log("[warn]", ...args),
    error: (...args: unknown[]) => debug.log("[error]", ...args),
  };

  try {
    pushFrame(undefined, "Input snapshot", "Raw test case before the solution starts.", makeView(input), { input });

    const runner = new Function(
      "input",
      "debug",
      "console",
      `"use strict";
${code}
if (typeof solve !== "function") {
  throw new Error("Define a solve(input, debug) function.");
}
return solve(input, debug);`,
    );

    const output = await runner(input, debug, safeConsole);
    pushFrame(undefined, "Return value", "Solution returned this output.", makeView(input, output), { output }, "success");

    const response: WorkerRunResponse = {
      ok: true,
      frames: frames.map((frame, index) => ({
        ...frame,
        output: index === frames.length - 1 ? safeClone(output) : frame.output,
      })),
      output: safeClone(output),
      stdout,
    };
    ctx.postMessage(response);
  } catch (error) {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    const response: WorkerRunResponse = {
      ok: false,
      frames: [
        ...frames,
        {
          id: frames.length,
          kind,
          title: "Runtime error",
          note: message,
          status: "error",
          view: frames.at(-1)?.view ?? {},
          variables: frames.at(-1)?.variables ?? {},
          stdout,
        },
      ],
      error: message,
      stdout,
    };
    ctx.postMessage(response);
  }
};
