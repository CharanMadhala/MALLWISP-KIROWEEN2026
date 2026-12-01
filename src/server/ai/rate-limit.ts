export interface RateLimiter {
  check(key: string): { ok: true } | { ok: false; retryAfterSeconds: number };
}

const MAX_KEYS = 5000;

/**
 * Sliding-window limiter, in memory. A SOFT limit only: each function instance has its own
 * counters and they are lost when the instance stops. It does not replace Netlify rate limiting
 * (availability on the Free plan is unverified, roadmap I-16).
 */
export function createRateLimiter(options: {
  max: number;
  windowSeconds: number;
  now?: () => number;
}): RateLimiter {
  const now = options.now ?? Date.now;
  const windowMs = options.windowSeconds * 1000;
  const hits = new Map<string, number[]>();

  return {
    check(key) {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((time) => time > t - windowMs);
      if (recent.length >= options.max) {
        hits.set(key, recent);
        const oldest = recent[0] ?? t;
        return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - t) / 1000)) };
      }
      recent.push(t);
      hits.delete(key);
      hits.set(key, recent);
      if (hits.size > MAX_KEYS) {
        const oldestKey = hits.keys().next();
        if (oldestKey.done !== true) hits.delete(oldestKey.value);
      }
      return { ok: true };
    },
  };
}
