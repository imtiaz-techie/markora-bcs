/** Sorts a short list that is already loaded. An unknown key keeps the order it came in. */
export function sortRows<T>(rows: T[], params: { sort?: string; dir?: string }, keys: Record<string, (row: T) => string | number>): T[] {
  if (!params.sort || !Object.hasOwn(keys, params.sort)) return rows;
  const by = keys[params.sort];
  const sign = params.dir === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const [x, y] = [by(a), by(b)];
    return sign * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y)));
  });
}
