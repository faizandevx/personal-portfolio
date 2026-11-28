import { askFaizanConfig } from "@/lib/ask-faizan/config";
import { askGroq } from "@/lib/ask-faizan/groq";
import { finishAnswer, signAnswer, validateRequest } from "@/lib/ask-faizan/messages";
import { admit, RedisUnavailableError, visitorId } from "@/lib/ask-faizan/rate-limit";

// Ask Faizan AI: answers questions about Faizan's public portfolio with a Groq model.
// The system instructions and knowledge base are server-side (lib/ask-faizan/), the
// API keys stay on the server, and nothing is stored: Redis holds only rate-limit
// counters. Without GROQ_API_KEY and the Upstash variables the route answers 503 and
// the home page keeps the scripted demo. Logs carry statuses only, never messages.

// Eight messages of at most 1,600 characters, as UTF-8, plus signatures.
const MAX_BODY_BYTES = 24_000;

// The Origin header can be "null" or malformed; that is never this site.
function originHost(origin: string | null) {
  try {
    return origin ? new URL(origin).host : null;
  } catch {
    return null;
  }
}

// On Vercel the platform sets these headers itself (a client can't spoof them).
// Elsewhere (local builds and tests) the first X-Forwarded-For address is used.
function clientIp(request: Request) {
  const header = (name: string) => request.headers.get(name)?.split(",")[0].trim();
  if (process.env.VERCEL)
    return header("x-vercel-forwarded-for") || header("x-real-ip") || "unknown";
  return header("x-forwarded-for") || "local";
}

const reply = (status: number, body: Record<string, unknown>, retryAfter?: number) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}),
    },
  });

export async function POST(request: Request) {
  const config = askFaizanConfig();
  if (!config) return reply(503, { error: "not_configured" });

  // Only this site's own pages may post here.
  const origin = originHost(request.headers.get("origin"));
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || origin !== host) return reply(403, { error: "forbidden" });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return reply(415, { error: "unsupported" });

  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return reply(413, { error: "too_large" });
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply(400, { error: "invalid" });
  }
  const valid = validateRequest(data, config.apiKey);
  if (!valid.ok) return reply(400, { error: valid.error });

  let admission;
  try {
    admission = await admit(config, visitorId(config, clientIp(request)));
  } catch (error) {
    // Never fall back to unlimited requests: without the limiter there is no AI.
    console.error(
      `Ask Faizan AI: rate limiter unavailable (${error instanceof RedisUnavailableError ? error.message : "error"})`,
    );
    return reply(503, { error: "unavailable" });
  }
  if (!admission.ok) {
    const status = admission.reason === "quota" ? 503 : 429;
    return reply(
      status,
      { error: admission.reason, retryAfter: admission.retryAfter },
      admission.retryAfter,
    );
  }

  const result = await askGroq(config, valid.messages);
  await admission.release(result.tokens);
  if (!result.ok) {
    console.error(`Ask Faizan AI: provider failed (${result.status})`);
    if (result.status === 401 || result.status === 403 || result.status === 404)
      return reply(503, { error: "unavailable" });
    if (result.status === 429) return reply(429, { error: "busy", retryAfter: 60 }, 60);
    if (result.status === "timeout") return reply(504, { error: "timeout" });
    return reply(502, { error: "provider_error" });
  }

  const question = valid.messages[valid.messages.length - 1].content;
  const finished = finishAnswer(result.content, question, [config.apiKey, config.redisToken]);
  if (!finished) return reply(502, { error: "provider_error" });
  return reply(200, {
    answer: finished.answer,
    links: finished.links,
    signature: signAnswer(config.apiKey, finished.answer),
  });
}
