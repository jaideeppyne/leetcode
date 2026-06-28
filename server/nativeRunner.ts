import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

type NativeLanguage = "cpp" | "java";

type NativeRunRequest = {
  language: NativeLanguage;
  code: string;
  input: unknown;
  kind: string;
};

type NativeRunResponse = {
  ok: boolean;
  frames: Array<Record<string, unknown>>;
  output?: unknown;
  error?: string;
  stdout: string[];
};

const TRACE_PREFIX = "__LCV_TRACE__";
const OUTPUT_PREFIX = "__LCV_OUTPUT__";

export function nativeRunnerPlugin() {
  return {
    name: "leetcode-visualiser-native-runner",
    configureServer(server: { middlewares: { use: (path: string, handler: Function) => void } }) {
      server.middlewares.use("/api/run-native", async (req: any, res: any) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, frames: [], stdout: [], error: "Method not allowed" }));
          return;
        }

        try {
          const body = await readBody(req);
          const payload = JSON.parse(body) as NativeRunRequest;
          const result = await runNative(payload);
          res.statusCode = result.ok ? 200 : 400;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(result));
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ok: false, frames: [], stdout: [], error: message }));
        }
      });
    },
  };
}

async function runNative(payload: NativeRunRequest): Promise<NativeRunResponse> {
  const dir = await mkdtemp(join(tmpdir(), "leetcode-visualiser-"));
  const inputJson = JSON.stringify(payload.input);

  try {
    const compile = payload.language === "cpp" ? await compileCpp(dir, payload.code) : await compileJava(dir, payload.code);
    if (!compile.ok) return toFailedResponse(payload, inputJson, compile.output, compile.error ?? "Compile failed");

    const run =
      payload.language === "cpp"
        ? await runCommand(join(dir, "solution"), [], inputJson, 5000)
        : await runCommand("/usr/bin/java", ["-cp", dir, "Main"], inputJson, 5000);

    const parsed = parseNativeOutput(payload, inputJson, run.output);
    return {
      ok: run.ok && !parsed.error,
      frames: parsed.frames,
      output: parsed.output,
      error: run.ok ? parsed.error : run.error,
      stdout: parsed.stdout,
    };
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
}

async function compileCpp(dir: string, code: string) {
  const source = join(dir, "main.cpp");
  await writeFile(source, cppWrapper(code), "utf8");
  return runCommand("/usr/bin/clang++", ["-std=c++17", "-O0", "-g", source, "-o", join(dir, "solution")], "", 8000);
}

async function compileJava(dir: string, code: string) {
  const source = join(dir, "Main.java");
  await writeFile(source, javaWrapper(code), "utf8");
  return runCommand("/usr/bin/javac", [source], "", 8000);
}

function parseNativeOutput(payload: NativeRunRequest, inputJson: string, output: string): NativeRunResponse {
  const frames: Array<Record<string, unknown>> = [
    {
      id: 0,
      kind: payload.kind,
      title: "Input snapshot",
      note: "Raw test case before the native solution starts.",
      status: "running",
      view: parseJsonOrValue(inputJson),
      variables: { input: parseJsonOrValue(inputJson) },
      stdout: [],
    },
  ];
  const stdout: string[] = [];
  let result: unknown = undefined;
  let parseError = "";

  for (const rawLine of output.split(/\r?\n/)) {
    if (!rawLine) continue;
    if (rawLine.startsWith(TRACE_PREFIX)) {
      const json = rawLine.slice(TRACE_PREFIX.length);
      try {
        const frame = JSON.parse(json) as Record<string, unknown>;
        frames.push({
          id: frames.length,
          kind: payload.kind,
          status: "running",
          stdout: [...stdout],
          ...frame,
        });
      } catch (error) {
        parseError = `Could not parse trace frame: ${error instanceof Error ? error.message : String(error)}`;
      }
      continue;
    }
    if (rawLine.startsWith(OUTPUT_PREFIX)) {
      result = parseJsonOrValue(rawLine.slice(OUTPUT_PREFIX.length));
      continue;
    }
    stdout.push(rawLine);
  }

  frames.push({
    id: frames.length,
    kind: payload.kind,
    title: "Return value",
    note: "Native solution returned this output.",
    status: "success",
    view: { input: parseJsonOrValue(inputJson), output: result },
    variables: { output: result },
    output: result,
    stdout,
  });

  return { ok: !parseError, frames, output: result, error: parseError || undefined, stdout };
}

function toFailedResponse(payload: NativeRunRequest, inputJson: string, stdout: string, error: string): NativeRunResponse {
  return {
    ok: false,
    frames: [
      {
        id: 0,
        kind: payload.kind,
        title: "Native run failed",
        note: error,
        status: "error",
        view: parseJsonOrValue(inputJson),
        variables: { input: parseJsonOrValue(inputJson) },
        stdout: stdout ? stdout.split(/\r?\n/).filter(Boolean) : [],
      },
    ],
    error,
    stdout: stdout ? stdout.split(/\r?\n/).filter(Boolean) : [],
  };
}

function parseJsonOrValue(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function readBody(req: any): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk: Buffer) => {
      body += chunk.toString("utf8");
      if (body.length > 1_000_000) reject(new Error("Request body too large"));
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function runCommand(command: string, args: string[], input: string, timeoutMs: number): Promise<{ ok: boolean; output: string; error?: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"] });
    let output = "";
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      resolve({ ok: false, output, error: `Process timed out after ${timeoutMs}ms` });
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      output += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      output += chunk.toString("utf8");
    });
    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({ ok: false, output, error: error.message });
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({ ok: code === 0, output, error: code === 0 ? undefined : `Process exited with code ${code}` });
    });

    child.stdin.write(input);
    child.stdin.end();
  });
}

function cppWrapper(userCode: string): string {
  return `#include <algorithm>
#include <deque>
#include <iostream>
#include <iterator>
#include <list>
#include <map>
#include <queue>
#include <set>
#include <sstream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;

static string lcvEscape(const string& s) {
  string out;
  for (char c : s) {
    if (c == '\\\\') out += "\\\\\\\\";
    else if (c == '"') out += "\\\\\\"";
    else if (c == '\\n') out += "\\\\n";
    else if (c == '\\r') out += "\\\\r";
    else if (c == '\\t') out += "\\\\t";
    else out += c;
  }
  return out;
}

class Debug {
public:
  void frame(int line, const string& title, const string& note, const string& viewJson, const string& variablesJson = "{}", const string& status = "running") {
    cout << "${TRACE_PREFIX}" << "{"
         << "\\"line\\":" << line << ","
         << "\\"title\\":\\"" << lcvEscape(title) << "\\","
         << "\\"note\\":\\"" << lcvEscape(note) << "\\","
         << "\\"status\\":\\"" << lcvEscape(status) << "\\","
         << "\\"view\\":" << (viewJson.empty() ? "{}" : viewJson) << ","
         << "\\"variables\\":" << (variablesJson.empty() ? "{}" : variablesJson)
         << "}" << endl;
  }
};

string solve(const string& input, Debug& debug);

${userCode}

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  string input((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());
  Debug debug;
  string output = solve(input, debug);
  cout << "${OUTPUT_PREFIX}" << output << endl;
  return 0;
}
`;
}

function javaWrapper(userCode: string): string {
  return `import java.io.*;
import java.util.*;

class Debug {
  private static String escape(String value) {
    return value.replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"").replace("\\n", "\\\\n").replace("\\r", "\\\\r").replace("\\t", "\\\\t");
  }

  public void frame(int line, String title, String note, String viewJson) {
    frame(line, title, note, viewJson, "{}", "running");
  }

  public void frame(int line, String title, String note, String viewJson, String variablesJson) {
    frame(line, title, note, viewJson, variablesJson, "running");
  }

  public void frame(int line, String title, String note, String viewJson, String variablesJson, String status) {
    System.out.println("${TRACE_PREFIX}" + "{"
      + "\\"line\\":" + line + ","
      + "\\"title\\":\\"" + escape(title) + "\\","
      + "\\"note\\":\\"" + escape(note) + "\\","
      + "\\"status\\":\\"" + escape(status) + "\\","
      + "\\"view\\":" + (viewJson == null || viewJson.isEmpty() ? "{}" : viewJson) + ","
      + "\\"variables\\":" + (variablesJson == null || variablesJson.isEmpty() ? "{}" : variablesJson)
      + "}");
  }
}

${userCode}

public class Main {
  public static void main(String[] args) throws Exception {
    String input = new String(System.in.readAllBytes());
    Debug debug = new Debug();
    String output = new Solution().solve(input, debug);
    System.out.println("${OUTPUT_PREFIX}" + output);
  }
}
`;
}
