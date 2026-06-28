export function stringifyValue(value: unknown): string {
  if (value === undefined) return "undefined";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function deepEqual(a: unknown, b: unknown): boolean {
  return stringifyValue(a) === stringifyValue(b);
}

export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
