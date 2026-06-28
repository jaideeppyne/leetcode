import type { ProblemDefinition } from "../types";
import { extraProblems } from "./extraProblems";

export const problems: ProblemDefinition[] = [
  {
    id: "universal-sandbox",
    title: "Universal Sandbox",
    difficulty: "Medium",
    pattern: "Any problem",
    kind: "auto",
    statement:
      "Paste any LeetCode-style test case and return value. The app always shows input, output, variables, and auto-detected structures; add debug.frame calls for exact algorithm animation.",
    defaultInput: { nums: [1, 4, 6, 8], target: 10 },
    expectedOutput: [1, 2],
    starterCode: `function solve(input, debug) {
  const nums = input.nums;
  const target = input.target;
  const seen = new Map();

  debug.frame(6, "Start", "Universal mode can visualize any snapshots you emit.", {
    nums,
    target,
    activeIndexes: [],
    seenEntries: []
  }, { seen: {} });

  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];

    debug.frame(17, "Probe", \`Check index \${i}, need \${complement}\`, {
      nums,
      target,
      activeIndexes: [i],
      complement,
      seenEntries: Array.from(seen.entries())
    }, { i, complement, seen: Object.fromEntries(seen) });

    if (seen.has(complement)) {
      const answer = [seen.get(complement), i];
      debug.frame(28, "Found", "The returned pair is highlighted.", {
        nums,
        target,
        activeIndexes: answer,
        result: answer,
        seenEntries: Array.from(seen.entries())
      }, { answer }, "success");
      return answer;
    }

    seen.set(nums[i], i);
  }

  return [];
}`,
  },
  {
    id: "lru-cache",
    title: "LRU Cache",
    difficulty: "Medium",
    pattern: "Cache + doubly linked list",
    kind: "cache",
    statement:
      "Run the LeetCode LRUCache operation sequence. The trace shows hits, misses, puts, evictions, and recency order from least-recent to most-recent.",
    defaultInput: {
      operations: ["LRUCache", "put", "put", "get", "put", "get", "put", "get", "get", "get"],
      arguments: [[2], [1, 1], [2, 2], [1], [3, 3], [2], [4, 4], [1], [3], [4]],
    },
    expectedOutput: [null, null, null, 1, null, -1, null, -1, 3, 4],
    starterCode: `function solve(input, debug) {
  const operations = input.operations;
  const args = input.arguments;
  const cache = new Map();
  const outputs = [];
  let capacity = 0;

  function snapshot(step, operation, arg, result, evicted, statusText) {
    return {
      cacheType: "LRU",
      capacity,
      step,
      operation,
      args: arg,
      result,
      evicted,
      statusText,
      order: Array.from(cache.keys()),
      cacheEntries: Array.from(cache.entries()).map(([key, value], index) => ({
        key,
        value,
        freq: null,
        recency: index
      })),
      outputs: [...outputs]
    };
  }

  for (let i = 0; i < operations.length; i++) {
    const operation = operations[i];
    const arg = args[i];

    if (operation === "LRUCache") {
      capacity = arg[0];
      outputs.push(null);
      debug.frame(28, "Initialize LRU", "Capacity is " + capacity + ".", snapshot(i, operation, arg, null, null, "init"), { capacity });
      continue;
    }

    if (operation === "get") {
      const key = arg[0];
      if (!cache.has(key)) {
        outputs.push(-1);
        debug.frame(38, "Cache miss", "Key " + key + " is not present.", snapshot(i, operation, arg, -1, null, "miss"), { key, outputs: [...outputs] }, "warning");
        continue;
      }

      const value = cache.get(key);
      cache.delete(key);
      cache.set(key, value);
      outputs.push(value);
      debug.frame(49, "Cache hit", "Move key " + key + " to most-recent position.", snapshot(i, operation, arg, value, null, "hit"), { key, value, outputs: [...outputs] }, "success");
      continue;
    }

    if (operation === "put") {
      const [key, value] = arg;
      let evicted = null;

      if (capacity === 0) {
        outputs.push(null);
        debug.frame(61, "No capacity", "Capacity is zero, so the write is ignored.", snapshot(i, operation, arg, null, null, "ignored"), { key, value }, "warning");
        continue;
      }

      if (cache.has(key)) {
        cache.delete(key);
      }

      cache.set(key, value);

      if (cache.size > capacity) {
        const leastRecentKey = cache.keys().next().value;
        evicted = { key: leastRecentKey, value: cache.get(leastRecentKey) };
        cache.delete(leastRecentKey);
      }

      outputs.push(null);
      debug.frame(82, evicted ? "Put and evict" : "Put value", evicted ? "Evict least-recent key " + evicted.key + "." : "Key " + key + " becomes most-recent.", snapshot(i, operation, arg, null, evicted, "put"), { key, value, evicted }, evicted ? "warning" : "success");
    }
  }

  return outputs;
}`,
  },
  {
    id: "lfu-cache",
    title: "LFU Cache",
    difficulty: "Hard",
    pattern: "Frequency buckets",
    kind: "cache",
    statement:
      "Run the LeetCode LFUCache operation sequence. The trace shows frequency buckets, min frequency, recency inside each bucket, hits, misses, and eviction choice.",
    defaultInput: {
      operations: ["LFUCache", "put", "put", "get", "put", "get", "get", "put", "get", "get", "get"],
      arguments: [[2], [1, 1], [2, 2], [1], [3, 3], [2], [3], [4, 4], [1], [3], [4]],
    },
    expectedOutput: [null, null, null, 1, null, -1, 3, null, -1, 3, 4],
    starterCode: `function solve(input, debug) {
  const operations = input.operations;
  const args = input.arguments;
  const values = new Map();
  const freqs = new Map();
  const buckets = new Map();
  const outputs = [];
  let capacity = 0;
  let minFreq = 0;

  function bucket(freq) {
    if (!buckets.has(freq)) buckets.set(freq, new Set());
    return buckets.get(freq);
  }

  function removeFromBucket(key, freq) {
    const group = buckets.get(freq);
    if (!group) return;
    group.delete(key);
    if (group.size === 0) {
      buckets.delete(freq);
      if (minFreq === freq) minFreq++;
    }
  }

  function touch(key) {
    const freq = freqs.get(key);
    removeFromBucket(key, freq);
    freqs.set(key, freq + 1);
    bucket(freq + 1).add(key);
  }

  function bucketList() {
    return Array.from(buckets.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([freq, keys]) => ({ freq, keys: Array.from(keys) }));
  }

  function entries() {
    return bucketList().flatMap((group) =>
      group.keys.map((key, index) => ({
        key,
        value: values.get(key),
        freq: group.freq,
        recency: index
      }))
    );
  }

  function snapshot(step, operation, arg, result, evicted, activeKey, statusText) {
    return {
      cacheType: "LFU",
      capacity,
      step,
      operation,
      args: arg,
      result,
      evicted,
      activeKey,
      minFreq,
      statusText,
      cacheEntries: entries(),
      freqBuckets: bucketList(),
      outputs: [...outputs]
    };
  }

  for (let i = 0; i < operations.length; i++) {
    const operation = operations[i];
    const arg = args[i];

    if (operation === "LFUCache") {
      capacity = arg[0];
      outputs.push(null);
      debug.frame(65, "Initialize LFU", "Capacity is " + capacity + ".", snapshot(i, operation, arg, null, null, null, "init"), { capacity });
      continue;
    }

    if (operation === "get") {
      const key = arg[0];
      if (!values.has(key)) {
        outputs.push(-1);
        debug.frame(75, "Cache miss", "Key " + key + " is not present.", snapshot(i, operation, arg, -1, null, key, "miss"), { key, outputs: [...outputs] }, "warning");
        continue;
      }

      const value = values.get(key);
      touch(key);
      outputs.push(value);
      debug.frame(85, "Cache hit", "Increase key " + key + " frequency.", snapshot(i, operation, arg, value, null, key, "hit"), { key, value, freq: freqs.get(key), outputs: [...outputs] }, "success");
      continue;
    }

    if (operation === "put") {
      const [key, value] = arg;
      let evicted = null;

      if (capacity === 0) {
        outputs.push(null);
        debug.frame(98, "No capacity", "Capacity is zero, so the write is ignored.", snapshot(i, operation, arg, null, null, key, "ignored"), { key, value }, "warning");
        continue;
      }

      if (values.has(key)) {
        values.set(key, value);
        touch(key);
        outputs.push(null);
        debug.frame(108, "Update value", "Update key " + key + " and increase its frequency.", snapshot(i, operation, arg, null, null, key, "update"), { key, value, freq: freqs.get(key) }, "success");
        continue;
      }

      if (values.size === capacity) {
        const group = buckets.get(minFreq);
        const evictKey = group.values().next().value;
        evicted = { key: evictKey, value: values.get(evictKey), freq: minFreq };
        group.delete(evictKey);
        if (group.size === 0) buckets.delete(minFreq);
        values.delete(evictKey);
        freqs.delete(evictKey);
      }

      values.set(key, value);
      freqs.set(key, 1);
      minFreq = 1;
      bucket(1).add(key);
      outputs.push(null);
      debug.frame(130, evicted ? "Put and evict" : "Put value", evicted ? "Evict least-recent key " + evicted.key + " from min frequency." : "Insert key " + key + " at frequency 1.", snapshot(i, operation, arg, null, evicted, key, "put"), { key, value, evicted, minFreq }, evicted ? "warning" : "success");
    }
  }

  return outputs;
}`,
  },
  {
    id: "two-sum",
    title: "Two Sum",
    difficulty: "Easy",
    pattern: "Hash map",
    kind: "array",
    statement:
      "Find two indices where the numbers add up to the target. The trace shows the active index, complement lookup, hash map state, and final pair.",
    defaultInput: { nums: [2, 7, 11, 15], target: 9 },
    expectedOutput: [0, 1],
    starterCode: `function solve(input, debug) {
  const nums = input.nums;
  const target = input.target;
  const seen = new Map();

  debug.frame(6, "Start scan", "Each value is checked against the complement already stored in seen.", {
    nums,
    target,
    activeIndexes: [],
    seenEntries: []
  }, { seen: {} });

  for (let i = 0; i < nums.length; i++) {
    const value = nums[i];
    const complement = target - value;

    debug.frame(16, "Check complement", \`nums[\${i}] = \${value}; need \${complement}\`, {
      nums,
      target,
      activeIndexes: [i],
      complement,
      seenEntries: Array.from(seen.entries())
    }, { i, value, complement, seen: Object.fromEntries(seen) });

    if (seen.has(complement)) {
      const answer = [seen.get(complement), i];
      debug.frame(28, "Pair found", \`\${complement} + \${value} = \${target}\`, {
        nums,
        target,
        activeIndexes: answer,
        complement,
        seenEntries: Array.from(seen.entries()),
        result: answer
      }, { answer }, "success");
      return answer;
    }

    seen.set(value, i);
    debug.frame(39, "Store value", \`Remember \${value} at index \${i}\`, {
      nums,
      target,
      activeIndexes: [i],
      complement,
      seenEntries: Array.from(seen.entries())
    }, { seen: Object.fromEntries(seen) });
  }

  debug.frame(51, "No pair", "The scan finished without a matching pair.", {
    nums,
    target,
    activeIndexes: [],
    seenEntries: Array.from(seen.entries())
  }, {}, "warning");
  return [];
}`,
  },
  {
    id: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "Easy",
    pattern: "Stack",
    kind: "stack",
    statement:
      "Validate bracket order. The trace shows the input cursor, stack pushes and pops, pair checks, and the exact failing character.",
    defaultInput: { s: "({[]})" },
    expectedOutput: true,
    starterCode: `function solve(input, debug) {
  const s = input.s;
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const chars = s.split("");

  debug.frame(7, "Start", "The stack stores opening brackets that still need to be closed.", {
    chars,
    index: -1,
    stack: [],
    valid: true
  }, { stack });

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];

    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
      debug.frame(19, "Push opener", \`Push \${ch}\`, {
        chars,
        index: i,
        stack: [...stack],
        valid: true
      }, { i, ch, stack: [...stack] });
      continue;
    }

    const top = stack.pop();
    const expected = pairs[ch];
    debug.frame(31, "Match closer", \`Need \${expected}; popped \${top ?? "nothing"}\`, {
      chars,
      index: i,
      stack: [...stack],
      expected,
      popped: top,
      valid: top === expected
    }, { i, ch, top, expected, stack: [...stack] }, top === expected ? "running" : "error");

    if (top !== expected) {
      return false;
    }
  }

  const valid = stack.length === 0;
  debug.frame(48, valid ? "Balanced" : "Unclosed opener", valid ? "Every opener was closed." : "The stack still has open brackets.", {
    chars,
    index: chars.length,
    stack: [...stack],
    valid
  }, { stack: [...stack] }, valid ? "success" : "error");
  return valid;
}`,
  },
  {
    id: "number-of-islands",
    title: "Number of Islands",
    difficulty: "Medium",
    pattern: "Grid DFS",
    kind: "grid",
    statement:
      "Count connected groups of land cells. The trace paints discovered islands, visited land, water, and the current DFS cell.",
    defaultInput: {
      grid: [
        ["1", "1", "0", "0", "0"],
        ["1", "1", "0", "1", "1"],
        ["0", "0", "1", "0", "0"],
        ["0", "1", "0", "1", "1"],
      ],
    },
    expectedOutput: 5,
    starterCode: `function solve(input, debug) {
  const grid = input.grid.map((row) => row.slice());
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  let islands = 0;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  const snapshot = (active, frontier = []) => ({
    grid,
    visited,
    active,
    frontier,
    islandCount: islands
  });

  debug.frame(15, "Start scan", "Scan every cell. A new DFS begins when unvisited land appears.", snapshot(null), { islands });

  function dfs(r, c, frontier) {
    if (r < 0 || c < 0 || r >= rows || c >= cols) return;
    if (grid[r][c] !== "1" || visited[r][c]) return;

    visited[r][c] = true;
    debug.frame(23, "Visit land", \`Mark (\${r}, \${c}) as part of island \${islands}\`, snapshot([r, c], frontier), { r, c, islands });

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      debug.frame(27, "Explore neighbor", \`Try (\${nr}, \${nc}) from (\${r}, \${c})\`, snapshot([r, c], [[nr, nc]]), { nr, nc });
      dfs(nr, nc, [[nr, nc]]);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      debug.frame(37, "Inspect cell", \`Cell (\${r}, \${c}) is \${grid[r][c]}\`, snapshot([r, c]), { r, c, value: grid[r][c] });
      if (grid[r][c] === "1" && !visited[r][c]) {
        islands++;
        debug.frame(40, "New island", \`Island count becomes \${islands}\`, snapshot([r, c]), { islands }, "success");
        dfs(r, c, []);
      }
    }
  }

  debug.frame(48, "Done", \`Total islands: \${islands}\`, snapshot(null), { islands }, "success");
  return islands;
}`,
  },
  {
    id: "merge-intervals",
    title: "Merge Intervals",
    difficulty: "Medium",
    pattern: "Sorting",
    kind: "intervals",
    statement:
      "Merge overlapping intervals after sorting by start. The trace shows the sorted sweep, active interval, and committed output ranges.",
    defaultInput: { intervals: [[1, 3], [2, 6], [8, 10], [15, 18]] },
    expectedOutput: [[1, 6], [8, 10], [15, 18]],
    starterCode: `function solve(input, debug) {
  const intervals = input.intervals.map(([start, end]) => [start, end]);
  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];

  debug.frame(5, "Sorted intervals", "Process intervals from left to right.", {
    intervals,
    activeIndex: -1,
    current: null,
    merged
  }, { intervals });

  for (let i = 0; i < intervals.length; i++) {
    const interval = intervals[i];

    if (merged.length === 0 || merged[merged.length - 1][1] < interval[0]) {
      merged.push(interval.slice());
      debug.frame(17, "Append interval", \`No overlap; add [\${interval}]\`, {
        intervals,
        activeIndex: i,
        current: interval,
        merged: merged.map((x) => x.slice())
      }, { i, merged: merged.map((x) => x.slice()) });
    } else {
      const last = merged[merged.length - 1];
      const before = last.slice();
      last[1] = Math.max(last[1], interval[1]);
      debug.frame(28, "Merge overlap", \`[\${before}] overlaps [\${interval}]\`, {
        intervals,
        activeIndex: i,
        current: interval,
        merged: merged.map((x) => x.slice()),
        before
      }, { before, interval, merged: merged.map((x) => x.slice()) }, "success");
    }
  }

  debug.frame(40, "Done", "All overlapping ranges are collapsed.", {
    intervals,
    activeIndex: intervals.length,
    current: null,
    merged: merged.map((x) => x.slice())
  }, { merged: merged.map((x) => x.slice()) }, "success");
  return merged;
}`,
  },
  {
    id: "binary-tree-level-order",
    title: "Binary Tree Level Order Traversal",
    difficulty: "Medium",
    pattern: "BFS queue",
    kind: "tree",
    statement:
      "Traverse a binary tree level by level. The trace shows the queue, active node, visited levels, and the tree path being expanded.",
    defaultInput: { tree: [3, 9, 20, null, null, 15, 7] },
    expectedOutput: [[3], [9, 20], [15, 7]],
    starterCode: `function solve(input, debug) {
  const tree = input.tree;
  if (!tree.length || tree[0] == null) return [];

  const levels = [];
  const queue = [0];

  debug.frame(8, "Start BFS", "The queue stores node indexes waiting to be expanded.", {
    tree,
    activeIndex: 0,
    queue: [...queue],
    levels: []
  }, { queue: [...queue] });

  while (queue.length) {
    const levelSize = queue.length;
    const level = [];

    debug.frame(18, "Start level", \`Read \${levelSize} node(s) from the queue.\`, {
      tree,
      activeIndex: queue[0],
      queue: [...queue],
      levels: levels.map((x) => x.slice()),
      level
    }, { levelSize, queue: [...queue] });

    for (let i = 0; i < levelSize; i++) {
      const index = queue.shift();
      const value = tree[index];
      level.push(value);
      const left = index * 2 + 1;
      const right = index * 2 + 2;

      debug.frame(31, "Visit node", \`Visit node \${value}\`, {
        tree,
        activeIndex: index,
        queue: [...queue],
        levels: levels.map((x) => x.slice()),
        level: [...level]
      }, { index, value, level: [...level], queue: [...queue] });

      if (tree[left] != null) queue.push(left);
      if (tree[right] != null) queue.push(right);

      debug.frame(45, "Enqueue children", \`Queue children of \${value}\`, {
        tree,
        activeIndex: index,
        queue: [...queue],
        levels: levels.map((x) => x.slice()),
        level: [...level],
        children: [left, right].filter((child) => tree[child] != null)
      }, { queue: [...queue] });
    }

    levels.push(level);
    debug.frame(57, "Commit level", \`Add [\${level.join(", ")}]\`, {
      tree,
      activeIndex: null,
      queue: [...queue],
      levels: levels.map((x) => x.slice())
    }, { levels: levels.map((x) => x.slice()) }, "success");
  }

  return levels;
}`,
  },
  ...extraProblems,
];
