"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { FALLBACK_NOTES, type FallbackReason } from "@/content/ask-faizan";
import { isAskLinkId, type AskLinkId } from "@/lib/ask-faizan/links";

// One Ask Faizan AI conversation for the whole site (approved 2026-11-29, CLAUDE.md
// change 34). The homepage card and the floating widget both render this state, so a
// conversation started in one continues in the other, also across client-side
// navigation (the provider sits in the root layout). It lives only in memory: a full
// reload ends it, and Clear chat empties it everywhere. Only one request can be in
// flight, whichever interface sent it. Nothing is stored except the fallback marker
// in sessionStorage (no messages).
//
// live is decided at build time (Groq and Upstash configured). Without it the provider
// renders nothing of its own and the card stays the scripted demo.

export const MAX_CHARS = 500;
// The API accepts at most 8 messages: the last 7 of the conversation plus the question.
const HISTORY = 7;
const CLIENT_TIMEOUT_MS = 25_000;
// After this many failures in a row, the chat falls back to the scripted demo.
const MAX_FAILURES = 3;
const FALLBACK_KEY = "ask-faizan-fallback";

export type Message =
  | { id: number; role: "user"; content: string }
  | { id: number; role: "assistant"; content: string; signature: string; links: AskLinkId[] };

export type Failure = { text: string; question: string; retryable: boolean };

const FAILURE_TEXT = {
  busy: "Ask Faizan AI is busy right now. Please try again in a minute.",
  timeout: "That took too long to answer. Please try again.",
  error: "Ask Faizan AI couldn’t answer just now. Please try again.",
  history: "This conversation couldn’t continue. Please clear the chat and ask again.",
  tooLong: `Please keep your question under ${MAX_CHARS} characters.`,
};

type AskFaizanState = {
  live: boolean;
  fallback: FallbackReason | null;
  messages: Message[];
  pending: boolean;
  failure: Failure | null;
  // Returns false when the question was empty or another request is in flight.
  send: (text: string) => boolean;
  retry: () => void;
  clear: () => void;
};

const AskFaizanContext = createContext<AskFaizanState | null>(null);

export function useAskFaizan() {
  const context = useContext(AskFaizanContext);
  if (!context) throw new Error("useAskFaizan must be used inside AskFaizanProvider");
  return context;
}

function storedFallback(): FallbackReason | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(FALLBACK_KEY) ?? "null") as {
      reason?: FallbackReason;
      until?: number;
    } | null;
    if (saved?.reason && saved.reason in FALLBACK_NOTES && Number(saved.until) > Date.now())
      return saved.reason;
  } catch {
    // Storage blocked: the fallback lasts until the page is reloaded.
  }
  return null;
}

export function AskFaizanProvider({
  live,
  children,
}: {
  live: boolean;
  children: React.ReactNode;
}) {
  const [fallback, setFallback] = useState<FallbackReason | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const failures = useRef(0);
  const nextId = useRef(1);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!live) return;
    const saved = storedFallback();
    // Deferred so that the switch happens after hydration, never during it.
    if (saved) queueMicrotask(() => setFallback(saved));
  }, [live]);

  const fallBack = useCallback((reason: FallbackReason, retryAfter?: number) => {
    const seconds = Math.min(Math.max(retryAfter ?? 600, 60), 86_400);
    try {
      sessionStorage.setItem(
        FALLBACK_KEY,
        JSON.stringify({ reason, until: Date.now() + seconds * 1000 }),
      );
    } catch {
      // Storage blocked: remembered until the page is reloaded.
    }
    setFallback(reason);
    // Announced after the switch, so screen readers hear why the chat changed.
    setTimeout(() => setAnnouncement(FALLBACK_NOTES[reason]), 150);
  }, []);

  const ask = useCallback(
    async (question: string, history: Message[]) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setPending(true);
      setFailure(null);
      setAnnouncement("Ask Faizan AI is answering…");
      const fail = (text: string, retryable = true) => {
        failures.current += 1;
        setFailure({ text, question, retryable });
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
          const answer = data.answer;
          const signature = data.signature;
          const links = Array.isArray(data.links) ? data.links.filter(isAskLinkId).slice(0, 3) : [];
          setMessages((current) => [
            ...current,
            { id: nextId.current++, role: "assistant", content: answer, signature, links },
          ]);
          setAnnouncement(`Ask Faizan AI: ${answer}`);
          return;
        }
        const error = data?.error;
        const retryAfter = typeof data?.retryAfter === "number" ? data.retryAfter : undefined;
        if (error === "rate_limited" || error === "quota") return fallBack(error, retryAfter);
        if (response.status === 503) return fallBack("unavailable");
        if (error === "busy" || error === "in_progress") fail(FAILURE_TEXT.busy);
        else if (error === "timeout") fail(FAILURE_TEXT.timeout);
        else if (error === "invalid_history") fail(FAILURE_TEXT.history, false);
        else if (error === "too_long") fail(FAILURE_TEXT.tooLong, false);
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
      if (failures.current >= MAX_FAILURES) fallBack("unavailable");
    },
    [fallBack],
  );

  const send = useCallback(
    (text: string) => {
      const question = text.trim().slice(0, MAX_CHARS);
      if (!question || inFlight.current) return false;
      // A new question replaces one that failed, so the turns keep alternating.
      const history = failure ? messages.slice(0, -1) : messages;
      setMessages([...history, { id: nextId.current++, role: "user", content: question }]);
      void ask(question, history);
      return true;
    },
    [ask, failure, messages],
  );

  const retry = useCallback(() => {
    if (!failure || inFlight.current) return;
    // The failed question is already the last message; resend it with the history before it.
    void ask(failure.question, messages.slice(0, -1));
  }, [ask, failure, messages]);

  const clear = useCallback(() => {
    if (inFlight.current) return;
    setMessages([]);
    setFailure(null);
    failures.current = 0;
    setAnnouncement("Chat cleared.");
  }, []);

  return (
    <AskFaizanContext.Provider
      value={{ live, fallback, messages, pending, failure, send, retry, clear }}
    >
      {children}
      {/* One announcer for both interfaces, so nothing is read out twice. */}
      {live && (
        <p id="ask-faizan-status" className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      )}
    </AskFaizanContext.Provider>
  );
}
