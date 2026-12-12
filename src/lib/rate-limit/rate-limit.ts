/**
 * Minimal abuse protection for the AI extraction endpoint.
 *
 * LIMITATION (documented, Phase 6): state is in-process memory, so limits
 * are per-server-instance. Before production traffic this must move to a
 * shared store (e.g. Upstash Redis) — the check function is the only
 * call site, so swapping the store later is a drop-in change.
 *
 * Daily AI cap rationale: with `openai/gpt-oss-20b` at $0.17/$0.36 per 1M
 * tokens (Groq models page, checked 2026-12-12), inputs capped at 4,000
 * chars and outputs at 1,500 tokens, one call costs well under $0.001.
 * 1,000 calls/day therefore keeps worst-case spend far below the $5/day
 * ceiling even before a shared counter exists.
 */

const WINDOW_MS = 60_000;
const MAX_PER_IP_PER_MINUTE = 10;
const DAILY_AI_CALL_CAP = 1000;

const ipWindows = new Map<string, { windowStart: number; count: number }>();
let dailyCounter = { dateKey: "", count: 0 };

export type AiRateLimitDecision =
  | { allowed: true }
  | {
      allowed: false;
      reason: "ip_rate" | "daily_cap";
      retryAfterSeconds: number;
    };

function todayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function checkAiRateLimit(
  ip: string,
  now: Date = new Date(),
): AiRateLimitDecision {
  const dateKey = todayKey(now);
  if (dailyCounter.dateKey !== dateKey) {
    dailyCounter = { dateKey, count: 0 };
  }
  if (dailyCounter.count >= DAILY_AI_CALL_CAP) {
    return {
      allowed: false,
      reason: "daily_cap",
      retryAfterSeconds: 3600,
    };
  }

  const windowStart = Math.floor(now.getTime() / WINDOW_MS) * WINDOW_MS;
  const entry = ipWindows.get(ip);
  if (entry && entry.windowStart === windowStart) {
    if (entry.count >= MAX_PER_IP_PER_MINUTE) {
      return {
        allowed: false,
        reason: "ip_rate",
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((windowStart + WINDOW_MS - now.getTime()) / 1000),
        ),
      };
    }
    entry.count += 1;
  } else {
    ipWindows.set(ip, { windowStart, count: 1 });
  }

  dailyCounter.count += 1;
  return { allowed: true };
}

/* ------------------------------------------------------------------ */
/* Generic fixed-window limiter for non-AI endpoints (reports/leads). */
/* Same in-process limitation as above: swap for a shared store       */
/* (Upstash Redis) before production traffic.                          */
/* ------------------------------------------------------------------ */

const genericWindows = new Map<string, { windowStart: number; count: number }>();

export function checkFixedWindowRateLimit(
  bucket: string,
  key: string,
  maxRequests: number,
  windowMs: number,
  now: Date = new Date(),
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const windowStart = Math.floor(now.getTime() / windowMs) * windowMs;
  const mapKey = `${bucket}:${key}`;
  const entry = genericWindows.get(mapKey);
  if (entry && entry.windowStart === windowStart) {
    if (entry.count >= maxRequests) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((windowStart + windowMs - now.getTime()) / 1000),
        ),
      };
    }
    entry.count += 1;
  } else {
    genericWindows.set(mapKey, { windowStart, count: 1 });
  }
  return { allowed: true };
}
