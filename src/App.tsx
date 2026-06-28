import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Braces,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Gauge,
  Layers3,
  List,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings2,
  Square,
  X,
  XCircle,
} from "lucide-react";
import { problems } from "./data/problems";
import { runSolution } from "./lib/runSolution";
import { deepEqual, stringifyValue } from "./lib/format";
import { ProblemVisualizer, Visualizer } from "./components/Visualizers";
import type { Language, ProblemDefinition, RunResult, TraceFrame } from "./types";
import "./styles.css";

type Drawer = "problems" | "code" | "case" | "details" | null;

const speedOptions = [
  { label: "0.5x", ms: 1300 },
  { label: "1x", ms: 820 },
  { label: "2x", ms: 430 },
  { label: "3x", ms: 230 },
];

const languageOptions: Array<{ id: Language; label: string; runtime: string }> = [
  { id: "javascript", label: "JS", runtime: "Browser worker" },
  { id: "cpp", label: "C++", runtime: "Local clang++" },
  { id: "java", label: "Java", runtime: "Local javac" },
];

const problemNumbers: Record<string, string> = {
  "lru-cache": "146",
  "lfu-cache": "460",
  "two-sum": "1",
  "valid-parentheses": "20",
  "number-of-islands": "200",
  "merge-intervals": "56",
  "binary-tree-level-order": "102",
};

export default function App() {
  const [problemId, setProblemId] = useState("lru-cache");
  const problem = useMemo(() => problems.find((item) => item.id === problemId) ?? problems[0], [problemId]);
  const [customTitle, setCustomTitle] = useState("");
  const [problemQuery, setProblemQuery] = useState("");
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [language, setLanguage] = useState<Language>("javascript");
  const [inputText, setInputText] = useState(() => toEditorJson(problem.defaultInput));
  const [expectedText, setExpectedText] = useState(() => toEditorJson(problem.expectedOutput));
  const [expectedValue, setExpectedValue] = useState<unknown>(problem.expectedOutput);
  const [code, setCode] = useState(problem.starterCode);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [busy, setBusy] = useState(false);
  const [inputError, setInputError] = useState("");
  const [expectedError, setExpectedError] = useState("");

  const frames = runResult?.frames ?? [];
  const frame = frames[frameIndex] ?? null;
  const previewInput = useMemo(() => safeParseJson(inputText, problem.defaultInput), [inputText, problem.defaultInput]);
  const hasExpected = expectedText.trim().length > 0 && !expectedError;
  const verdict = Boolean(runResult?.ok && hasExpected && deepEqual(runResult.output, expectedValue));
  const currentSpeed = speedOptions[speedIndex];
  const displayTitle = customTitle && problem.id === "universal-sandbox" ? customTitle : getProblemTitle(problem);
  const filteredProblems = useMemo(() => {
    const query = problemQuery.trim().toLowerCase();
    if (!query) return problems;
    return problems.filter((item) => getProblemSearchText(item).includes(query));
  }, [problemQuery]);

  useEffect(() => {
    setInputText(toEditorJson(problem.defaultInput));
    setExpectedText(toEditorJson(problem.expectedOutput));
    setExpectedValue(problem.expectedOutput);
    setCode(getStarterCode(problem, language));
    setRunResult(null);
    setFrameIndex(0);
    setPlaying(false);
    setInputError("");
    setExpectedError("");
  }, [problem]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return undefined;
    const id = window.setInterval(() => {
      setFrameIndex((current) => {
        if (current >= frames.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, currentSpeed.ms);
    return () => window.clearInterval(id);
  }, [playing, frames.length, currentSpeed.ms]);

  async function handleRun() {
    let parsed: unknown;
    try {
      parsed = JSON.parse(inputText);
      setInputError("");
    } catch (error) {
      setInputError(error instanceof Error ? error.message : String(error));
      setDrawer("case");
      return;
    }

    let parsedExpected: unknown = undefined;
    if (expectedText.trim()) {
      try {
        parsedExpected = JSON.parse(expectedText);
        setExpectedError("");
      } catch (error) {
        setExpectedError(error instanceof Error ? error.message : String(error));
        setDrawer("case");
        return;
      }
    } else {
      setExpectedError("");
    }

    setBusy(true);
    setPlaying(false);
    setFrameIndex(0);
    const result = await runSolution(problem, parsed, code, language);
    setExpectedValue(parsedExpected);
    setRunResult(result);
    setBusy(false);
  }

  function selectProblem(nextProblem: ProblemDefinition, nextTitle = "") {
    setProblemId(nextProblem.id);
    setCustomTitle(nextTitle);
    setDrawer(null);
    setProblemQuery("");
  }

  function useUniversalFallback() {
    const query = problemQuery.trim();
    const universal = problems.find((item) => item.id === "universal-sandbox") ?? problems[0];
    selectProblem(universal, query ? `Custom: ${query}` : "");
  }

  function resetToStarter(nextProblem: ProblemDefinition = problem) {
    setInputText(toEditorJson(nextProblem.defaultInput));
    setExpectedText(toEditorJson(nextProblem.expectedOutput));
    setExpectedValue(nextProblem.expectedOutput);
    setCode(getStarterCode(nextProblem, language));
    setRunResult(null);
    setFrameIndex(0);
    setPlaying(false);
    setInputError("");
    setExpectedError("");
  }

  function handleLanguageChange(nextLanguage: Language) {
    setLanguage(nextLanguage);
    setCode(getStarterCode(problem, nextLanguage));
    setRunResult(null);
    setFrameIndex(0);
    setPlaying(false);
  }

  return (
    <div className="studio-shell">
      <TopCommandBar
        busy={busy}
        currentLanguage={language}
        drawer={drawer}
        displayTitle={displayTitle}
        frame={frame}
        hasExpected={hasExpected}
        languageOptions={languageOptions}
        onDrawerChange={setDrawer}
        onLanguageChange={handleLanguageChange}
        onProblemQueryChange={(value) => {
          setProblemQuery(value);
          setDrawer("problems");
        }}
        onReset={() => resetToStarter()}
        onRun={handleRun}
        problem={problem}
        problemCount={problems.length}
        problemQuery={problemQuery}
        runResult={runResult}
        verdict={verdict}
      />

      <StudioStage
        currentSpeed={currentSpeed}
        displayTitle={displayTitle}
        expectedValue={expectedValue}
        frame={frame}
        frameIndex={frameIndex}
        frames={frames}
        onFrameIndexChange={setFrameIndex}
        onPlayingChange={setPlaying}
        playing={playing}
        previewInput={previewInput}
        problem={problem}
        runResult={runResult}
        speedIndex={speedIndex}
        verdict={verdict}
        onSpeedIndexChange={setSpeedIndex}
      />

      {drawer === "problems" ? (
        <ProblemDrawer
          filteredProblems={filteredProblems}
          onClose={() => setDrawer(null)}
          onProblemQueryChange={setProblemQuery}
          onSelectProblem={selectProblem}
          onUseUniversal={useUniversalFallback}
          problem={problem}
          problemQuery={problemQuery}
        />
      ) : null}

      {drawer && drawer !== "problems" ? (
        <WorkspaceDrawer
          activeDrawer={drawer}
          code={code}
          currentLanguage={language}
          expectedError={expectedError}
          expectedText={expectedText}
          expectedValue={expectedValue}
          frame={frame}
          inputError={inputError}
          inputText={inputText}
          languageOptions={languageOptions}
          onClose={() => setDrawer(null)}
          onCodeChange={setCode}
          onDrawerChange={setDrawer}
          onExpectedTextChange={setExpectedText}
          onInputTextChange={setInputText}
          onLanguageChange={handleLanguageChange}
          runResult={runResult}
        />
      ) : null}
    </div>
  );
}

function TopCommandBar({
  busy,
  currentLanguage,
  displayTitle,
  drawer,
  frame,
  hasExpected,
  languageOptions,
  onDrawerChange,
  onLanguageChange,
  onProblemQueryChange,
  onReset,
  onRun,
  problem,
  problemCount,
  problemQuery,
  runResult,
  verdict,
}: {
  busy: boolean;
  currentLanguage: Language;
  displayTitle: string;
  drawer: Drawer;
  frame: TraceFrame | null;
  hasExpected: boolean;
  languageOptions: Array<{ id: Language; label: string; runtime: string }>;
  onDrawerChange: (drawer: Drawer) => void;
  onLanguageChange: (language: Language) => void;
  onProblemQueryChange: (value: string) => void;
  onReset: () => void;
  onRun: () => void;
  problem: ProblemDefinition;
  problemCount: number;
  problemQuery: string;
  runResult: RunResult | null;
  verdict: boolean;
}) {
  return (
    <header className="command-bar">
      <div className="command-left">
        <button className="toolbar-button" type="button" onClick={() => onDrawerChange(drawer === "problems" ? null : "problems")}>
          <List size={17} />
          Problems
        </button>
        <label className="command-search">
          <Search size={16} />
          <input
            aria-label="Search problems"
            onChange={(event) => onProblemQueryChange(event.target.value)}
            onFocus={() => onDrawerChange("problems")}
            placeholder={`Search ${problemCount} problems`}
            value={problemQuery}
          />
        </label>
      </div>

      <div className="problem-focus">
        <span className={`difficulty-pill ${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span>
        <div>
          <h1>{displayTitle}</h1>
          <p>{problem.pattern}</p>
        </div>
      </div>

      <div className="command-actions">
        <div className="language-compact" role="group" aria-label="Solution language">
          {languageOptions.map((option) => (
            <button className={option.id === currentLanguage ? "is-selected" : ""} key={option.id} onClick={() => onLanguageChange(option.id)} type="button">
              {option.label}
            </button>
          ))}
        </div>
        <ToolbarIcon active={drawer === "code"} label="Code" onClick={() => onDrawerChange(drawer === "code" ? null : "code")}>
          <Code2 size={17} />
        </ToolbarIcon>
        <ToolbarIcon active={drawer === "case"} label="Test Case" onClick={() => onDrawerChange(drawer === "case" ? null : "case")}>
          <Braces size={17} />
        </ToolbarIcon>
        <ToolbarIcon active={drawer === "details"} label="Details" onClick={() => onDrawerChange(drawer === "details" ? null : "details")}>
          <Settings2 size={17} />
        </ToolbarIcon>
        <button className="icon-button" type="button" onClick={onReset} title="Reset starter">
          <RotateCcw size={17} />
        </button>
        <button className="primary-button" type="button" onClick={onRun} disabled={busy}>
          {busy ? <Square size={17} /> : <Play size={17} />}
          {busy ? "Running" : "Run"}
        </button>
      </div>

      <div className={`compact-verdict ${runResult ? (verdict ? "pass" : "fail") : ""}`}>
        {runResult ? (verdict ? <CheckCircle2 size={17} /> : <XCircle size={17} />) : <Gauge size={17} />}
        <span>{runResult ? (hasExpected ? (verdict ? "Expected" : "Check output") : "No expected") : frame ? frame.title : "Idle"}</span>
      </div>
    </header>
  );
}

function StudioStage({
  currentSpeed,
  displayTitle,
  expectedValue,
  frame,
  frameIndex,
  frames,
  onFrameIndexChange,
  onPlayingChange,
  onSpeedIndexChange,
  playing,
  previewInput,
  problem,
  runResult,
  speedIndex,
  verdict,
}: {
  currentSpeed: { label: string; ms: number };
  displayTitle: string;
  expectedValue: unknown;
  frame: TraceFrame | null;
  frameIndex: number;
  frames: TraceFrame[];
  onFrameIndexChange: (next: number | ((current: number) => number)) => void;
  onPlayingChange: (playing: boolean | ((current: boolean) => boolean)) => void;
  onSpeedIndexChange: (index: number) => void;
  playing: boolean;
  previewInput: unknown;
  problem: ProblemDefinition;
  runResult: RunResult | null;
  speedIndex: number;
  verdict: boolean;
}) {
  const hasRun = Boolean(runResult);

  return (
    <main className={`studio-stage ${hasRun ? "has-run" : "pre-run"}`}>
      <section className="stage-intro">
        <div>
          <span className="eyebrow">{hasRun ? `Frame ${frameIndex + 1} of ${frames.length}` : "Learn then run"}</span>
          <h2>{hasRun ? frame?.title ?? "Solution trace" : displayTitle}</h2>
          <p>{hasRun ? frame?.note ?? "Watch how the trace changes with each step." : problem.statement}</p>
        </div>
        {hasRun ? (
          <div className={`studio-verdict ${verdict ? "pass" : "fail"}`}>
            {verdict ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span>{verdict ? "Output matches expected" : "Output needs review"}</span>
          </div>
        ) : null}
      </section>

      <div className="studio-grid">
        <QuestionAnimationPane frame={frame} input={previewInput} problem={problem} />
        {hasRun ? <AnswerAnimationPane expectedValue={expectedValue} frame={frame} problem={problem} runResult={runResult} /> : null}
      </div>

      {hasRun ? (
        <PlaybackBar
          currentSpeed={currentSpeed}
          frameIndex={frameIndex}
          frames={frames}
          onFrameIndexChange={onFrameIndexChange}
          onPlayingChange={onPlayingChange}
          onSpeedIndexChange={onSpeedIndexChange}
          playing={playing}
          speedIndex={speedIndex}
        />
      ) : (
        <div className="pre-run-guide">
          <div>
            <strong>Start with the question animation.</strong>
            <span>Open Code when you are ready to paste or edit a solution, then run it from the top bar.</span>
          </div>
          <div>
            <strong>Answer animation appears after Run.</strong>
            <span>The right pane follows your pasted code through emitted trace frames.</span>
          </div>
        </div>
      )}
    </main>
  );
}

function QuestionAnimationPane({ frame, input, problem }: { frame: TraceFrame | null; input: unknown; problem: ProblemDefinition }) {
  return (
    <section className="studio-pane question-pane">
      <div className="pane-heading">
        <span className="eyebrow">Question animation</span>
        <h3>Input and goal</h3>
        <p>{problem.statement}</p>
      </div>
      <div className="pane-canvas">
        <ProblemVisualizer problem={problem} input={input} frame={frame} />
      </div>
    </section>
  );
}

function AnswerAnimationPane({
  expectedValue,
  frame,
  problem,
  runResult,
}: {
  expectedValue: unknown;
  frame: TraceFrame | null;
  problem: ProblemDefinition;
  runResult: RunResult | null;
}) {
  const details = describeFrame(frame, problem);
  const noCustomTrace = Boolean(runResult && runResult.frames.length <= 2);

  return (
    <section className="studio-pane answer-pane">
      <div className="pane-heading answer-heading">
        <div>
          <span className="eyebrow">Answer animation</span>
          <h3>{frame ? "Your code at this step" : "Run to see your trace"}</h3>
        </div>
        <span className="expected-chip">Expected {formatInline(expectedValue)}</span>
      </div>
      <div className="answer-explain-card">
        <div>
          <span>Current action</span>
          <strong>{details.now}</strong>
        </div>
        <div>
          <span>Why this matters</span>
          <p>{details.why}</p>
        </div>
        <div>
          <span>Data structure change</span>
          <p>{details.watch}</p>
        </div>
      </div>
      {noCustomTrace ? (
        <div className="trace-hint">No custom trace emitted. Add <code>debug.frame(...)</code> to your solution for deeper animation.</div>
      ) : null}
      <div className="pane-canvas answer-canvas">{frame ? <Visualizer frame={frame} /> : <EmptyStage problem={problem} />}</div>
    </section>
  );
}

function PlaybackBar({
  currentSpeed,
  frameIndex,
  frames,
  onFrameIndexChange,
  onPlayingChange,
  onSpeedIndexChange,
  playing,
  speedIndex,
}: {
  currentSpeed: { label: string; ms: number };
  frameIndex: number;
  frames: TraceFrame[];
  onFrameIndexChange: (next: number | ((current: number) => number)) => void;
  onPlayingChange: (playing: boolean | ((current: boolean) => boolean)) => void;
  onSpeedIndexChange: (index: number) => void;
  playing: boolean;
  speedIndex: number;
}) {
  return (
    <div className="playback-bar">
      <button className="icon-button" type="button" onClick={() => onFrameIndexChange(0)} disabled={!frames.length} title="First frame">
        <ChevronLeft size={18} />
      </button>
      <button
        className="icon-button"
        type="button"
        onClick={() => onFrameIndexChange((index) => Math.max(0, index - 1))}
        disabled={!frames.length || frameIndex === 0}
        title="Previous frame"
      >
        <ChevronLeft size={18} />
      </button>
      <button className="icon-button emphasis" type="button" onClick={() => onPlayingChange((value) => !value)} disabled={frames.length <= 1} title="Play trace">
        {playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <button
        className="icon-button"
        type="button"
        onClick={() => onFrameIndexChange((index) => Math.min(frames.length - 1, index + 1))}
        disabled={!frames.length || frameIndex >= frames.length - 1}
        title="Next frame"
      >
        <ChevronRight size={18} />
      </button>
      <input
        aria-label="Trace progress"
        className="timeline-slider"
        max={Math.max(frames.length - 1, 0)}
        min={0}
        onChange={(event) => onFrameIndexChange(Number(event.target.value))}
        type="range"
        value={frameIndex}
      />
      <span className="speed-label">{currentSpeed.label}</span>
      <div className="speed-picker" role="group" aria-label="Playback speed">
        {speedOptions.map((option, index) => (
          <button className={index === speedIndex ? "is-selected" : ""} key={option.label} onClick={() => onSpeedIndexChange(index)} type="button">
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ToolbarIcon({
  active,
  children,
  label,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button className={`toolbar-icon ${active ? "is-active" : ""}`} type="button" onClick={onClick} title={label} aria-label={label}>
      {children}
      <span>{label}</span>
    </button>
  );
}

function ProblemDrawer({
  filteredProblems,
  onClose,
  onProblemQueryChange,
  onSelectProblem,
  onUseUniversal,
  problem,
  problemQuery,
}: {
  filteredProblems: ProblemDefinition[];
  onClose: () => void;
  onProblemQueryChange: (value: string) => void;
  onSelectProblem: (problem: ProblemDefinition) => void;
  onUseUniversal: () => void;
  problem: ProblemDefinition;
  problemQuery: string;
}) {
  return (
    <>
      <button aria-label="Close problems drawer" className="drawer-scrim" type="button" onClick={onClose} />
      <aside className="problem-drawer" aria-label="Problem catalog">
        <div className="drawer-header">
          <div>
            <span className="eyebrow">Problems</span>
            <h2>Catalog</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>
        <label className="drawer-search">
          <Search size={16} />
          <input
            autoFocus
            aria-label="Search catalog"
            onChange={(event) => onProblemQueryChange(event.target.value)}
            placeholder="Search by title, number, pattern"
            value={problemQuery}
          />
        </label>
        <div className="catalog-meta">
          <span>{filteredProblems.length} matched</span>
          <span>39 supported flows</span>
        </div>
        <div className="problem-list studio-problem-list">
          {filteredProblems.map((item) => (
            <button
              className={`problem-button studio-problem-button ${item.id === problem.id ? "is-selected" : ""}`}
              key={item.id}
              onClick={() => onSelectProblem(item)}
              type="button"
            >
              <span>
                <strong>{getProblemTitle(item)}</strong>
                <small>{item.pattern}</small>
              </span>
              <em className={item.difficulty.toLowerCase()}>{item.difficulty}</em>
            </button>
          ))}
          {filteredProblems.length === 0 ? (
            <div className="empty-results">
              <Layers3 size={22} />
              <strong>No catalog match</strong>
              <p>Use Universal Sandbox to visualize a custom prompt with your own test case and debug frames.</p>
              <button className="primary-button" type="button" onClick={onUseUniversal}>
                Use Universal Sandbox
              </button>
            </div>
          ) : null}
        </div>
      </aside>
    </>
  );
}

function WorkspaceDrawer({
  activeDrawer,
  code,
  currentLanguage,
  expectedError,
  expectedText,
  expectedValue,
  frame,
  inputError,
  inputText,
  languageOptions,
  onClose,
  onCodeChange,
  onDrawerChange,
  onExpectedTextChange,
  onInputTextChange,
  onLanguageChange,
  runResult,
}: {
  activeDrawer: Exclude<Drawer, "problems" | null>;
  code: string;
  currentLanguage: Language;
  expectedError: string;
  expectedText: string;
  expectedValue: unknown;
  frame: TraceFrame | null;
  inputError: string;
  inputText: string;
  languageOptions: Array<{ id: Language; label: string; runtime: string }>;
  onClose: () => void;
  onCodeChange: (value: string) => void;
  onDrawerChange: (drawer: Drawer) => void;
  onExpectedTextChange: (value: string) => void;
  onInputTextChange: (value: string) => void;
  onLanguageChange: (language: Language) => void;
  runResult: RunResult | null;
}) {
  const title = activeDrawer === "code" ? "Code" : activeDrawer === "case" ? "Test Case" : "Details";

  return (
    <>
      <button aria-label="Close workspace drawer" className="drawer-scrim workspace-scrim" type="button" onClick={onClose} />
      <aside className="workspace-drawer" aria-label={`${title} drawer`}>
        <div className="drawer-header">
          <div>
            <span className="eyebrow">Workspace</span>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>
        <div className="drawer-tabs" role="tablist" aria-label="Workspace drawers">
          <button className={activeDrawer === "code" ? "is-selected" : ""} type="button" onClick={() => onDrawerChange("code")}>
            Code
          </button>
          <button className={activeDrawer === "case" ? "is-selected" : ""} type="button" onClick={() => onDrawerChange("case")}>
            Test Case
          </button>
          <button className={activeDrawer === "details" ? "is-selected" : ""} type="button" onClick={() => onDrawerChange("details")}>
            Details
          </button>
        </div>
        <div className="drawer-body">
          {activeDrawer === "code" ? (
            <CodeDrawer
              code={code}
              currentLanguage={currentLanguage}
              frame={frame}
              languageOptions={languageOptions}
              onCodeChange={onCodeChange}
              onLanguageChange={onLanguageChange}
            />
          ) : null}
          {activeDrawer === "case" ? (
            <CaseDrawer
              expectedError={expectedError}
              expectedText={expectedText}
              inputError={inputError}
              inputText={inputText}
              onExpectedTextChange={onExpectedTextChange}
              onInputTextChange={onInputTextChange}
            />
          ) : null}
          {activeDrawer === "details" ? <DetailsDrawer expectedValue={expectedValue} frame={frame} runResult={runResult} /> : null}
        </div>
      </aside>
    </>
  );
}

function CodeDrawer({
  code,
  currentLanguage,
  frame,
  languageOptions,
  onCodeChange,
  onLanguageChange,
}: {
  code: string;
  currentLanguage: Language;
  frame: TraceFrame | null;
  languageOptions: Array<{ id: Language; label: string; runtime: string }>;
  onCodeChange: (value: string) => void;
  onLanguageChange: (language: Language) => void;
}) {
  return (
    <div className="drawer-section code-drawer-section">
      <div className="language-tabs">
        {languageOptions.map((option) => (
          <button className={option.id === currentLanguage ? "is-selected" : ""} key={option.id} type="button" onClick={() => onLanguageChange(option.id)}>
            <strong>{option.label}</strong>
            <span>{option.runtime}</span>
          </button>
        ))}
      </div>
      <div className="drawer-note">
        <strong>Trace tip</strong>
        <span>For the richest answer animation, emit frames with <code>debug.frame(line, title, note, view, variables)</code>.</span>
      </div>
      <textarea
        aria-label="Solution code"
        className="code-editor studio-code-editor"
        onChange={(event) => onCodeChange(event.target.value)}
        spellCheck={false}
        value={code}
      />
      <div className="trace-lines">
        <span className="line-pill">Current line {frame?.line ?? "not running"}</span>
        {frame?.line ? <CodeLine code={code} line={frame.line} /> : null}
      </div>
    </div>
  );
}

function CaseDrawer({
  expectedError,
  expectedText,
  inputError,
  inputText,
  onExpectedTextChange,
  onInputTextChange,
}: {
  expectedError: string;
  expectedText: string;
  inputError: string;
  inputText: string;
  onExpectedTextChange: (value: string) => void;
  onInputTextChange: (value: string) => void;
}) {
  return (
    <div className="drawer-section case-drawer-section">
      <label className="editor-label" htmlFor="test-input">
        Input JSON
      </label>
      <textarea
        aria-label="Test input JSON"
        className="input-editor studio-input-editor"
        id="test-input"
        onChange={(event) => onInputTextChange(event.target.value)}
        spellCheck={false}
        value={inputText}
      />
      {inputError ? <div className="error-box">Invalid input JSON: {inputError}</div> : null}
      <label className="editor-label" htmlFor="expected-output">
        Expected Output JSON
      </label>
      <textarea
        aria-label="Expected output JSON"
        className="expected-editor studio-expected-editor"
        id="expected-output"
        onChange={(event) => onExpectedTextChange(event.target.value)}
        spellCheck={false}
        value={expectedText}
      />
      {expectedError ? <div className="error-box">Invalid expected JSON: {expectedError}</div> : null}
    </div>
  );
}

function DetailsDrawer({
  expectedValue,
  frame,
  runResult,
}: {
  expectedValue: unknown;
  frame: TraceFrame | null;
  runResult: RunResult | null;
}) {
  return (
    <div className="drawer-section details-drawer-section">
      <div className="detail-summary">
        <div>
          <span>Output</span>
          <strong>{formatInline(runResult?.output)}</strong>
        </div>
        <div>
          <span>Expected</span>
          <strong>{formatInline(expectedValue)}</strong>
        </div>
        <div>
          <span>Runtime</span>
          <strong>{runResult ? `${Math.round(runResult.durationMs)}ms` : "not run"}</strong>
        </div>
      </div>
      {runResult?.error ? <div className="error-box">{runResult.error}</div> : null}
      <StateInspector frame={frame} runResult={runResult} />
    </div>
  );
}

function EmptyStage({ problem }: { problem: ProblemDefinition }) {
  return (
    <div className="empty-stage clean-empty-stage">
      <Layers3 size={34} />
      <strong>Run your code to see the solution trace.</strong>
      <span>{problem.kind === "cache" ? "Cache operations will become animated command cards and data-structure changes." : "The answer pane will explain what your solution changes step by step."}</span>
    </div>
  );
}

function StateInspector({ frame, runResult }: { frame: TraceFrame | null; runResult: RunResult | null }) {
  if (!runResult) {
    return (
      <div className="state-inspector muted-panel">
        <strong>No run yet</strong>
        <span>Run a test case to inspect variables, output, console logs, and raw trace payloads here.</span>
      </div>
    );
  }

  return (
    <div className="state-inspector">
      <StateRow label="Frame" value={frame ? { title: frame.title, note: frame.note, status: frame.status, line: frame.line } : null} />
      <StateRow label="Variables" value={frame?.variables ?? {}} />
      <StateRow label="View" value={frame?.view ?? {}} />
      <StateRow label="Output" value={runResult.output} />
      <StateRow label="Console" value={runResult.stdout.length ? runResult.stdout : ["No console output"]} />
    </div>
  );
}

function StateRow({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="state-row">
      <span>{label}</span>
      <pre>{stringifyValue(value)}</pre>
    </div>
  );
}

function CodeLine({ code, line }: { code: string; line: number }) {
  const lines = code.split("\n");
  const content = lines[Math.max(0, line - 1)] ?? "";
  return (
    <div className="current-code-line">
      <span>{line}</span>
      <code>{content.trim() || "// blank line"}</code>
    </div>
  );
}

function getStarterCode(problem: ProblemDefinition, language: Language) {
  if (language === "javascript") return problem.starterCodeByLanguage?.javascript ?? problem.starterCode;
  return problem.starterCodeByLanguage?.[language] ?? defaultNativeStarter(language);
}

function defaultNativeStarter(language: Exclude<Language, "javascript">) {
  if (language === "cpp") {
    return `string solve(const string& input, Debug& debug) {
  debug.frame(1, "Native input", "C++ starter received the raw JSON test case.", input, "{\\"language\\":\\"cpp\\"}");
  return input;
}`;
  }

  return `class Solution {
  public String solve(String input, Debug debug) {
    debug.frame(1, "Native input", "Java starter received the raw JSON test case.", input, "{\\"language\\":\\"java\\"}");
    return input;
  }
}`;
}

function toEditorJson(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return stringifyValue(value);
  }
}

function safeParseJson(text: string, fallback: unknown) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function formatInline(value: unknown) {
  const text = stringifyValue(value);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text.replace(/\n/g, " ");
}

function getProblemTitle(problem: ProblemDefinition) {
  const number = problemNumbers[problem.id];
  if (!number || problem.title.startsWith(`${number}.`)) return problem.title;
  return `${number}. ${problem.title}`;
}

function getProblemSearchText(problem: ProblemDefinition) {
  return `${problem.id} ${problemNumbers[problem.id] ?? ""} ${problem.title} ${getProblemTitle(problem)} ${problem.pattern} ${problem.difficulty}`.toLowerCase();
}

function describeFrame(frame: TraceFrame | null, problem: ProblemDefinition) {
  if (!frame) {
    return {
      now: "Waiting for a run",
      why: "The answer animation starts after your solution emits or reaches its first trace frame.",
      watch: `This problem is visualized as a ${problem.kind} structure.`,
    };
  }

  const view = frame.view ?? {};
  const variables = frame.variables ?? {};
  const structure = describeStructure(view, variables, problem);

  return {
    now: frame.title,
    why: frame.note || "This frame marks the next observable decision made by the solution.",
    watch: structure,
  };
}

function describeStructure(view: Record<string, unknown>, variables: Record<string, unknown>, problem: ProblemDefinition) {
  if (problem.kind === "cache") {
    const operation = "operation" in view ? String(view.operation) : "cache step";
    const outputs = Array.isArray(view.outputs) ? view.outputs.length : 0;
    return `${operation} updates cache entries, recency/frequency, and ${outputs} output slot${outputs === 1 ? "" : "s"}.`;
  }

  if (Array.isArray(view.activeIndexes)) {
    return `Active index label(s): ${view.activeIndexes.join(", ")}. Watch pointer movement and stored result markers.`;
  }

  if (Array.isArray(view.stack)) {
    return `Stack/window now has ${view.stack.length} item${view.stack.length === 1 ? "" : "s"}.`;
  }

  if (Array.isArray(view.grid)) {
    return `Grid view highlights the active cell, visited cells, and any frontier labels.`;
  }

  if (Array.isArray(view.queue)) {
    return `Queue length is ${view.queue.length}; traversal order and visited nodes are the main state.`;
  }

  if (variables && Object.keys(variables).length > 0) {
    return `Variables changed: ${Object.keys(variables).slice(0, 4).join(", ")}.`;
  }

  return `The ${problem.kind} visualizer shows the named state emitted by this frame.`;
}
