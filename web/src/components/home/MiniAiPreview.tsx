"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AskFaizanChat, { type FallbackReason } from "@/components/home/AskFaizanChat";
import { WHATSAPP_NUMBER } from "@/lib/site";

// The V21 "Ask Faizan AI" card (design-reference/index.html + app.js).
// - live (set at build time when Groq and Upstash are configured): the AI chat
//   (AskFaizanChat).
// - otherwise, or when the AI is unavailable, rate-limited or out of its daily budget:
//   the scripted demo. The three answers below are pre-written, and no AI model or
//   external service is called. The card says so in its subtitle and footer, and after
//   a fallback its note says why. The fallback is remembered for this browser session
//   (until the limit resets), so the page doesn't keep sending requests.
const scripted = {
  work: {
    label: "✦ What does he build?",
    question: "What can Faizan help build?",
    answer:
      "Faizan works across full-stack applications, API integrations, and technology project delivery, including digital banking solutions.",
  },
  banking: {
    label: "Banking experience",
    question: "What is his banking experience?",
    answer:
      "He has worked on digital banking projects involving customer channels, service integrations, and coordination across technical teams.",
  },
  contact: {
    label: "How to connect?",
    question: "How can I get in touch?",
    answer: `You can reach Faizan by email through the Contact page, or use Let’s Chat to message him on WhatsApp at ${WHATSAPP_NUMBER}.`,
  },
} as const;

type QuestionKey = keyof typeof scripted;
const questionKeys = Object.keys(scripted) as QuestionKey[];

const FALLBACK_KEY = "ask-faizan-fallback";
const FALLBACK_NOTES: Record<FallbackReason, string> = {
  rate_limited:
    "You’ve reached the limit for AI questions for now, so these are pre-written answers.",
  quota: "Live AI answers have reached today’s limit, so these are pre-written answers.",
  unavailable: "Live AI answers are unavailable right now, so these are pre-written answers.",
};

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

export default function MiniAiPreview({ live = false }: { live?: boolean }) {
  const [fallback, setFallback] = useState<FallbackReason | null>(null);

  useEffect(() => {
    if (!live) return;
    const saved = storedFallback();
    // Deferred so that the switch happens after hydration, never during it.
    if (saved) queueMicrotask(() => setFallback(saved));
  }, [live]);

  if (live && !fallback)
    return (
      <AskFaizanChat
        suggestions={questionKeys.map((key) => ({ key, ...scripted[key] }))}
        onFallback={(reason, retryAfter) => {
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
        }}
      />
    );
  return <ScriptedPreview note={fallback ? FALLBACK_NOTES[fallback] : null} />;
}

function ScriptedPreview({ note }: { note: string | null }) {
  const [announcement, setAnnouncement] = useState("");
  // Announce why the card changed. The live region exists before its text arrives, so
  // screen readers read it out.
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setAnnouncement(note), 150);
    return () => clearTimeout(timer);
  }, [note]);

  const [selected, setSelected] = useState<QuestionKey>("work");
  // Counts clicks so the V21 answer animation replays on every choice.
  const [answerVersion, setAnswerVersion] = useState(0);
  const answerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (answerVersion === 0) return;
    // Restart the CSS animation (V21 removes and re-adds .answer-updating).
    answerRef.current?.getAnimations().forEach((animation) => {
      animation.cancel();
      animation.play();
    });
  }, [answerVersion]);

  const { question, answer } = scripted[selected];

  return (
    <div className="mini-ai-preview" aria-label="Ask Faizan AI (scripted demo)">
      <div className="mini-ai-heading">
        <div className="mini-ai-identity">
          <span className="mini-ai-logo" aria-hidden="true">
            ✳
          </span>
          <span>
            <strong>Ask Faizan AI</strong>
            <small>Portfolio guide · Scripted demo</small>
          </span>
        </div>
        <span className="mini-ai-demo-pill">DEMO</span>
      </div>
      <div className="mini-ai-conversation">
        {note && (
          <p className="sr-only" role="status">
            {announcement}
          </p>
        )}
        <div className="mini-ai-note">{note ?? "Get a quick introduction to my experience."}</div>
        <div className="mini-ai-bubble user-bubble" id="miniAiQuestion">
          {question}
        </div>
        <div className="mini-ai-answer-line">
          <span className="mini-ai-spark" aria-hidden="true">
            ✳
          </span>
          <div
            ref={answerRef}
            className={
              answerVersion > 0
                ? "mini-ai-bubble assistant-bubble answer-updating"
                : "mini-ai-bubble assistant-bubble"
            }
            id="miniAiAnswer"
            aria-live="polite"
          >
            {answer}
          </div>
        </div>
      </div>
      <div className="mini-ai-suggestions" aria-label="Try example questions">
        <span className="mini-ai-suggest-label">EXPLORE A QUESTION</span>
        <div className="mini-ai-chips">
          {questionKeys.map((key) => (
            <button
              key={key}
              type="button"
              className={key === selected ? "mini-ai-question is-selected" : "mini-ai-question"}
              data-ai-question={key}
              aria-pressed={key === selected}
              onClick={() => {
                setSelected(key);
                setAnswerVersion((version) => version + 1);
              }}
            >
              {scripted[key].label}
            </button>
          ))}
        </div>
      </div>
      <div className="mini-ai-footer">
        <span>
          <span className="mini-ai-footer-dot" aria-hidden="true"></span> Scripted responses · No
          live AI yet
        </span>
        <Link href="/contact">
          Contact Faizan <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </div>
  );
}
