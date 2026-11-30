export interface StopOrder {
  /** Indexes into the input stop list, in visiting order. */
  order: number[];
  costMs: number;
}

/**
 * Held-Karp exact stop ordering, written backwards: g[mask][last] is the cheapest cost to
 * visit every stop outside `mask`, starting at `last` (which is inside `mask`). Rebuilding the
 * order from the start and picking the lowest index at each tie gives the lexicographically
 * smallest optimal order, so callers sort stops by place ID first to make it ID-based.
 *
 * `startCosts[i]` is the cost from the start to stop i and `costs[i][j]` the cost from stop i
 * to stop j. Entries may be Infinity. Returns null when no order has a finite cost. The caller
 * limits the number of stops (the planner allows 8).
 */
export function orderStops(
  startCosts: readonly number[],
  costs: readonly (readonly number[])[],
): StopOrder | null {
  const n = startCosts.length;
  if (n === 0) return { order: [], costMs: 0 };

  const at = (i: number, j: number): number => costs[i]?.[j] ?? Infinity;
  const full = (1 << n) - 1;
  const g = new Float64Array((full + 1) * n).fill(Infinity);
  const cell = (mask: number, last: number): number => mask * n + last;

  for (let last = 0; last < n; last += 1) g[cell(full, last)] = 0;
  for (let mask = full - 1; mask > 0; mask -= 1) {
    for (let last = 0; last < n; last += 1) {
      if ((mask & (1 << last)) === 0) continue;
      let best = Infinity;
      for (let next = 0; next < n; next += 1) {
        if ((mask & (1 << next)) !== 0) continue;
        const value = at(last, next) + (g[cell(mask | (1 << next), next)] ?? Infinity);
        if (value < best) best = value;
      }
      g[cell(mask, last)] = best;
    }
  }

  let bestTotal = Infinity;
  let first = -1;
  for (let i = 0; i < n; i += 1) {
    const total = (startCosts[i] ?? Infinity) + (g[cell(1 << i, i)] ?? Infinity);
    if (total < bestTotal) {
      bestTotal = total;
      first = i;
    }
  }
  if (first === -1) return null;

  const order = [first];
  let mask = 1 << first;
  let last = first;
  while (order.length < n) {
    const target = g[cell(mask, last)] ?? Infinity;
    let chosen = -1;
    for (let next = 0; next < n; next += 1) {
      if ((mask & (1 << next)) !== 0) continue;
      const value = at(last, next) + (g[cell(mask | (1 << next), next)] ?? Infinity);
      if (value === target) {
        chosen = next;
        break;
      }
    }
    if (chosen === -1) return null;
    order.push(chosen);
    mask |= 1 << chosen;
    last = chosen;
  }
  return { order, costMs: bestTotal };
}
