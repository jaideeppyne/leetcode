import type { ProblemDefinition, ProblemKind } from "../types";

type ExtraProblemInput = {
  id: string;
  title: string;
  difficulty: ProblemDefinition["difficulty"];
  pattern: string;
  kind: ProblemKind;
  statement: string;
  defaultInput: unknown;
  expectedOutput: unknown;
  starterCode: string;
};

function p(input: ExtraProblemInput): ProblemDefinition {
  return input;
}

export const extraProblems: ProblemDefinition[] = [
  p({
    id: "minimum-window-substring",
    title: "76. Minimum Window Substring",
    difficulty: "Hard",
    pattern: "Sliding window",
    kind: "stack",
    statement: "Find the smallest substring of s that contains every character in t.",
    defaultInput: { s: "ADOBECODEBANC", t: "ABC" },
    expectedOutput: "BANC",
    starterCode: `function solve(input, debug) {
  const s = input.s, t = input.t;
  const need = new Map();
  for (const ch of t) need.set(ch, (need.get(ch) || 0) + 1);
  const window = new Map();
  let have = 0, required = need.size, left = 0;
  let best = [Infinity, 0, 0];

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    window.set(ch, (window.get(ch) || 0) + 1);
    if (need.has(ch) && window.get(ch) === need.get(ch)) have++;
    debug.frame(12, "Expand window", "Right pointer includes " + ch + ".", { chars: s.split(""), index: right, stack: s.slice(left, right + 1).split(""), valid: have === required }, { left, right, have });

    while (have === required) {
      if (right - left + 1 < best[0]) best = [right - left + 1, left, right];
      const drop = s[left++];
      window.set(drop, window.get(drop) - 1);
      if (need.has(drop) && window.get(drop) < need.get(drop)) have--;
      debug.frame(20, "Shrink window", "Move left pointer after recording the best valid window.", { chars: s.split(""), index: left - 1, stack: s.slice(left, right + 1).split(""), valid: have === required }, { best: best[0] === Infinity ? "" : s.slice(best[1], best[2] + 1), left, right });
    }
  }

  return best[0] === Infinity ? "" : s.slice(best[1], best[2] + 1);
}`,
  }),
  p({
    id: "diameter-of-binary-tree",
    title: "543. Diameter of Binary Tree",
    difficulty: "Easy",
    pattern: "Tree DFS",
    kind: "tree",
    statement: "Find the longest path between any two nodes in a binary tree.",
    defaultInput: { tree: [1, 2, 3, 4, 5] },
    expectedOutput: 3,
    starterCode: `function solve(input, debug) {
  const tree = input.tree;
  let best = 0;
  function dfs(i) {
    if (i >= tree.length || tree[i] == null) return 0;
    const left = dfs(2 * i + 1);
    const right = dfs(2 * i + 2);
    best = Math.max(best, left + right);
    debug.frame(8, "Measure node", "Diameter through node " + tree[i] + " is left height + right height.", { tree, activeIndex: i, children: [2 * i + 1, 2 * i + 2].filter((x) => tree[x] != null), levels: [[best]] }, { node: tree[i], left, right, best });
    return Math.max(left, right) + 1;
  }
  dfs(0);
  return best;
}`,
  }),
  p({
    id: "container-with-most-water",
    title: "11. Container With Most Water",
    difficulty: "Medium",
    pattern: "Two pointers",
    kind: "array",
    statement: "Move two pointers inward to maximize the water container area.",
    defaultInput: { nums: [1, 8, 6, 2, 5, 4, 8, 3, 7] },
    expectedOutput: 49,
    starterCode: `function solve(input, debug) {
  const nums = input.nums;
  let left = 0, right = nums.length - 1, best = 0;
  while (left < right) {
    const area = Math.min(nums[left], nums[right]) * (right - left);
    best = Math.max(best, area);
    debug.frame(7, "Compare walls", "Area is min height times width. Move the shorter wall.", { nums, activeIndexes: [left, right], result: [left, right], target: best }, { left, right, area, best });
    if (nums[left] < nums[right]) left++; else right--;
  }
  return best;
}`,
  }),
  p({
    id: "group-anagrams",
    title: "49. Group Anagrams",
    difficulty: "Medium",
    pattern: "Hash map",
    kind: "auto",
    statement: "Group strings with the same sorted character signature.",
    defaultInput: { strs: ["eat", "tea", "tan", "ate", "nat", "bat"] },
    expectedOutput: [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]],
    starterCode: `function solve(input, debug) {
  const groups = new Map();
  for (const word of input.strs) {
    const key = word.split("").sort().join("");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
    debug.frame(7, "Bucket word", word + " belongs to signature " + key + ".", { word, signature: key, groups: Object.fromEntries(groups) }, { groups: Object.fromEntries(groups) });
  }
  return Array.from(groups.values());
}`,
  }),
  p({
    id: "sum-root-to-leaf-numbers",
    title: "129. Sum Root to Leaf Numbers",
    difficulty: "Medium",
    pattern: "Tree DFS",
    kind: "tree",
    statement: "Treat each root-to-leaf path as a number and sum all path values.",
    defaultInput: { tree: [1, 2, 3] },
    expectedOutput: 25,
    starterCode: `function solve(input, debug) {
  const tree = input.tree;
  let total = 0;
  function dfs(i, value) {
    if (i >= tree.length || tree[i] == null) return;
    const next = value * 10 + tree[i];
    const left = 2 * i + 1, right = 2 * i + 2;
    debug.frame(7, "Extend path", "Append digit " + tree[i] + " to the running number.", { tree, activeIndex: i, children: [left, right].filter((x) => tree[x] != null), levels: [[next]] }, { next, total });
    if ((left >= tree.length || tree[left] == null) && (right >= tree.length || tree[right] == null)) total += next;
    dfs(left, next); dfs(right, next);
  }
  dfs(0, 0);
  return total;
}`,
  }),
  p({
    id: "find-leaves-of-binary-tree",
    title: "366. Find Leaves of Binary Tree",
    difficulty: "Medium",
    pattern: "Tree height buckets",
    kind: "tree",
    statement: "Group nodes by the round in which they become leaves.",
    defaultInput: { tree: [1, 2, 3, 4, 5] },
    expectedOutput: [[4, 5, 3], [2], [1]],
    starterCode: `function solve(input, debug) {
  const tree = input.tree, groups = [];
  function dfs(i) {
    if (i >= tree.length || tree[i] == null) return -1;
    const h = Math.max(dfs(2 * i + 1), dfs(2 * i + 2)) + 1;
    if (!groups[h]) groups[h] = [];
    groups[h].push(tree[i]);
    debug.frame(7, "Assign height", "Nodes with the same height are removed in the same round.", { tree, activeIndex: i, levels: groups.map((x) => x || []) }, { node: tree[i], height: h });
    return h;
  }
  dfs(0);
  return groups;
}`,
  }),
  p({
    id: "asteroid-collision",
    title: "735. Asteroid Collision",
    difficulty: "Medium",
    pattern: "Stack",
    kind: "stack",
    statement: "Use a stack to resolve right-moving asteroids colliding with left-moving asteroids.",
    defaultInput: { nums: [5, 10, -5] },
    expectedOutput: [5, 10],
    starterCode: `function solve(input, debug) {
  const stack = [];
  for (let i = 0; i < input.nums.length; i++) {
    let a = input.nums[i], alive = true;
    while (alive && a < 0 && stack.length && stack[stack.length - 1] > 0) {
      const top = stack[stack.length - 1];
      debug.frame(7, "Collision", "Right-moving " + top + " meets left-moving " + a + ".", { chars: input.nums.map(String), index: i, stack: stack.map(String), valid: true }, { top, asteroid: a });
      if (top < -a) stack.pop();
      else if (top === -a) { stack.pop(); alive = false; }
      else alive = false;
    }
    if (alive) stack.push(a);
    debug.frame(15, "Stack state", "Surviving asteroids remain in order.", { chars: input.nums.map(String), index: i, stack: stack.map(String), valid: true }, { stack: [...stack] });
  }
  return stack;
}`,
  }),
  p({
    id: "open-the-lock",
    title: "752. Open the Lock",
    difficulty: "Medium",
    pattern: "BFS shortest path",
    kind: "graph",
    statement: "BFS through lock states to reach the target combination.",
    defaultInput: { deadends: ["0201", "0101", "0102", "1212", "2002"], target: "0202" },
    expectedOutput: 6,
    starterCode: `function solve(input, debug) {
  const dead = new Set(input.deadends);
  const target = input.target;
  if (dead.has("0000")) return -1;
  const q = [["0000", 0]], seen = new Set(["0000"]);
  const nextStates = (s) => {
    const out = [];
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
      const arr = s.split(""); arr[i] = String((Number(arr[i]) + d + 10) % 10); out.push(arr.join(""));
    }
    return out;
  };
  while (q.length) {
    const [state, dist] = q.shift();
    debug.frame(14, "Visit lock state", "BFS guarantees the first target hit is shortest.", { nodes: [state, target], edges: [], activeNode: state, queue: q.map((x) => x[0]), visited: Array.from(seen).slice(-12) }, { state, dist });
    if (state === target) return dist;
    for (const next of nextStates(state)) if (!dead.has(next) && !seen.has(next)) { seen.add(next); q.push([next, dist + 1]); }
  }
  return -1;
}`,
  }),
  p({
    id: "longest-mountain-in-array",
    title: "845. Longest Mountain in Array",
    difficulty: "Medium",
    pattern: "Array scan",
    kind: "array",
    statement: "Find the longest strict up-then-down mountain.",
    defaultInput: { nums: [2, 1, 4, 7, 3, 2, 5] },
    expectedOutput: 5,
    starterCode: `function solve(input, debug) {
  const nums = input.nums;
  let best = 0, i = 1;
  while (i < nums.length - 1) {
    if (nums[i - 1] < nums[i] && nums[i] > nums[i + 1]) {
      let left = i - 1, right = i + 1;
      while (left > 0 && nums[left - 1] < nums[left]) left--;
      while (right < nums.length - 1 && nums[right] > nums[right + 1]) right++;
      best = Math.max(best, right - left + 1);
      debug.frame(9, "Mountain found", "Expand from peak to both sides.", { nums, activeIndexes: [left, i, right], result: [left, right], target: best }, { left, peak: i, right, best });
      i = right;
    }
    i++;
  }
  return best;
}`,
  }),
  p({
    id: "koko-eating-bananas",
    title: "875. Koko Eating Bananas",
    difficulty: "Medium",
    pattern: "Binary search answer",
    kind: "array",
    statement: "Binary search the minimum eating speed that finishes within h hours.",
    defaultInput: { nums: [3, 6, 7, 11], h: 8 },
    expectedOutput: 4,
    starterCode: `function solve(input, debug) {
  const piles = input.nums, h = input.h;
  let lo = 1, hi = Math.max(...piles);
  const hours = (speed) => piles.reduce((sum, pile) => sum + Math.ceil(pile / speed), 0);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const need = hours(mid);
    debug.frame(8, "Try speed", "If hours fit, search lower speeds; otherwise search higher.", { nums: piles, activeIndexes: [], target: mid, complement: need }, { lo, hi, mid, need });
    if (need <= h) hi = mid; else lo = mid + 1;
  }
  return lo;
}`,
  }),
  p({
    id: "time-based-key-value-store",
    title: "981. Time Based Key-Value Store",
    difficulty: "Medium",
    pattern: "Hash map + binary search",
    kind: "cache",
    statement: "Store timestamped values per key and query the latest value at or before a timestamp.",
    defaultInput: { operations: ["TimeMap", "set", "get", "get", "set", "get", "get"], arguments: [[], ["foo", "bar", 1], ["foo", 1], ["foo", 3], ["foo", "bar2", 4], ["foo", 4], ["foo", 5]] },
    expectedOutput: [null, null, "bar", "bar", null, "bar2", "bar2"],
    starterCode: `function solve(input, debug) {
  const store = new Map(), outputs = [];
  for (let i = 0; i < input.operations.length; i++) {
    const op = input.operations[i], arg = input.arguments[i];
    if (op === "TimeMap") { outputs.push(null); continue; }
    if (op === "set") {
      const [key, value, timestamp] = arg;
      if (!store.has(key)) store.set(key, []);
      store.get(key).push([timestamp, value]);
      outputs.push(null);
    } else {
      const [key, timestamp] = arg, arr = store.get(key) || [];
      let lo = 0, hi = arr.length - 1, ans = "";
      while (lo <= hi) { const mid = Math.floor((lo + hi) / 2); if (arr[mid][0] <= timestamp) { ans = arr[mid][1]; lo = mid + 1; } else hi = mid - 1; }
      outputs.push(ans);
    }
    debug.frame(17, "TimeMap operation", "Each key stores values ordered by timestamp.", { cacheType: "TimeMap", operation: op, args: arg, result: outputs[outputs.length - 1], cacheEntries: Array.from(store.entries()).map(([key, value]) => ({ key, value, freq: value.length, recency: value.length - 1 })), outputs: [...outputs] }, { store: Object.fromEntries(store) });
  }
  return outputs;
}`,
  }),
  p({
    id: "remove-all-adjacent-duplicates-in-string-ii",
    title: "1209. Remove All Adjacent Duplicates in String II",
    difficulty: "Medium",
    pattern: "Stack counts",
    kind: "stack",
    statement: "Remove groups of k adjacent equal characters using a stack of character counts.",
    defaultInput: { s: "deeedbbcccbdaa", k: 3 },
    expectedOutput: "aa",
    starterCode: `function solve(input, debug) {
  const stack = [];
  for (let i = 0; i < input.s.length; i++) {
    const ch = input.s[i];
    if (stack.length && stack[stack.length - 1][0] === ch) stack[stack.length - 1][1]++;
    else stack.push([ch, 1]);
    if (stack[stack.length - 1][1] === input.k) stack.pop();
    debug.frame(8, "Process character", "Stack stores compressed runs; a run disappears when count reaches k.", { chars: input.s.split(""), index: i, stack: stack.map(([c, n]) => c + ":" + n), valid: true }, { stack: stack.map((x) => [...x]) });
  }
  return stack.map(([c, n]) => c.repeat(n)).join("");
}`,
  }),
  p({
    id: "merge-in-between-linked-lists",
    title: "1669. Merge In Between Linked Lists",
    difficulty: "Medium",
    pattern: "Linked list splice",
    kind: "array",
    statement: "Splice list2 into list1 between indexes a and b.",
    defaultInput: { list1: [0, 1, 2, 3, 4, 5], a: 3, b: 4, list2: [1000000, 1000001, 1000002] },
    expectedOutput: [0, 1, 2, 1000000, 1000001, 1000002, 5],
    starterCode: `function solve(input, debug) {
  const result = [...input.list1.slice(0, input.a), ...input.list2, ...input.list1.slice(input.b + 1)];
  debug.frame(3, "Splice lists", "Remove list1[a..b] and connect list2 in its place.", { nums: result, activeIndexes: [input.a], result: [input.a, input.a + input.list2.length - 1], target: result.length }, { removed: input.list1.slice(input.a, input.b + 1), result });
  return result;
}`,
  }),
  p({
    id: "longest-substring-without-repeating-characters",
    title: "3. Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    pattern: "Sliding window",
    kind: "stack",
    statement: "Maintain a window with unique characters.",
    defaultInput: { s: "abcabcbb" },
    expectedOutput: 3,
    starterCode: `function solve(input, debug) {
  const seen = new Map(); let left = 0, best = 0;
  for (let right = 0; right < input.s.length; right++) {
    const ch = input.s[right];
    if (seen.has(ch) && seen.get(ch) >= left) left = seen.get(ch) + 1;
    seen.set(ch, right);
    best = Math.max(best, right - left + 1);
    debug.frame(8, "Unique window", "Move left past repeated characters.", { chars: input.s.split(""), index: right, stack: input.s.slice(left, right + 1).split(""), valid: true }, { left, right, best });
  }
  return best;
}`,
  }),
  p({
    id: "longest-palindromic-substring",
    title: "5. Longest Palindromic Substring",
    difficulty: "Medium",
    pattern: "Expand around center",
    kind: "stack",
    statement: "Try every center and expand while both sides match.",
    defaultInput: { s: "babad" },
    expectedOutput: "bab",
    starterCode: `function solve(input, debug) {
  const s = input.s; let best = [0, 0];
  function expand(l, r) {
    while (l >= 0 && r < s.length && s[l] === s[r]) { l--; r++; }
    return [l + 1, r - 1];
  }
  for (let i = 0; i < s.length; i++) {
    for (const [l, r] of [expand(i, i), expand(i, i + 1)]) {
      if (r - l > best[1] - best[0]) best = [l, r];
      debug.frame(9, "Expand center", "Matching characters grow a palindrome around the center.", { chars: s.split(""), index: i, stack: s.slice(best[0], best[1] + 1).split(""), valid: true }, { center: i, candidate: s.slice(l, r + 1), best: s.slice(best[0], best[1] + 1) });
    }
  }
  return s.slice(best[0], best[1] + 1);
}`,
  }),
  p({
    id: "zigzag-conversion",
    title: "6. Zigzag Conversion",
    difficulty: "Medium",
    pattern: "Simulation",
    kind: "grid",
    statement: "Write characters down and diagonally across rows, then read row by row.",
    defaultInput: { s: "PAYPALISHIRING", numRows: 3 },
    expectedOutput: "PAHNAPLSIIGYIR",
    starterCode: `function solve(input, debug) {
  if (input.numRows === 1) return input.s;
  const rows = Array.from({ length: input.numRows }, () => []);
  let row = 0, dir = 1;
  for (let i = 0; i < input.s.length; i++) {
    rows[row].push(input.s[i]);
    debug.frame(6, "Place character", "Move down until the last row, then diagonally up.", { grid: rows.map((r) => r.length ? r : [""]), active: [row, rows[row].length - 1] }, { row, char: input.s[i] });
    if (row === 0) dir = 1;
    if (row === input.numRows - 1) dir = -1;
    row += dir;
  }
  return rows.map((r) => r.join("")).join("");
}`,
  }),
  p({
    id: "search-in-rotated-sorted-array",
    title: "33. Search in Rotated Sorted Array",
    difficulty: "Medium",
    pattern: "Binary search",
    kind: "array",
    statement: "Binary search while identifying the sorted half.",
    defaultInput: { nums: [4, 5, 6, 7, 0, 1, 2], target: 0 },
    expectedOutput: 4,
    starterCode: `function solve(input, debug) {
  const nums = input.nums, target = input.target;
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    debug.frame(6, "Check middle", "One side of the rotated array is still sorted.", { nums, activeIndexes: [lo, mid, hi], target, complement: nums[mid] }, { lo, mid, hi });
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) { if (nums[lo] <= target && target < nums[mid]) hi = mid - 1; else lo = mid + 1; }
    else { if (nums[mid] < target && target <= nums[hi]) lo = mid + 1; else hi = mid - 1; }
  }
  return -1;
}`,
  }),
  p({
    id: "trapping-rain-water",
    title: "42. Trapping Rain Water",
    difficulty: "Hard",
    pattern: "Two pointers",
    kind: "array",
    statement: "Move the lower side inward while tracking left and right walls.",
    defaultInput: { nums: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] },
    expectedOutput: 6,
    starterCode: `function solve(input, debug) {
  const h = input.nums; let l = 0, r = h.length - 1, leftMax = 0, rightMax = 0, water = 0;
  while (l < r) {
    if (h[l] < h[r]) { leftMax = Math.max(leftMax, h[l]); water += leftMax - h[l]; l++; }
    else { rightMax = Math.max(rightMax, h[r]); water += rightMax - h[r]; r--; }
    debug.frame(6, "Trap water", "The lower wall determines trapped water on that side.", { nums: h, activeIndexes: [l, r], target: water, complement: leftMax + "/" + rightMax }, { l, r, leftMax, rightMax, water });
  }
  return water;
}`,
  }),
  p({
    id: "binary-tree-level-order-traversal-ii",
    title: "107. Binary Tree Level Order Traversal II",
    difficulty: "Medium",
    pattern: "BFS queue",
    kind: "tree",
    statement: "Collect levels top-down, then reverse them.",
    defaultInput: { tree: [3, 9, 20, null, null, 15, 7] },
    expectedOutput: [[15, 7], [9, 20], [3]],
    starterCode: `function solve(input, debug) {
  const tree = input.tree, levels = [], q = [0];
  while (q.length) {
    const size = q.length, level = [];
    for (let i = 0; i < size; i++) {
      const idx = q.shift(); if (tree[idx] == null) continue;
      level.push(tree[idx]);
      if (tree[2 * idx + 1] != null) q.push(2 * idx + 1);
      if (tree[2 * idx + 2] != null) q.push(2 * idx + 2);
      debug.frame(9, "Visit level", "Queue children, then commit this level.", { tree, activeIndex: idx, queue: [...q], levels: levels.concat([level]) }, { level: [...level] });
    }
    if (level.length) levels.push(level);
  }
  return levels.reverse();
}`,
  }),
  p({
    id: "two-sum-ii-input-array-is-sorted",
    title: "167. Two Sum II - Input Array Is Sorted",
    difficulty: "Medium",
    pattern: "Two pointers",
    kind: "array",
    statement: "Use sorted order to move left or right pointer.",
    defaultInput: { nums: [2, 7, 11, 15], target: 9 },
    expectedOutput: [1, 2],
    starterCode: `function solve(input, debug) {
  let l = 0, r = input.nums.length - 1;
  while (l < r) {
    const sum = input.nums[l] + input.nums[r];
    debug.frame(5, "Compare pair", "If sum is too small move left; if too large move right.", { nums: input.nums, activeIndexes: [l, r], target: input.target, complement: sum }, { l, r, sum });
    if (sum === input.target) return [l + 1, r + 1];
    if (sum < input.target) l++; else r--;
  }
  return [];
}`,
  }),
  p({
    id: "binary-tree-right-side-view",
    title: "199. Binary Tree Right Side View",
    difficulty: "Medium",
    pattern: "BFS level scan",
    kind: "tree",
    statement: "The last node seen at each level is visible from the right side.",
    defaultInput: { tree: [1, 2, 3, null, 5, null, 4] },
    expectedOutput: [1, 3, 4],
    starterCode: `function solve(input, debug) {
  const tree = input.tree, q = [0], out = [];
  while (q.length) {
    const size = q.length; let last = null;
    for (let i = 0; i < size; i++) {
      const idx = q.shift(); if (tree[idx] == null) continue;
      last = tree[idx];
      if (tree[2 * idx + 1] != null) q.push(2 * idx + 1);
      if (tree[2 * idx + 2] != null) q.push(2 * idx + 2);
      debug.frame(8, "Scan level", "The rightmost node in the level becomes visible.", { tree, activeIndex: idx, queue: [...q], levels: [out.concat(last)] }, { last });
    }
    if (last != null) out.push(last);
  }
  return out;
}`,
  }),
  p({
    id: "course-schedule",
    title: "207. Course Schedule",
    difficulty: "Medium",
    pattern: "Topological sort",
    kind: "graph",
    statement: "Use indegrees to detect whether all courses can be completed.",
    defaultInput: { numCourses: 2, prerequisites: [[1, 0]] },
    expectedOutput: true,
    starterCode: `function solve(input, debug) {
  const graph = Array.from({ length: input.numCourses }, () => []), indeg = Array(input.numCourses).fill(0);
  for (const [a, b] of input.prerequisites) { graph[b].push(a); indeg[a]++; }
  const q = indeg.map((d, i) => d === 0 ? i : -1).filter((x) => x >= 0); let seen = 0;
  while (q.length) {
    const node = q.shift(); seen++;
    debug.frame(7, "Take course", "Removing a zero-indegree course unlocks dependent courses.", { graph, activeNode: node, queue: [...q], visited: [node], edges: input.prerequisites.map(([a,b]) => [b,a]) }, { indeg: [...indeg], seen });
    for (const next of graph[node]) if (--indeg[next] === 0) q.push(next);
  }
  return seen === input.numCourses;
}`,
  }),
  p({
    id: "meeting-rooms-ii",
    title: "253. Meeting Rooms II",
    difficulty: "Medium",
    pattern: "Sweep line",
    kind: "intervals",
    statement: "Sweep starts and ends to count concurrent meetings.",
    defaultInput: { intervals: [[0, 30], [5, 10], [15, 20]] },
    expectedOutput: 2,
    starterCode: `function solve(input, debug) {
  const events = [];
  for (const [s, e] of input.intervals) { events.push([s, 1]); events.push([e, -1]); }
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let active = 0, best = 0;
  for (let i = 0; i < events.length; i++) {
    active += events[i][1]; best = Math.max(best, active);
    debug.frame(7, "Sweep event", "Room count changes at every start/end time.", { intervals: input.intervals, activeIndex: i, merged: [[0, best]] }, { event: events[i], active, best });
  }
  return best;
}`,
  }),
  p({
    id: "coin-change",
    title: "322. Coin Change",
    difficulty: "Medium",
    pattern: "Dynamic programming",
    kind: "array",
    statement: "Build the minimum coins needed for every amount up to the target.",
    defaultInput: { nums: [1, 2, 5], amount: 11 },
    expectedOutput: 3,
    starterCode: `function solve(input, debug) {
  const dp = Array(input.amount + 1).fill(Infinity); dp[0] = 0;
  for (const coin of input.nums) {
    for (let amount = coin; amount <= input.amount; amount++) dp[amount] = Math.min(dp[amount], dp[amount - coin] + 1);
    debug.frame(5, "Use coin", "DP stores the fewest coins for each reachable amount.", { nums: dp.map((x) => x === Infinity ? "∞" : x), activeIndexes: [coin], target: input.amount, complement: coin }, { coin, dp: [...dp] });
  }
  return dp[input.amount] === Infinity ? -1 : dp[input.amount];
}`,
  }),
  p({
    id: "find-k-pairs-with-smallest-sums",
    title: "373. Find K Pairs with Smallest Sums",
    difficulty: "Medium",
    pattern: "Heap / sorted pairs",
    kind: "array",
    statement: "Generate candidate pairs and keep the k smallest sums.",
    defaultInput: { nums1: [1, 7, 11], nums2: [2, 4, 6], k: 3 },
    expectedOutput: [[1, 2], [1, 4], [1, 6]],
    starterCode: `function solve(input, debug) {
  const pairs = [];
  for (const a of input.nums1) for (const b of input.nums2) pairs.push([a, b]);
  pairs.sort((x, y) => x[0] + x[1] - y[0] - y[1]);
  const result = pairs.slice(0, input.k);
  debug.frame(5, "Rank pairs", "Pairs are ordered by sum; the visual lane shows the chosen k pairs.", { nums: pairs.map((p) => p[0] + p[1]), activeIndexes: result.map((_, i) => i), result: result.map((_, i) => i), target: input.k }, { result });
  return result;
}`,
  }),
  p({
    id: "kth-smallest-element-in-a-sorted-matrix",
    title: "378. Kth Smallest Element in a Sorted Matrix",
    difficulty: "Medium",
    pattern: "Matrix / heap",
    kind: "grid",
    statement: "Find the kth smallest value in a row/column sorted matrix.",
    defaultInput: { matrix: [[1, 5, 9], [10, 11, 13], [12, 13, 15]], k: 8 },
    expectedOutput: 13,
    starterCode: `function solve(input, debug) {
  const values = input.matrix.flat().sort((a, b) => a - b);
  const answer = values[input.k - 1];
  debug.frame(4, "Order matrix values", "The kth item in sorted order is the answer.", { grid: input.matrix, active: null, islandCount: answer }, { values, k: input.k, answer });
  return answer;
}`,
  }),
  p({
    id: "diagonal-traverse",
    title: "498. Diagonal Traverse",
    difficulty: "Medium",
    pattern: "Matrix traversal",
    kind: "grid",
    statement: "Read each diagonal, reversing direction on alternating diagonals.",
    defaultInput: { matrix: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] },
    expectedOutput: [1, 2, 4, 7, 5, 3, 6, 8, 9],
    starterCode: `function solve(input, debug) {
  const m = input.matrix.length, n = input.matrix[0].length, out = [];
  for (let d = 0; d < m + n - 1; d++) {
    const diagonal = [];
    for (let r = 0; r < m; r++) { const c = d - r; if (c >= 0 && c < n) diagonal.push(input.matrix[r][c]); }
    if (d % 2 === 0) diagonal.reverse();
    out.push(...diagonal);
    debug.frame(7, "Read diagonal", "Direction alternates for each diagonal.", { grid: input.matrix, active: null, islandCount: out.length }, { diagonal, out: [...out] });
  }
  return out;
}`,
  }),
  p({
    id: "max-area-of-island",
    title: "695. Max Area of Island",
    difficulty: "Medium",
    pattern: "Grid DFS",
    kind: "grid",
    statement: "DFS each island and keep the largest area.",
    defaultInput: { grid: [[0,0,1,0],[1,1,1,0],[0,1,0,0]] },
    expectedOutput: 5,
    starterCode: `function solve(input, debug) {
  const grid = input.grid.map((r) => r.slice()), rows = grid.length, cols = grid[0].length;
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  let best = 0;
  function dfs(r, c) {
    if (r < 0 || c < 0 || r >= rows || c >= cols || !grid[r][c] || seen[r][c]) return 0;
    seen[r][c] = true;
    debug.frame(8, "Visit land", "Area grows by visiting connected land.", { grid, visited: seen, active: [r, c], islandCount: best }, { r, c });
    return 1 + dfs(r+1,c) + dfs(r-1,c) + dfs(r,c+1) + dfs(r,c-1);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) best = Math.max(best, dfs(r, c));
  return best;
}`,
  }),
  p({
    id: "invalid-transactions",
    title: "1169. Invalid Transactions",
    difficulty: "Medium",
    pattern: "Grouping / rules",
    kind: "auto",
    statement: "Flag transactions over 1000 or same-name transactions in different cities within 60 minutes.",
    defaultInput: { transactions: ["alice,20,800,mtv", "alice,50,100,beijing"] },
    expectedOutput: ["alice,20,800,mtv", "alice,50,100,beijing"],
    starterCode: `function solve(input, debug) {
  const tx = input.transactions.map((raw, index) => { const [name, time, amount, city] = raw.split(","); return { raw, index, name, time: +time, amount: +amount, city }; });
  const bad = new Set();
  for (const a of tx) {
    if (a.amount > 1000) bad.add(a.raw);
    for (const b of tx) if (a.name === b.name && a.city !== b.city && Math.abs(a.time - b.time) <= 60) { bad.add(a.raw); bad.add(b.raw); }
    debug.frame(6, "Validate transaction", "Check amount and same-name city conflicts.", { transaction: a.raw, invalid: Array.from(bad), all: input.transactions }, { checking: a, invalid: Array.from(bad) });
  }
  return input.transactions.filter((raw) => bad.has(raw));
}`,
  }),
  p({
    id: "avoid-flood-in-the-city",
    title: "1488. Avoid Flood in The City",
    difficulty: "Medium",
    pattern: "Greedy + ordered dry days",
    kind: "array",
    statement: "Assign dry days to lakes before they flood again.",
    defaultInput: { nums: [1, 2, 0, 0, 2, 1] },
    expectedOutput: [-1, -1, 2, 1, -1, -1],
    starterCode: `function solve(input, debug) {
  const rains = input.nums, ans = Array(rains.length).fill(1), full = new Map(), dry = [];
  for (let i = 0; i < rains.length; i++) {
    const lake = rains[i];
    if (lake === 0) dry.push(i);
    else {
      ans[i] = -1;
      if (full.has(lake)) {
        const after = full.get(lake);
        const idx = dry.findIndex((day) => day > after);
        if (idx < 0) return [];
        ans[dry[idx]] = lake; dry.splice(idx, 1);
      }
      full.set(lake, i);
    }
    debug.frame(16, "Schedule dry day", "A dry day must be placed after a lake was filled and before it rains again.", { nums: rains, activeIndexes: [i], result: ans.map((x, j) => x !== 1 ? j : -1).filter((x) => x >= 0), target: lake }, { full: Object.fromEntries(full), dry: [...dry], ans: [...ans] });
  }
  return ans;
}`,
  }),
  p({
    id: "distance-to-a-cycle-in-undirected-graph",
    title: "2204. Distance to a Cycle in Undirected Graph",
    difficulty: "Hard",
    pattern: "Graph leaf peeling",
    kind: "graph",
    statement: "Peel leaves to find cycle nodes, then BFS distances from the cycle.",
    defaultInput: { n: 7, edges: [[1,2],[2,4],[4,3],[3,1],[0,1],[5,2],[6,5]] },
    expectedOutput: [1, 0, 0, 0, 0, 1, 2],
    starterCode: `function solve(input, debug) {
  const n = input.n, graph = Array.from({ length: n }, () => []), deg = Array(n).fill(0);
  for (const [a,b] of input.edges) { graph[a].push(b); graph[b].push(a); deg[a]++; deg[b]++; }
  const q = deg.map((d,i) => d === 1 ? i : -1).filter((x) => x >= 0), inCycle = Array(n).fill(true);
  for (let head = 0; head < q.length; head++) {
    const node = q[head]; inCycle[node] = false;
    for (const next of graph[node]) if (--deg[next] === 1) q.push(next);
    debug.frame(8, "Peel leaf", "Nodes left after peeling leaves are on a cycle.", { graph, edges: input.edges, activeNode: node, queue: q.slice(head + 1), visited: inCycle.map((v,i) => v ? i : -1).filter((x)=>x>=0) }, { node });
  }
  const dist = Array(n).fill(-1), bfs = [];
  for (let i = 0; i < n; i++) if (inCycle[i]) { dist[i] = 0; bfs.push(i); }
  for (let head = 0; head < bfs.length; head++) for (const next of graph[bfs[head]]) if (dist[next] < 0) { dist[next] = dist[bfs[head]] + 1; bfs.push(next); }
  return dist;
}`,
  }),
];
