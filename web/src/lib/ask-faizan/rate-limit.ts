import { createHmac, randomUUID } from "node:crypto";
import type { AskFaizanConfig } from "@/lib/ask-faizan/config";

// Shared limits for Ask Faizan AI, kept in Upstash Redis (REST API, free plan) so every
// server instance counts together. Each step is one MULTI/EXEC transaction, so
// concurrent requests can't slip past a limit. Redis holds only short-lived counters:
// visitors appear as keyed hashes (never raw IP addresses), and no message is stored.
// If Redis is missing or fails, the caller must not call the AI provider.
export const LIMITS = {
  // Per visitor: 6 questions per 10 minutes (sliding window), one at a time.
  visitorWindowMs: 10 * 60 * 1000,
  visitorMax: 6,
  inFlightSeconds: 30,
  // Whole site: at most 3 requests per minute and 150 per UTC day, and a daily token
  // budget kept below the provider's free-tier daily token limit (200K for the GPT-OSS
  // models when this was written; check console.groq.com/settings/limits).
  globalPerMinute: 3,
  globalPerDay: 150,
  dailyTokenBudget: 150_000,
  // Tokens set aside for a request before it is admitted (prompt + history + answer).
  tokenReserve: 4_000,
};

const PREFIX = "ask-faizan";
const DAY_SECONDS = 2 * 24 * 60 * 60;

export class RedisUnavailableError extends Error {}

type RedisReply = { result?: unknown; error?: string };

async function transaction(config: AskFaizanConfig, commands: (string | number)[][]) {
  let response: Response;
  try {
    response = await fetch(`${config.redisUrl}/multi-exec`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      // 6 s: a cold first connection (DNS + TLS to the database region) took over 3 s locally.
      signal: AbortSignal.timeout(6_000),
      cache: "no-store",
    });
  } catch (error) {
    throw new RedisUnavailableError(error instanceof Error ? error.name : "network");
  }
  const body = (await response.json().catch(() => null)) as RedisReply[] | RedisReply | null;
  if (!response.ok || !Array.isArray(body) || body.length !== commands.length)
    throw new RedisUnavailableError(`status ${response.status}`);
  if (body.some((reply) => reply.error)) throw new RedisUnavailableError("command error");
  return body.map((reply) => reply.result);
}

// A visitor id that can't be turned back into an IP address without the server's secret.
export const visitorId = (config: AskFaizanConfig, ip: string) =>
  createHmac("sha256", config.redisToken).update(`ask-faizan:${ip}`).digest("hex").slice(0, 32);

const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

export type Admission =
  | { ok: true; release: (tokensUsed: number) => Promise<void> }
  | { ok: false; reason: "rate_limited" | "busy" | "in_progress" | "quota"; retryAfter: number };

// Admits one request, or says why not. On success the caller must call release() once,
// with the tokens the provider reported (0 if it never answered).
export async function admit(config: AskFaizanConfig, visitor: string, now = Date.now()) {
  const visitorKey = `${PREFIX}:visitor:${visitor}`;
  const lockKey = `${PREFIX}:lock:${visitor}`;
  const [, , count, , oldest, lock] = await transaction(config, [
    ["ZREMRANGEBYSCORE", visitorKey, 0, now - LIMITS.visitorWindowMs],
    ["ZADD", visitorKey, now, `${now}-${randomUUID()}`],
    ["ZCARD", visitorKey],
    ["PEXPIRE", visitorKey, LIMITS.visitorWindowMs],
    ["ZRANGE", visitorKey, 0, 0, "WITHSCORES"],
    ["SET", lockKey, "1", "NX", "EX", LIMITS.inFlightSeconds],
  ]);
  const locked = lock === "OK";
  const unlock = async () => {
    if (locked) await transaction(config, [["DEL", lockKey]]).catch(() => undefined);
  };

  if (Number(count) > LIMITS.visitorMax) {
    await unlock();
    const oldestAt = Array.isArray(oldest) ? Number(oldest[1]) : now;
    const retryAfter = Math.max(60, Math.ceil((oldestAt + LIMITS.visitorWindowMs - now) / 1000));
    return { ok: false, reason: "rate_limited", retryAfter } satisfies Admission;
  }
  if (!locked) return { ok: false, reason: "in_progress", retryAfter: 5 } satisfies Admission;

  const minuteKey = `${PREFIX}:minute:${Math.floor(now / 60_000)}`;
  const dayKey = `${PREFIX}:day:${utcDay(now)}`;
  const tokenKey = `${PREFIX}:tokens:${utcDay(now)}`;
  let perMinute: unknown, perDay: unknown, tokens: unknown;
  try {
    [perMinute, , perDay, , tokens] = await transaction(config, [
      ["INCR", minuteKey],
      ["EXPIRE", minuteKey, 120],
      ["INCR", dayKey],
      ["EXPIRE", dayKey, DAY_SECONDS],
      ["GET", tokenKey],
    ]);
  } catch (error) {
    await unlock();
    throw error;
  }
  if (
    Number(perDay) > LIMITS.globalPerDay ||
    Number(tokens ?? 0) + LIMITS.tokenReserve > LIMITS.dailyTokenBudget
  ) {
    await unlock();
    const retryAfter = Math.ceil(
      (Date.parse(`${utcDay(now)}T00:00:00Z`) + 86_400_000 - now) / 1000,
    );
    return { ok: false, reason: "quota", retryAfter } satisfies Admission;
  }
  if (Number(perMinute) > LIMITS.globalPerMinute) {
    await unlock();
    return {
      ok: false,
      reason: "busy",
      retryAfter: 60 - Math.floor((now % 60_000) / 1000),
    } satisfies Admission;
  }

  let released = false;
  const release = async (tokensUsed: number) => {
    if (released) return;
    released = true;
    const used = Math.max(0, Math.round(tokensUsed));
    await transaction(config, [
      ...(used
        ? [
            ["INCRBY", tokenKey, used],
            ["EXPIRE", tokenKey, DAY_SECONDS],
          ]
        : []),
      ["DEL", lockKey],
    ]).catch(() => console.error("Ask Faizan AI: could not record usage"));
  };
  return { ok: true, release } satisfies Admission;
}
