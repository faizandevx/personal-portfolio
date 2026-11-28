// Ask Faizan AI settings, read on the server only (never NEXT_PUBLIC_, so they are
// never sent to the browser). See README, "Ask Faizan AI".
// - GROQ_API_KEY (required): the Groq API key.
// - GROQ_MODEL (optional): openai/gpt-oss-120b (default) or openai/gpt-oss-20b. Any
//   other value is ignored, so a typo can never switch to another (possibly paid) model.
// - UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (required): the shared rate
//   limiter. Without them the assistant stays off: AI requests are never unlimited.
// - GROQ_API_URL (optional, tests only): points the route at a mock provider.
// Without all three required values the card keeps the scripted demo.
export const DEFAULT_MODEL = "openai/gpt-oss-120b";
export const ALLOWED_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];

export function askFaizanConfig() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!apiKey || !redisUrl || !redisToken) return null;
  const model = process.env.GROQ_MODEL?.trim();
  return {
    apiKey,
    model: model && ALLOWED_MODELS.includes(model) ? model : DEFAULT_MODEL,
    apiUrl: process.env.GROQ_API_URL?.trim() || "https://api.groq.com/openai/v1/chat/completions",
    redisUrl,
    redisToken,
  };
}

export type AskFaizanConfig = NonNullable<ReturnType<typeof askFaizanConfig>>;

// Whether the home page shows the live assistant. The page is prerendered, so this is
// decided at build time; on Vercel, redeploy after changing the variables.
export const isAskFaizanConfigured = () => askFaizanConfig() !== null;
