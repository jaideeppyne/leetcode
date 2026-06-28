# LeetCode Visualiser

A local TypeScript + React app for visual debugging of LeetCode-style solutions.

The UI is built around animated trace snapshots. Every run gets input and output frames automatically, and richer algorithm animation is produced when the solution emits `debug.frame(...)` snapshots.

## Stack

- React + TypeScript + Vite for the local app shell.
- Motion for layout-aware React/SVG animations.
- Browser Web Worker for running pasted solution code away from the UI thread.
- Local Vite runner endpoint for compiling/running C++ and Java with `clang++`, `javac`, and `java`.
- SVG/CSS renderers for arrays, stacks, grids, intervals, trees, graphs, and generic object snapshots.

## Run

```bash
cd /Users/jaideeppyne/Documents/workplace/leetcode
PATH=/Users/jaideeppyne/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/jaideeppyne/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:$PATH pnpm install
PATH=/Users/jaideeppyne/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/jaideeppyne/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:$PATH pnpm dev
```

## Solution Contract

Solutions run in a browser worker and should define:

```js
function solve(input, debug) {
  debug.frame(lineNumber, "Frame title", "What changed", viewObject, variableSnapshot);
  return answer;
}
```

Universal mode accepts any JSON input and expected output. Raw LeetCode logic still runs, but exact semantic animation requires snapshots because arbitrary code does not reveal which variables represent the intended problem picture.

Useful `viewObject` keys:

- Arrays: `nums`, `activeIndexes`, `result`, `target`, `complement`
- Stacks/strings: `chars`, `index`, `stack`, `valid`
- Grids: `grid`, `visited`, `active`, `frontier`
- Intervals: `intervals`, `merged`, `activeIndex`
- Trees: `tree`, `activeIndex`, `queue`, `children`, `levels`
- Graphs: `graph` or `adjacencyList`, `edges`, `activeNode`, `queue`, `visited`

There is also `debug.snapshot(title, viewObject, variableSnapshot)` for quick frames when a line number is not important.

## C++ / Java Native Mode

C++ and Java receive the entire input JSON as a string. They should return a JSON string.

C++:

```cpp
string solve(const string& input, Debug& debug) {
  debug.frame(1, "Frame title", "What changed", input);
  return "null";
}
```

Java:

```java
class Solution {
  public String solve(String input, Debug debug) {
    debug.frame(1, "Frame title", "What changed", input);
    return "null";
  }
}
```

The app currently ships a searchable catalog of the requested LeetCode set, including LRU Cache and LFU Cache with dedicated cache animation.
