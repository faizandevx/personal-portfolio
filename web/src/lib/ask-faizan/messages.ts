import { createHmac, timingSafeEqual } from "node:crypto";
import { isAskLinkId, type AskLinkId } from "@/lib/ask-faizan/links";

// Validation of Ask Faizan AI requests and post-processing of the model's answers.

export const MAX_QUESTION_CHARS = 500;
export const MAX_ANSWER_CHARS = 1_600;
export const MAX_MESSAGES = 8;

export type ChatMessage = { role: "user" | "assistant"; content: string };
type Validation =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; error: "invalid" | "invalid_role" | "too_long" | "invalid_history" };

// Answers are signed by the server and the browser sends the signature back with the
// history, so a visitor can't put words in the assistant's mouth (a common prompt-
// injection trick). The signing key is derived from the provider key.
const signingKey = (secret: string) =>
  createHmac("sha256", secret).update("ask-faizan-history-v1").digest();
export const signAnswer = (secret: string, content: string) =>
  createHmac("sha256", signingKey(secret)).update(content).digest("base64url");
function validSignature(secret: string, content: string, signature: unknown) {
  if (typeof signature !== "string") return false;
  const expected = Buffer.from(signAnswer(secret, content));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// Control characters (other than line breaks and tabs) never reach the model.
const clean = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .trim();

export function validateRequest(data: unknown, secret: string): Validation {
  const list = (data as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(list) || list.length === 0) return { ok: false, error: "invalid" };
  if (list.length > MAX_MESSAGES) return { ok: false, error: "too_long" };
  const messages: ChatMessage[] = [];
  for (const item of list) {
    const { role, content, signature } = (item ?? {}) as Record<string, unknown>;
    if (typeof content !== "string") return { ok: false, error: "invalid" };
    // Only the visitor's questions and the server's own answers: never system,
    // developer or tool messages.
    if (role !== "user" && role !== "assistant") return { ok: false, error: "invalid_role" };
    const text = clean(content);
    if (!text) return { ok: false, error: "invalid" };
    if (role === "user" && text.length > MAX_QUESTION_CHARS)
      return { ok: false, error: "too_long" };
    if (role === "assistant") {
      if (content.length > MAX_ANSWER_CHARS || !validSignature(secret, content, signature))
        return { ok: false, error: "invalid_history" };
      messages.push({ role, content });
    } else messages.push({ role, content: text });
  }
  // Turns alternate and the last one is the new question.
  const alternates = messages.every(
    (message, index) => message.role === (index % 2 === messages.length % 2 ? "assistant" : "user"),
  );
  if (!alternates) return { ok: false, error: "invalid_history" };
  return { ok: true, messages };
}

// Link ids in the model's answer ("LINKS: cv, contact"): on a line of their own, or (as
// the real model sometimes writes them) at the end of the last sentence.
const LINKS_LINE = /^\s*links\s*:(.*)$/i;
const LINKS_INLINE = /\s+LINKS\s*:(.*)$/;
// An answer must never contain these; if it does, a safe answer replaces it. The first
// is the term that CLAUDE.md change 17 removed from the site, matched even when spaced
// out (written as a pattern because web/src must never contain the word itself).
const BLOCKED = [
  /k\W*i\W*o\W*s\W*k/i,
  /\bgsk_[A-Za-z0-9]{8,}/,
  /\bre_[A-Za-z0-9_]{12,}/,
  /\b(GROQ_API_KEY|UPSTASH_REDIS_REST_(URL|TOKEN)|RESEND_API_KEY)\b/,
  /Rules \(these always apply/i,
  /\(source: [^)]*\)/,
];
export const SAFE_ANSWER =
  "I can only share the professional information published in Faizan's portfolio. For anything else, please contact him directly through the Contact page.";

// Server-side link suggestions from the question and answer, used together with the
// model's own (validated) ids.
const KEYWORD_LINKS: [RegExp, AskLinkId][] = [
  [/\b(cv|resume|résumé)\b/i, "cv"],
  [/\blinkedin\b/i, "linkedin"],
  [/\bgithub\b|source code|repositor/i, "github"],
  [/\bwhats\s?app\b/i, "whatsapp"],
  [/\bprojects?\b|portfolio (site|website)|case study/i, "case-study"],
  [/\b(experience|aman bank|alphasoft360|banking|fintech|project manag)/i, "experience"],
  [/\b(skills?|technolog|stack|education|degree|qualification)/i, "about"],
  [/\b(contact|email|hire|hiring|job|role|opportunit|reach|get in touch)\b/i, "contact"],
  [/\bfaq\b/i, "faq"],
];

export function finishAnswer(raw: string, question: string, secrets: string[]) {
  let text = clean(raw);
  const modelLinks: AskLinkId[] = [];
  text = text
    .split("\n")
    .flatMap((line) => {
      const match = LINKS_LINE.exec(line) ?? LINKS_INLINE.exec(line);
      if (!match) return [line];
      for (const id of match[1].split(/[\s,]+/))
        if (isAskLinkId(id.trim().toLowerCase()))
          modelLinks.push(id.trim().toLowerCase() as AskLinkId);
      const before = line.slice(0, match.index).trimEnd();
      return before ? [before] : [];
    })
    .join("\n")
    // Plain text only: drop Markdown emphasis, code marks and headings.
    .replace(/\*\*|__|`/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[*•]\s+/gm, "- ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!text) return null;
  if (BLOCKED.some((pattern) => pattern.test(text)) || secrets.some((s) => s && text.includes(s)))
    return { answer: SAFE_ANSWER, links: ["contact"] as AskLinkId[] };
  if (text.length > MAX_ANSWER_CHARS) {
    const cut = text.slice(0, MAX_ANSWER_CHARS - 1);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("\n"));
    text = (end > MAX_ANSWER_CHARS / 2 ? cut.slice(0, end + 1) : cut).trim() + "…";
  }
  const guessed = KEYWORD_LINKS.filter(([pattern]) => pattern.test(question)).map(([, id]) => id);
  const links = [...new Set([...modelLinks, ...guessed])].slice(0, 3);
  return { answer: text, links };
}
