"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ASK_LINKS, isAskLinkId, type AskLinkId } from "@/lib/ask-faizan/links";

// The live Ask Faizan AI chat (approved 2026-11-28, CLAUDE.md change 33). It keeps the
// V21 card: heading, conversation bubbles, the three suggestion chips and the footer,
// and adds a compact question box. Questions go to /api/ask-faizan; the conversation
// lives only in this page's memory (gone on reload) and Clear chat empties it. Answers
// are plain text, and links are rendered only from the site's allowlist
// (lib/ask-faizan/links.ts). When the AI is unavailable, rate-limited or out of its
// daily budget, onFallback switches the card back to the scripted demo.

const MAX_CHARS = 500;
// The API accepts at most 8 messages: the last 7 of the conversation plus the question.
const HISTORY = 7;
const CLIENT_TIMEOUT_MS = 25_000;
// After this many failures in a row, the card falls back to the scripted demo.
const MAX_FAILURES = 3;

type Message =
  | { id: number; role: "user"; content: string }
  | { id: number; role: "assistant"; content: string; signature: string; links: AskLinkId[] };

type Failure = { text: string; question: string };

export type FallbackReason = "rate_limited" | "quota" | "unavailable";

const FAILURE_TEXT = {
  busy: "Ask Faizan AI is busy right now. Please try again in a minute.",
  timeout: "That took too long to answer. Please try again.",
  error: "Ask Faizan AI couldn’t answer just now. Please try again.",
  history: "This conversation couldn’t continue. Please clear the chat and ask again.",
  tooLong: `Please keep your question under ${MAX_CHARS} characters.`,
};

type AskFaizanChatProps = {
  // The scripted demo's three questions, asked live here.
  suggestions: { key: string; label: string; question: string }[];
  onFallback: (reason: FallbackReason, retryAfter?: number) => void;
};

export default function AskFaizanChat({ suggestions, onFallback }: AskFaizanChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const failures = useRef(0);
  const nextId = useRef(1);
  const inFlight = useRef(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the newest message in view inside the chat area (never scrolls the page).
  useEffect(() => {
    const thread = threadRef.current;
    if (thread) thread.scrollTop = thread.scrollHeight;
  }, [messages, pending, failure]);

  async function ask(question: string, history: Message[]) {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setFailure(null);
    setAnnouncement("Ask Faizan AI is answering…");
    const fail = (text: string) => {
      failures.current += 1;
      setFailure({ text, question });
      setAnnouncement(text);
    };
    try {
      const response = await fetch("/api/ask-faizan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            ...history
              .slice(-HISTORY)
              .map((message) =>
                message.role === "assistant"
                  ? { role: "assistant", content: message.content, signature: message.signature }
                  : { role: "user", content: message.content },
              ),
            { role: "user", content: question },
          ],
        }),
        signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
      });
      const data = (await response.json().catch(() => null)) as {
        answer?: unknown;
        signature?: unknown;
        links?: unknown;
        error?: unknown;
        retryAfter?: unknown;
      } | null;
      if (response.ok && typeof data?.answer === "string" && typeof data.signature === "string") {
        failures.current = 0;
        const links = Array.isArray(data.links) ? data.links.filter(isAskLinkId).slice(0, 3) : [];
        setMessages((current) => [
          ...current,
          {
            id: nextId.current++,
            role: "assistant",
            content: data.answer as string,
            signature: data.signature as string,
            links,
          },
        ]);
        setAnnouncement(`Ask Faizan AI: ${data.answer}`);
        return;
      }
      const error = data?.error;
      const retryAfter = typeof data?.retryAfter === "number" ? data.retryAfter : undefined;
      if (error === "rate_limited" || error === "quota") return onFallback(error, retryAfter);
      if (response.status === 503) return onFallback("unavailable");
      if (error === "busy" || error === "in_progress") fail(FAILURE_TEXT.busy);
      else if (error === "timeout") fail(FAILURE_TEXT.timeout);
      else if (error === "invalid_history") fail(FAILURE_TEXT.history);
      else if (error === "too_long") fail(FAILURE_TEXT.tooLong);
      else fail(FAILURE_TEXT.error);
    } catch (error) {
      fail(
        error instanceof Error && error.name === "TimeoutError"
          ? FAILURE_TEXT.timeout
          : FAILURE_TEXT.error,
      );
    } finally {
      inFlight.current = false;
      setPending(false);
    }
    if (failures.current >= MAX_FAILURES) onFallback("unavailable");
  }

  function send(text: string) {
    const question = text.trim().slice(0, MAX_CHARS);
    if (!question || inFlight.current) return;
    // A new question replaces one that failed, so the turns keep alternating.
    const history = failure ? messages.slice(0, -1) : messages;
    setMessages([...history, { id: nextId.current++, role: "user", content: question }]);
    setDraft("");
    void ask(question, history);
  }

  function retry() {
    if (!failure || inFlight.current) return;
    // The failed question is already the last message; resend it with the history before it.
    void ask(failure.question, messages.slice(0, -1));
  }

  function clear() {
    if (inFlight.current) return;
    setMessages([]);
    setFailure(null);
    setDraft("");
    failures.current = 0;
    setAnnouncement("Chat cleared.");
    inputRef.current?.focus();
  }

  return (
    <div className="mini-ai-preview mini-ai-live" aria-label="Ask Faizan AI (AI-powered)">
      <div className="mini-ai-heading">
        <div className="mini-ai-identity">
          <span className="mini-ai-logo" aria-hidden="true">
            ✳
          </span>
          <span>
            <strong>Ask Faizan AI</strong>
            <small>AI-powered portfolio guide</small>
          </span>
        </div>
        <span className="mini-ai-live-pill" title="Answers are generated by AI">
          <span className="mini-ai-live-dot" aria-hidden="true"></span>AI
        </span>
      </div>
      <div
        ref={threadRef}
        className="mini-ai-conversation mini-ai-thread"
        role="region"
        aria-label="Conversation with Ask Faizan AI"
        tabIndex={0}
      >
        <div className="mini-ai-note">Get a quick introduction to my experience.</div>
        <div className="mini-ai-answer-line mini-ai-welcome">
          <span className="mini-ai-spark" aria-hidden="true">
            ✳
          </span>
          <div className="mini-ai-bubble assistant-bubble">
            Hi! I’m an AI assistant for Faizan Ali’s portfolio. Ask me about his experience, skills,
            projects or how to get in touch.
          </div>
        </div>
        {messages.map((message) =>
          message.role === "user" ? (
            <div key={message.id} className="mini-ai-bubble user-bubble mini-ai-user-turn">
              <span className="sr-only">You asked: </span>
              {message.content}
            </div>
          ) : (
            <div key={message.id} className="mini-ai-answer-line">
              <span className="mini-ai-spark" aria-hidden="true">
                ✳
              </span>
              <div className="mini-ai-bubble assistant-bubble answer-updating">
                <span className="sr-only">Ask Faizan AI: </span>
                <span className="mini-ai-answer-text">{message.content}</span>
                {message.links.length > 0 && (
                  <span className="mini-ai-links">
                    {message.links.map((id) => (
                      <AnswerLink key={id} id={id} />
                    ))}
                  </span>
                )}
              </div>
            </div>
          ),
        )}
        {pending && (
          <div className="mini-ai-answer-line">
            <span className="mini-ai-spark" aria-hidden="true">
              ✳
            </span>
            <div className="mini-ai-bubble assistant-bubble mini-ai-typing">
              <span className="sr-only">Ask Faizan AI is answering…</span>
              <span className="mini-ai-typing-dot" aria-hidden="true"></span>
              <span className="mini-ai-typing-dot" aria-hidden="true"></span>
              <span className="mini-ai-typing-dot" aria-hidden="true"></span>
            </div>
          </div>
        )}
        {failure && !pending && (
          <div className="mini-ai-answer-line">
            <span className="mini-ai-spark" aria-hidden="true">
              ✳
            </span>
            <div className="mini-ai-bubble assistant-bubble mini-ai-failure">
              {failure.text}
              {failure.text !== FAILURE_TEXT.history && failure.text !== FAILURE_TEXT.tooLong && (
                <button type="button" className="mini-ai-retry" onClick={retry}>
                  Retry
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
      <div className="mini-ai-suggestions" aria-label="Try example questions">
        <span className="mini-ai-suggest-label">EXPLORE A QUESTION</span>
        <div className="mini-ai-chips">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.key}
              type="button"
              className="mini-ai-question"
              data-ai-question={suggestion.key}
              disabled={pending}
              onClick={() => send(suggestion.question)}
            >
              {suggestion.label}
            </button>
          ))}
        </div>
        <form
          className="mini-ai-form"
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
        >
          <label htmlFor="ask-faizan-question" className="sr-only">
            Ask a question about Faizan
          </label>
          <input
            ref={inputRef}
            id="ask-faizan-question"
            className="mini-ai-input"
            type="text"
            value={draft}
            maxLength={MAX_CHARS}
            autoComplete="off"
            placeholder="Ask about his experience, skills or projects…"
            aria-describedby="ask-faizan-privacy"
            onChange={(event) => setDraft(event.target.value)}
          />
          <button
            type="submit"
            className="mini-ai-send"
            disabled={pending || !draft.trim()}
            aria-label="Send question"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">
              <path
                d="M5 12h13M13 6l6 6-6 6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </form>
        <p className="mini-ai-privacy" id="ask-faizan-privacy">
          Questions are processed by an external AI provider (Groq). Please don’t share personal or
          sensitive information. Answers may contain mistakes.
        </p>
      </div>
      <div className="mini-ai-footer">
        <span>
          <span className="mini-ai-footer-dot" aria-hidden="true"></span> AI-generated answers ·
          Based on Faizan’s public portfolio
        </span>
        <span className="mini-ai-footer-actions">
          {messages.length > 0 && (
            <button type="button" className="mini-ai-clear" onClick={clear} disabled={pending}>
              Clear chat
            </button>
          )}
          <Link href="/contact">
            Contact Faizan <span aria-hidden="true">↗</span>
          </Link>
        </span>
      </div>
    </div>
  );
}

function AnswerLink({ id }: { id: AskLinkId }) {
  const { label, href, external } = ASK_LINKS[id];
  if (external)
    return (
      <a className="mini-ai-link" href={href} target="_blank" rel="noopener noreferrer">
        {label} <span aria-hidden="true">↗</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  if (href.startsWith("mailto:"))
    return (
      <a className="mini-ai-link" href={href}>
        {label}
      </a>
    );
  return (
    <Link className="mini-ai-link" href={href}>
      {label} <span aria-hidden="true">→</span>
    </Link>
  );
}
