import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import type { ProblemDefinition, ProblemKind, TraceFrame } from "../types";
import { stringifyValue } from "../lib/format";

type VisualizerProps = {
  frame: TraceFrame;
};

type ProblemVisualizerProps = {
  problem: ProblemDefinition;
  input: unknown;
  frame: TraceFrame | null;
};

type ResolvedKind = Exclude<ProblemKind, "auto"> | "generic";

export function ProblemVisualizer({ problem, input, frame }: ProblemVisualizerProps) {
  const source = asRecord(input);
  const activeIndexes = new Set(asNumberArray(frame?.view?.activeIndexes));
  const activePoint = asPoint(frame?.view?.active);
  const activeNode = frame?.view?.activeNode ?? frame?.view?.activeIndex;
  const step = asNumber(frame?.view?.step);

  if (Array.isArray(source.operations) && Array.isArray(source.arguments)) {
    return <OperationProblemView operations={source.operations} args={source.arguments} activeStep={step ?? 0} title={problem.title} />;
  }

  const stringInput = typeof source.s === "string" ? source.s : typeof source.word === "string" ? source.word : "";
  if (stringInput) {
    return <StringProblemView value={stringInput} activeIndex={asNumber(frame?.view?.index)} target={source.t ?? source.k ?? source.numRows} />;
  }

  const arrayInput = asFlatArray(source.nums).length
    ? asFlatArray(source.nums)
    : asFlatArray(source.height).length
      ? asFlatArray(source.height)
      : asFlatArray(source.rains).length
        ? asFlatArray(source.rains)
        : [];
  if (arrayInput.length) {
    return <ArrayProblemView values={arrayInput} activeIndexes={activeIndexes} target={source.target ?? source.amount ?? source.h ?? source.k} />;
  }

  const gridInput = asGrid(source.grid).length ? asGrid(source.grid) : asGrid(source.matrix);
  if (gridInput.length) {
    return <GridProblemView grid={gridInput} active={activePoint} label={source.k !== undefined ? `k = ${formatInline(source.k)}` : undefined} />;
  }

  const treeInput = asNullableArray(source.tree).length ? asNullableArray(source.tree) : asNullableArray(source.root);
  if (treeInput.length) {
    return <TreeProblemView tree={treeInput} activeIndex={asNumber(activeNode)} />;
  }

  const graph = asGraph(source);
  if (graph.nodes.length) {
    return <GraphProblemView graph={graph} activeNode={activeNode} />;
  }

  return <ProblemObjectView input={source} />;
}

export function Visualizer({ frame }: VisualizerProps) {
  const kind = frame.kind === "auto" ? inferKind(frame.view) : frame.kind;

  if (kind === "array") return <ArrayVisualizer frame={frame} />;
  if (kind === "stack") return <StackVisualizer frame={frame} />;
  if (kind === "grid") return <GridVisualizer frame={frame} />;
  if (kind === "intervals") return <IntervalVisualizer frame={frame} />;
  if (kind === "tree") return <TreeVisualizer frame={frame} />;
  if (kind === "graph") return <GraphVisualizer frame={frame} />;
  if (kind === "cache") return <CacheVisualizer frame={frame} />;
  return <AutoDashboard frame={frame} />;
}

function OperationProblemView({
  operations,
  args,
  activeStep,
  title,
}: {
  operations: unknown[];
  args: unknown[];
  activeStep: number;
  title: string;
}) {
  return (
    <div className="problem-story">
      <div className="story-banner">
        <strong>{title}</strong>
        <span>Follow each command in order. The highlighted command is the one your solution is currently handling.</span>
      </div>
      <div className="operation-rail">
        {operations.map((op, index) => {
          const isActive = index === activeStep;
          const isDone = index < activeStep;
          return (
            <motion.div
              animate={{ scale: isActive ? 1.03 : 1, opacity: isDone ? 0.64 : 1 }}
              className={`operation-card ${isActive ? "is-active" : ""} ${isDone ? "is-done" : ""}`}
              initial={{ opacity: 0, y: 10 }}
              key={`${String(op)}-${index}`}
              layout
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
            >
              <span>step {index}</span>
              <strong>{String(op)}</strong>
              <code>{formatInline(args[index])}</code>
              {isActive ? <em>now</em> : null}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function ArrayProblemView({ values, activeIndexes, target }: { values: unknown[]; activeIndexes: Set<number>; target: unknown }) {
  return (
    <div className="problem-story">
      <div className="story-banner">
        <strong>Question input</strong>
        <span>{target !== undefined ? `Goal / target: ${formatInline(target)}` : "Watch the highlighted positions move through the input."}</span>
      </div>
      <motion.div className="story-array" layout>
        {values.map((value, index) => (
          <motion.div
            animate={{ scale: activeIndexes.has(index) ? 1.1 : 1, y: activeIndexes.has(index) ? -7 : 0 }}
            className={`story-array-cell ${activeIndexes.has(index) ? "is-active" : ""}`}
            key={`${index}-${formatInline(value)}`}
            layout
          >
            <span>index {index}</span>
            <strong>{formatInline(value)}</strong>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

function StringProblemView({ value, activeIndex, target }: { value: string; activeIndex?: number; target: unknown }) {
  return (
    <div className="problem-story">
      <div className="story-banner">
        <strong>String input</strong>
        <span>{target !== undefined ? `Constraint / target: ${formatInline(target)}` : "The highlighted character is the current cursor."}</span>
      </div>
      <motion.div className="story-string" layout>
        {value.split("").map((char, index) => (
          <motion.div
            animate={{ scale: index === activeIndex ? 1.12 : 1, y: index === activeIndex ? -8 : 0 }}
            className={`story-token ${index === activeIndex ? "is-active" : ""} ${activeIndex !== undefined && index < activeIndex ? "is-past" : ""}`}
            key={`${char}-${index}`}
            layout
          >
            <span>{index}</span>
            <strong>{char}</strong>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

function GridProblemView({ grid, active, label }: { grid: string[][]; active: number[] | null; label?: string }) {
  return (
    <div className="problem-story">
      <div className="story-banner">
        <strong>Grid input</strong>
        <span>{label ?? "Highlighted cell is where the traversal is looking."}</span>
      </div>
      <div className="story-grid" style={{ gridTemplateColumns: `repeat(${grid[0]?.length ?? 1}, minmax(34px, 1fr))` }}>
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <motion.div
              animate={{ scale: active?.[0] === r && active?.[1] === c ? 1.08 : 1 }}
              className={`story-grid-cell ${active?.[0] === r && active?.[1] === c ? "is-active" : ""}`}
              key={`${r}-${c}-${cell}`}
              layout
            >
              <strong>{cell}</strong>
              <span>
                {r},{c}
              </span>
            </motion.div>
          )),
        )}
      </div>
    </div>
  );
}

function TreeProblemView({ tree, activeIndex }: { tree: unknown[]; activeIndex?: number }) {
  const nodes = tree
    .map((value, index) => ({ value, index, depth: Math.floor(Math.log2(index + 1)) }))
    .filter((node) => node.value !== null && node.value !== undefined);
  const width = 520;
  const height = Math.max(220, (Math.max(...nodes.map((node) => node.depth), 0) + 1) * 78);
  const positions = new Map<number, { x: number; y: number }>();

  nodes.forEach((node) => {
    const first = 2 ** node.depth - 1;
    const slot = node.index - first;
    const slots = 2 ** node.depth;
    positions.set(node.index, { x: ((slot + 0.5) / slots) * width, y: 40 + node.depth * 70 });
  });

  return (
    <div className="problem-story">
      <div className="story-banner">
        <strong>Tree input</strong>
        <span>The active node follows the traversal performed by your solution.</span>
      </div>
      <svg className="story-tree" viewBox={`0 0 ${width} ${height}`}>
        {nodes.map((node) => {
          const from = positions.get(node.index);
          const left = positions.get(node.index * 2 + 1);
          const right = positions.get(node.index * 2 + 2);
          return (
            <g key={`story-edge-${node.index}`}>
              {from && left ? <line className="story-edge" x1={from.x} y1={from.y} x2={left.x} y2={left.y} /> : null}
              {from && right ? <line className="story-edge" x1={from.x} y1={from.y} x2={right.x} y2={right.y} /> : null}
            </g>
          );
        })}
        {nodes.map((node) => {
          const pos = positions.get(node.index);
          if (!pos) return null;
          return (
            <motion.g
              animate={{ scale: node.index === activeIndex ? 1.12 : 1 }}
              className={`story-node ${node.index === activeIndex ? "is-active" : ""}`}
              key={node.index}
              style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
            >
              <circle cx={pos.x} cy={pos.y} r="22" />
              <text x={pos.x} y={pos.y + 5} textAnchor="middle">
                {String(node.value)}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

function GraphProblemView({
  graph,
  activeNode,
}: {
  graph: { nodes: { id: string; label: string }[]; edges: string[][] };
  activeNode: unknown;
}) {
  const width = 520;
  const height = 300;
  const radius = 105;
  const positions = new Map<string, { x: number; y: number }>();

  graph.nodes.forEach((node, index) => {
    const angle = (Math.PI * 2 * index) / Math.max(graph.nodes.length, 1) - Math.PI / 2;
    positions.set(node.id, { x: width / 2 + Math.cos(angle) * radius, y: height / 2 + Math.sin(angle) * radius });
  });

  return (
    <div className="problem-story">
      <div className="story-banner">
        <strong>Graph input</strong>
        <span>The active node is where the search is currently expanding.</span>
      </div>
      <svg className="story-graph" viewBox={`0 0 ${width} ${height}`}>
        {graph.edges.map(([from, to], index) => {
          const a = positions.get(from);
          const b = positions.get(to);
          return a && b ? <line className="story-edge" key={`${from}-${to}-${index}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} /> : null;
        })}
        {graph.nodes.map((node) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          return (
            <motion.g
              animate={{ scale: String(activeNode) === node.id ? 1.14 : 1 }}
              className={`story-node ${String(activeNode) === node.id ? "is-active" : ""}`}
              key={node.id}
              style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
            >
              <circle cx={pos.x} cy={pos.y} r="23" />
              <text x={pos.x} y={pos.y + 5} textAnchor="middle">
                {node.label}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

function ProblemObjectView({ input }: { input: Record<string, unknown> }) {
  return (
    <div className="problem-story">
      <div className="story-banner">
        <strong>Problem input</strong>
        <span>This question uses structured input. Add debug frames to tell the answer pane which data structure to animate.</span>
      </div>
      <pre className="generic-view">{stringifyValue(input)}</pre>
    </div>
  );
}

function ArrayVisualizer({ frame }: VisualizerProps) {
  const values = asFlatArray(frame.view.nums).length ? asFlatArray(frame.view.nums) : findFirstFlatArray(frame.view);
  const target = asNumber(frame.view.target);
  const active = new Set(asNumberArray(frame.view.activeIndexes));
  const result = new Set(asNumberArray(frame.view.result));
  const seenEntries = asEntries(frame.view.seenEntries);

  if (!values.length) return <AutoDashboard frame={frame} />;

  return (
    <div className="visual-stack">
      <StepCallout frame={frame} />
      <motion.div className="array-row" aria-label="array values" layout>
        <AnimatePresence mode="popLayout">
          {values.map((value, index) => (
            <motion.div
              animate={{ opacity: 1, scale: active.has(index) || result.has(index) ? 1.06 : 1, y: active.has(index) ? -8 : 0 }}
              className={`array-cell ${active.has(index) ? "is-active" : ""} ${result.has(index) ? "is-result" : ""}`}
              exit={{ opacity: 0, scale: 0.88 }}
              initial={{ opacity: 0, scale: 0.88, y: 12 }}
              key={`${index}-${stringifyValue(value)}`}
              layout
              transition={{ type: "spring", stiffness: 360, damping: 26 }}
            >
              <span className="array-index">{index}</span>
              <strong>{formatInline(value)}</strong>
              {active.has(index) ? <em>checking</em> : null}
              {result.has(index) ? <em>answer</em> : null}
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      <div className="mini-grid two-cols">
        {target !== undefined ? <Metric label="Target" value={target} /> : null}
        {frame.view.complement !== undefined ? <Metric label="Complement" value={formatInline(frame.view.complement)} /> : null}
        {frame.output !== undefined ? <Metric label="Output" value={formatInline(frame.output)} /> : null}
      </div>

      <DataLane label="Seen">
        {seenEntries.length ? (
          seenEntries.map(([value, index]) => (
            <motion.span className="state-chip" key={`${String(value)}-${String(index)}`} layout>
              {String(value)} {"->"} {String(index)}
            </motion.span>
          ))
        ) : (
          <span className="muted">empty</span>
        )}
      </DataLane>
    </div>
  );
}

function StackVisualizer({ frame }: VisualizerProps) {
  const chars = asStringArray(frame.view.chars);
  const index = asNumber(frame.view.index) ?? -1;
  const stack = asStringArray(frame.view.stack);
  const valid = frame.view.valid === undefined ? true : Boolean(frame.view.valid);

  return (
    <div className="stack-stage">
      <StepCallout frame={frame} />
      <motion.div className="token-row" layout>
        {chars.map((char, charIndex) => (
          <motion.div
            animate={{ scale: charIndex === index ? 1.08 : 1, opacity: charIndex < index ? 0.52 : 1 }}
            className={`token ${charIndex === index ? "is-active" : ""} ${charIndex < index ? "is-past" : ""}`}
            initial={{ opacity: 0, y: 10 }}
            key={charIndex}
            layout
          >
            <span>{char}</span>
            <small>{charIndex}</small>
          </motion.div>
        ))}
      </motion.div>
      <div className="stack-body">
        <motion.div className="stack-column" layout>
          <AnimatePresence initial={false}>
            {stack.length ? (
              [...stack].reverse().map((item, reversedIndex) => (
                <motion.div
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  className="stack-item"
                  exit={{ opacity: 0, x: 28, scale: 0.88 }}
                  initial={{ opacity: 0, x: -28, scale: 0.88 }}
                  key={`${item}-${stack.length - reversedIndex}`}
                  layout
                >
                  {item}
                </motion.div>
              ))
            ) : (
              <motion.div className="stack-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                empty
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        <motion.div animate={{ scale: valid ? 1 : 1.08 }} className={`status-orb ${valid ? "ok" : "bad"}`}>
          {valid ? "valid" : "invalid"}
        </motion.div>
      </div>
    </div>
  );
}

function GridVisualizer({ frame }: VisualizerProps) {
  const grid = asGrid(frame.view.grid).length ? asGrid(frame.view.grid) : asGrid(findFirstMatrix(frame.view));
  const visited = asBooleanGrid(frame.view.visited, grid.length, grid[0]?.length ?? 0);
  const active = asPoint(frame.view.active);
  const frontier = new Set(asPointArray(frame.view.frontier).map(pointKey));
  const islandCount = asNumber(frame.view.islandCount);

  if (!grid.length) return <AutoDashboard frame={frame} />;

  return (
    <div className="grid-stage">
      <StepCallout frame={frame} />
      <motion.div className="grid-board" style={{ gridTemplateColumns: `repeat(${grid[0]?.length ?? 1}, minmax(36px, 1fr))` }} layout>
        {grid.map((row, r) =>
          row.map((value, c) => {
            const isLand = value === "1" || value.toLowerCase() === "true";
            const isVisited = visited[r]?.[c];
            const isActive = active?.[0] === r && active?.[1] === c;
            const isFrontier = frontier.has(pointKey([r, c]));
            return (
              <motion.div
                animate={{ scale: isActive ? 1.08 : 1, opacity: 1 }}
                className={`grid-cell ${isLand ? "land" : "water"} ${isVisited ? "visited" : ""} ${isActive ? "is-active" : ""} ${
                  isFrontier ? "frontier" : ""
                }`}
                initial={{ scale: 0.82, opacity: 0 }}
                key={`${r}-${c}-${value}`}
                layout
                transition={{ type: "spring", stiffness: 330, damping: 24 }}
              >
                <span>{value}</span>
                <small>
                  {r},{c}
                </small>
              </motion.div>
            );
          }),
        )}
      </motion.div>
      {islandCount !== undefined ? <Metric label="Islands" value={islandCount} /> : null}
    </div>
  );
}

function IntervalVisualizer({ frame }: VisualizerProps) {
  const intervals = asIntervals(frame.view.intervals).length ? asIntervals(frame.view.intervals) : asIntervals(findFirstMatrix(frame.view));
  const merged = asIntervals(frame.view.merged);
  const activeIndex = asNumber(frame.view.activeIndex);
  const all = [...intervals, ...merged];
  const min = Math.min(...all.map((interval) => interval[0]), 0);
  const max = Math.max(...all.map((interval) => interval[1]), 1);

  if (!intervals.length && !merged.length) return <AutoDashboard frame={frame} />;

  return (
    <div className="interval-stage">
      <StepCallout frame={frame} />
      <IntervalLane label="Input" intervals={intervals} min={min} max={max} activeIndex={activeIndex ?? -1} />
      <IntervalLane label="Merged" intervals={merged} min={min} max={max} activeIndex={merged.length - 1} merged />
    </div>
  );
}

function IntervalLane({
  label,
  intervals,
  min,
  max,
  activeIndex,
  merged = false,
}: {
  label: string;
  intervals: number[][];
  min: number;
  max: number;
  activeIndex: number;
  merged?: boolean;
}) {
  const span = Math.max(max - min, 1);
  return (
    <div className="interval-lane">
      <span className="lane-label">{label}</span>
      <div className="timeline">
        <AnimatePresence>
          {intervals.map(([start, end], index) => {
            const left = ((start - min) / span) * 100;
            const width = Math.max(((end - start) / span) * 100, 4);
            return (
              <motion.div
                animate={{ opacity: 1, scaleX: 1 }}
                className={`interval-bar ${index === activeIndex ? "is-active" : ""} ${merged ? "merged" : ""}`}
                exit={{ opacity: 0, scaleX: 0.4 }}
                initial={{ opacity: 0, scaleX: 0.4 }}
                key={`${start}-${end}-${index}`}
                layout
                style={{ left: `${left}%`, width: `${width}%`, top: `${12 + index * 34}px` }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
              >
                [{start}, {end}]
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

function TreeVisualizer({ frame }: VisualizerProps) {
  const tree = asNullableArray(frame.view.tree).length ? asNullableArray(frame.view.tree) : asNullableArray(frame.view.root);
  const queue = new Set(asNumberArray(frame.view.queue));
  const children = new Set(asNumberArray(frame.view.children));
  const activeIndex = asNumber(frame.view.activeIndex);
  const levels = Array.isArray(frame.view.levels) ? (frame.view.levels as unknown[][]) : [];
  const nodes = tree
    .map((value, index) => ({ value, index, depth: Math.floor(Math.log2(index + 1)) }))
    .filter((node) => node.value !== null && node.value !== undefined);

  if (!nodes.length) return <AutoDashboard frame={frame} />;

  const maxDepth = Math.max(...nodes.map((node) => node.depth), 0);
  const width = 860;
  const height = Math.max(260, (maxDepth + 1) * 90);
  const positions = new Map<number, { x: number; y: number }>();

  nodes.forEach((node) => {
    const firstIndexAtDepth = 2 ** node.depth - 1;
    const slot = node.index - firstIndexAtDepth;
    const slots = 2 ** node.depth;
    positions.set(node.index, {
      x: ((slot + 0.5) / slots) * width,
      y: 46 + node.depth * 82,
    });
  });

  return (
    <div className="tree-stage">
      <StepCallout frame={frame} />
      <svg className="tree-canvas" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="binary tree">
        {nodes.map((node) => {
          const from = positions.get(node.index);
          const left = positions.get(node.index * 2 + 1);
          const right = positions.get(node.index * 2 + 2);
          return (
            <g key={`edges-${node.index}`}>
              {from && left ? <line className="tree-edge" x1={from.x} y1={from.y} x2={left.x} y2={left.y} /> : null}
              {from && right ? <line className="tree-edge" x1={from.x} y1={from.y} x2={right.x} y2={right.y} /> : null}
            </g>
          );
        })}
        {nodes.map((node) => {
          const pos = positions.get(node.index);
          if (!pos) return null;
          const active = node.index === activeIndex;
          return (
            <motion.g
              animate={{ scale: active ? 1.1 : 1 }}
              className={`tree-node ${active ? "is-active" : ""} ${queue.has(node.index) ? "queued" : ""} ${children.has(node.index) ? "child" : ""}`}
              key={node.index}
              style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
            >
              <circle cx={pos.x} cy={pos.y} r="24" />
              <text x={pos.x} y={pos.y + 5} textAnchor="middle">
                {String(node.value)}
              </text>
            </motion.g>
          );
        })}
      </svg>
      <div className="tree-meta">
        <DataLane label="Queue">{asNumberArray(frame.view.queue).map((item) => <span className="state-chip" key={item}>{item}</span>)}</DataLane>
        <DataLane label="Levels">{levels.map((level, index) => <span className="state-chip" key={index}>[{level.join(", ")}]</span>)}</DataLane>
      </div>
    </div>
  );
}

function GraphVisualizer({ frame }: VisualizerProps) {
  const graph = asGraph(frame.view);
  const activeNode = frame.view.activeNode ?? frame.view.active;
  const queue = new Set(asFlatArray(frame.view.queue).map(String));
  const visited = new Set(asFlatArray(frame.view.visited).map(String));

  if (!graph.nodes.length) return <AutoDashboard frame={frame} />;

  const width = 820;
  const height = 390;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.34;
  const positions = new Map<string, { x: number; y: number }>();

  graph.nodes.forEach((node, index) => {
    const angle = (Math.PI * 2 * index) / graph.nodes.length - Math.PI / 2;
    positions.set(node.id, {
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
    });
  });

  return (
    <div className="graph-stage">
      <StepCallout frame={frame} />
      <svg className="graph-canvas" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="graph">
        {graph.edges.map(([from, to], index) => {
          const a = positions.get(from);
          const b = positions.get(to);
          if (!a || !b) return null;
          return <line className="graph-edge" key={`${from}-${to}-${index}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
        })}
        {graph.nodes.map((node) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          const active = String(activeNode) === node.id;
          return (
            <motion.g
              animate={{ scale: active ? 1.14 : 1 }}
              className={`graph-node ${active ? "is-active" : ""} ${queue.has(node.id) ? "queued" : ""} ${visited.has(node.id) ? "visited" : ""}`}
              key={node.id}
              style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
            >
              <circle cx={pos.x} cy={pos.y} r="27" />
              <text x={pos.x} y={pos.y + 5} textAnchor="middle">
                {node.label}
              </text>
            </motion.g>
          );
        })}
      </svg>
      <DataLane label="Traversal">
        {queue.size ? <span className="state-chip">queue: {[...queue].join(", ")}</span> : null}
        {visited.size ? <span className="state-chip">visited: {[...visited].join(", ")}</span> : null}
      </DataLane>
    </div>
  );
}

function CacheVisualizer({ frame }: VisualizerProps) {
  const entries = asCacheEntries(frame.view.cacheEntries);
  const buckets = asFreqBuckets(frame.view.freqBuckets);
  const order = asFlatArray(frame.view.order);
  const activeKey = frame.view.activeKey ?? (Array.isArray(frame.view.args) ? frame.view.args[0] : undefined);
  const evicted = asEvicted(frame.view.evicted);
  const outputs = asFlatArray(frame.view.outputs);
  const cacheType = String(frame.view.cacheType ?? "Cache");
  const operation = String(frame.view.operation ?? "operation");

  if (!entries.length && !buckets.length) return <AutoDashboard frame={frame} />;

  return (
    <div className="cache-stage">
      <StepCallout frame={frame} />
      <div className="cache-summary">
        <Metric label="Type" value={cacheType} />
        <Metric label="Operation" value={`${operation}${Array.isArray(frame.view.args) ? ` ${formatInline(frame.view.args)}` : ""}`} />
        <Metric label="Capacity" value={formatInline(frame.view.capacity)} />
        {frame.view.minFreq !== undefined ? <Metric label="Min freq" value={formatInline(frame.view.minFreq)} /> : null}
        {frame.view.result !== undefined ? <Metric label="Result" value={formatInline(frame.view.result)} /> : null}
      </div>

      {evicted ? (
        <motion.div className="eviction-banner" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          Evicted key {String(evicted.key)} value {formatInline(evicted.value)}
          {evicted.freq !== undefined ? ` at freq ${String(evicted.freq)}` : ""}
        </motion.div>
      ) : null}

      <motion.div className="cache-entry-grid" layout>
        <AnimatePresence mode="popLayout">
          {entries.map((entry) => {
            const active = String(activeKey) === String(entry.key);
            const evictedEntry = evicted && String(evicted.key) === String(entry.key);
            return (
              <motion.div
                animate={{ opacity: 1, scale: active ? 1.04 : 1, y: active ? -5 : 0 }}
                className={`cache-card ${active ? "is-active" : ""} ${evictedEntry ? "is-evicted" : ""}`}
                exit={{ opacity: 0, scale: 0.84, rotate: -2 }}
                initial={{ opacity: 0, scale: 0.88, y: 12 }}
                key={String(entry.key)}
                layout
                transition={{ type: "spring", stiffness: 330, damping: 25 }}
              >
                <span className="cache-key">cache key {String(entry.key)}</span>
                <div className="cache-value-block">
                  <span>value</span>
                  <strong>{formatInline(entry.value)}</strong>
                </div>
                <div className="cache-meta">
                  {entry.freq !== null && entry.freq !== undefined ? <span>freq {String(entry.freq)}</span> : null}
                  {entry.recency !== undefined ? <span>recency {String(entry.recency)}</span> : null}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {buckets.length ? (
        <div className="freq-buckets">
          {buckets.map((bucket) => (
            <motion.div className="freq-bucket" key={String(bucket.freq)} layout>
              <span className="lane-label">freq {String(bucket.freq)}</span>
              <div className="chip-row">
                {bucket.keys.map((key) => (
                  <motion.span className={`state-chip ${String(activeKey) === String(key) ? "is-hot" : ""}`} key={String(key)} layout>
                    key {String(key)}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <DataLane label="LRU order">
          {order.length ? order.map((key, index) => <span className="state-chip" key={`${String(key)}-${index}`}>{index === 0 ? "LRU " : index === order.length - 1 ? "MRU " : ""}{String(key)}</span>) : <span className="muted">empty</span>}
        </DataLane>
      )}

      <DataLane label="Outputs">
        {outputs.map((value, index) => (
          <span className="state-chip" key={`${index}-${formatInline(value)}`}>
            {index}: {formatInline(value)}
          </span>
        ))}
      </DataLane>
    </div>
  );
}

function AutoDashboard({ frame }: VisualizerProps) {
  const entries = Object.entries(frame.view);
  const scalars = entries.filter(([, value]) => isScalar(value));
  const arrays = entries.filter(([, value]) => isFlatArray(value));
  const matrices = entries.filter(([, value]) => isMatrix(value));
  const objects = entries.filter(([, value]) => value && typeof value === "object" && !Array.isArray(value));

  return (
    <div className="auto-dashboard">
      <StepCallout frame={frame} />
      {matrices.map(([key, value]) => (
        <AutoCard title={key} key={key}>
          <MiniMatrix value={value as unknown[][]} />
        </AutoCard>
      ))}
      {arrays.map(([key, value]) => (
        <AutoCard title={key} key={key}>
          <DataStrip values={value as unknown[]} />
        </AutoCard>
      ))}
      {scalars.length ? (
        <AutoCard title="Scalars">
          <div className="scalar-grid">
            {scalars.map(([key, value]) => (
              <Metric key={key} label={key} value={formatInline(value)} />
            ))}
          </div>
        </AutoCard>
      ) : null}
      {objects.map(([key, value]) => (
        <AutoCard title={key} key={key}>
          <pre className="generic-view">{stringifyValue(value)}</pre>
        </AutoCard>
      ))}
      {!entries.length ? <pre className="generic-view">{stringifyValue(frame.variables ?? {})}</pre> : null}
    </div>
  );
}

function StepCallout({ frame }: { frame: TraceFrame }) {
  return (
    <motion.div className={`step-callout ${frame.status ?? "running"}`} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} layout>
      <span>{frame.status === "success" ? "Good step" : frame.status === "warning" ? "Careful" : frame.status === "error" ? "Problem" : "Current step"}</span>
      <strong>{frame.title}</strong>
      {frame.note ? <p>{frame.note}</p> : null}
    </motion.div>
  );
}

function AutoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section className="auto-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} layout>
      <span className="lane-label">{title}</span>
      {children}
    </motion.section>
  );
}

function MiniMatrix({ value }: { value: unknown[][] }) {
  const cols = Math.max(...value.map((row) => row.length), 1);
  return (
    <div className="mini-matrix" style={{ gridTemplateColumns: `repeat(${cols}, minmax(36px, 1fr))` }}>
      {value.flatMap((row, r) =>
        row.map((cell, c) => (
          <motion.div className="mini-cell" key={`${r}-${c}-${stringifyValue(cell)}`} initial={{ opacity: 0, scale: 0.84 }} animate={{ opacity: 1, scale: 1 }}>
            {formatInline(cell)}
          </motion.div>
        )),
      )}
    </div>
  );
}

function DataStrip({ values }: { values: unknown[] }) {
  return (
    <motion.div className="data-strip" layout>
      {values.map((value, index) => (
        <motion.div className="data-node" key={`${index}-${stringifyValue(value)}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} layout>
          <span>{index}</span>
          <strong>{formatInline(value)}</strong>
        </motion.div>
      ))}
    </motion.div>
  );
}

function DataLane({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="data-lane">
      <span className="lane-label">{label}</span>
      <div className="chip-row">{children}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{String(value)}</strong>
    </div>
  );
}

function inferKind(view: Record<string, unknown>): ResolvedKind {
  if (Array.isArray(view.cacheEntries) || Array.isArray(view.freqBuckets) || view.cacheType) return "cache";
  if (asIntervals(view.intervals).length) return "intervals";
  if (asGrid(view.grid).length) return "grid";
  if (asNullableArray(view.tree).length || asNullableArray(view.root).length) return "tree";
  if (hasGraphFields(view) && asGraph(view).nodes.length) return "graph";
  if (looksLikeIntervals(findFirstMatrix(view))) return "intervals";
  if (isMatrix(findFirstMatrix(view))) return "grid";
  if (Array.isArray(view.stack) || Array.isArray(view.chars)) return "stack";
  if (Array.isArray(view.nums) || findFirstFlatArray(view).length) return "array";
  return "generic";
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : { input: value };
}

function asNumberArray(value: unknown): number[] {
  return Array.isArray(value) ? value.filter((item): item is number => typeof item === "number") : [];
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function asFlatArray(value: unknown): unknown[] {
  return isFlatArray(value) ? value : [];
}

function asEntries(value: unknown): unknown[][] {
  return Array.isArray(value) ? value.filter((item): item is unknown[] => Array.isArray(item) && item.length >= 2) : [];
}

function asGrid(value: unknown): string[][] {
  return Array.isArray(value) && value.every(Array.isArray) ? value.map((row) => row.map(String)) : [];
}

function asBooleanGrid(value: unknown, rows: number, cols: number): boolean[][] {
  if (Array.isArray(value)) return value.map((row) => (Array.isArray(row) ? row.map(Boolean) : []));
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

function asPoint(value: unknown): number[] | null {
  return Array.isArray(value) && typeof value[0] === "number" && typeof value[1] === "number" ? [value[0], value[1]] : null;
}

function asPointArray(value: unknown): number[][] {
  return Array.isArray(value) ? value.map(asPoint).filter((point): point is number[] => Boolean(point)) : [];
}

function pointKey(point: number[]): string {
  return `${point[0]}:${point[1]}`;
}

function asIntervals(value: unknown): number[][] {
  return Array.isArray(value)
    ? value
        .filter((item): item is number[] => Array.isArray(item) && typeof item[0] === "number" && typeof item[1] === "number")
        .map(([start, end]) => [start, end])
    : [];
}

function asNullableArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asGraph(view: Record<string, unknown>): { nodes: { id: string; label: string }[]; edges: string[][] } {
  const adjacency = Array.isArray(view.graph) ? view.graph : Array.isArray(view.adjacencyList) ? view.adjacencyList : null;
  const rawEdges = Array.isArray(view.edges) ? view.edges : [];
  const nodeIds = new Set<string>();
  const edges: string[][] = [];

  if (adjacency?.every(Array.isArray)) {
    adjacency.forEach((neighbors, index) => {
      nodeIds.add(String(index));
      neighbors.forEach((neighbor) => {
        nodeIds.add(String(neighbor));
        edges.push([String(index), String(neighbor)]);
      });
    });
  }

  rawEdges.forEach((edge) => {
    if (Array.isArray(edge) && edge.length >= 2) {
      const from = String(edge[0]);
      const to = String(edge[1]);
      nodeIds.add(from);
      nodeIds.add(to);
      edges.push([from, to]);
    }
  });

  if (Array.isArray(view.nodes)) {
    view.nodes.forEach((node) => nodeIds.add(String(node)));
  }

  return {
    nodes: [...nodeIds].map((id) => ({ id, label: id })),
    edges,
  };
}

function asCacheEntries(value: unknown): Array<{ key: unknown; value: unknown; freq?: unknown; recency?: unknown }> {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    .map((item) => ({
      key: item.key,
      value: item.value,
      freq: item.freq,
      recency: item.recency,
    }));
}

function asFreqBuckets(value: unknown): Array<{ freq: unknown; keys: unknown[] }> {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    .map((item) => ({
      freq: item.freq,
      keys: Array.isArray(item.keys) ? item.keys : [],
    }));
}

function asEvicted(value: unknown): { key: unknown; value?: unknown; freq?: unknown } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  return { key: item.key, value: item.value, freq: item.freq };
}

function hasGraphFields(view: Record<string, unknown>): boolean {
  return Array.isArray(view.graph) || Array.isArray(view.adjacencyList) || Array.isArray(view.edges) || Array.isArray(view.nodes);
}

function findFirstFlatArray(source: Record<string, unknown>): unknown[] {
  const match = Object.values(source).find(isFlatArray);
  return match ? (match as unknown[]) : [];
}

function findFirstMatrix(source: Record<string, unknown>): unknown[][] {
  const match = Object.values(source).find(isMatrix);
  return match ? (match as unknown[][]) : [];
}

function isFlatArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && !value.some(Array.isArray);
}

function isMatrix(value: unknown): value is unknown[][] {
  return Array.isArray(value) && value.length > 0 && value.every(Array.isArray);
}

function looksLikeIntervals(value: unknown[][]): boolean {
  return value.length > 0 && value.every((item) => item.length === 2 && typeof item[0] === "number" && typeof item[1] === "number");
}

function isScalar(value: unknown): boolean {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

function formatInline(value: unknown): string {
  if (value === undefined || value === null) return "-";
  if (Array.isArray(value)) return `[${value.map(formatInline).join(", ")}]`;
  if (typeof value === "object") return stringifyValue(value);
  return String(value);
}
