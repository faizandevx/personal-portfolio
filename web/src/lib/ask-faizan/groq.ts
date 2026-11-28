import type { AskFaizanConfig } from "@/lib/ask-faizan/config";
import { buildSystemPrompt } from "@/lib/ask-faizan/knowledge";
import type { ChatMessage } from "@/lib/ask-faizan/messages";

// One call to Groq's OpenAI-compatible Chat Completions API
// (https://console.groq.com/docs/api-reference#chat-create), with plain fetch.
// - No tools are sent, so the model can't call tools, browse or run code.
// - GPT-OSS models reason before answering: reasoning_effort "low" keeps that short,
//   and include_reasoning false keeps it out of the response (reasoning_format is not
//   supported for GPT-OSS). The reasoning still counts towards max_completion_tokens,
//   so the limit leaves room for it on top of a ~180-word answer.
// - One attempt only: retries are the visitor's choice, and each one is rate-limited.
export const COMPLETION_TOKEN_LIMIT = 900;
const TIMEOUT_MS = 15_000;

export type ProviderResult =
  | { ok: true; content: string; tokens: number }
  | { ok: false; status: number | "timeout" | "network" | "incomplete"; tokens: number };

export async function askGroq(
  config: AskFaizanConfig,
  messages: ChatMessage[],
): Promise<ProviderResult> {
  let response: Response;
  try {
    response = await fetch(config.apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: "system", content: buildSystemPrompt() }, ...messages],
        max_completion_tokens: COMPLETION_TOKEN_LIMIT,
        reasoning_effort: "low",
        include_reasoning: false,
        temperature: 0.4,
        stream: false,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return { ok: false, status: timedOut ? "timeout" : "network", tokens: 0 };
  }
  const data = (await response.json().catch(() => null)) as {
    choices?: { message?: { content?: unknown }; finish_reason?: unknown }[];
    usage?: { total_tokens?: unknown };
  } | null;
  const tokens = Number(data?.usage?.total_tokens) || 0;
  if (!response.ok) return { ok: false, status: response.status, tokens };
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;
  // A cut-off answer (finish_reason "length") is not shown: it may end mid-sentence.
  if (typeof content !== "string" || !content.trim() || choice?.finish_reason === "length")
    return { ok: false, status: "incomplete", tokens };
  return { ok: true, content, tokens };
}
