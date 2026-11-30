"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SCRIPTED, SCRIPTED_KEYS, type ScriptedKey } from "@/content/ask-faizan";

// The V21 "Ask Faizan AI" scripted demo (design-reference/index.html + app.js): the
// three answers are pre-written, and no AI model or external service is called. The
// card says so in its subtitle and footer, and after a fallback from the live chat its
// note says why (CLAUDE.md change 33).
// - variant "card": the homepage card, with V21's markup and ids, unchanged.
// - variant "panel": the floating widget's panel (change 34), without the V21 ids (both
//   can be on the homepage) and with a close button in the heading.

type ScriptedPreviewProps = {
  note: string | null;
  variant: "card" | "panel";
  headerAction?: React.ReactNode;
};

export default function ScriptedPreview({ note, variant, headerAction }: ScriptedPreviewProps) {
  const [selected, setSelected] = useState<ScriptedKey>("work");
  // Counts clicks so the V21 answer animation replays on every choice.
  const [answerVersion, setAnswerVersion] = useState(0);
  const answerRef = useRef<HTMLDivElement>(null);
  const card = variant === "card";

  useEffect(() => {
    if (answerVersion === 0) return;
    // Restart the CSS animation (V21 removes and re-adds .answer-updating).
    answerRef.current?.getAnimations().forEach((animation) => {
      animation.cancel();
      animation.play();
    });
  }, [answerVersion]);

  const { question, answer } = SCRIPTED[selected];
  const pill = <span className="mini-ai-demo-pill">DEMO</span>;

  return (
    <div
      className={card ? "mini-ai-preview" : "mini-ai-preview mini-ai-in-panel"}
      aria-label={card ? "Ask Faizan AI (scripted demo)" : undefined}
    >
      <div className="mini-ai-heading">
        <div className="mini-ai-identity">
          <span className="mini-ai-logo" aria-hidden="true">
            ✳
          </span>
          <span>
            <strong id={card ? undefined : "ask-faizan-panel-title"}>Ask Faizan AI</strong>
            <small>Portfolio guide · Scripted demo</small>
          </span>
        </div>
        {card ? (
          pill
        ) : (
          <span className="mini-ai-heading-end">
            {pill}
            {headerAction}
          </span>
        )}
      </div>
      <div className="mini-ai-conversation">
        <div className="mini-ai-note">{note ?? "Get a quick introduction to my experience."}</div>
        <div className="mini-ai-bubble user-bubble" id={card ? "miniAiQuestion" : undefined}>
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
            id={card ? "miniAiAnswer" : undefined}
            aria-live="polite"
          >
            {answer}
          </div>
        </div>
      </div>
      <div className="mini-ai-suggestions" aria-label="Try example questions">
        <span className="mini-ai-suggest-label">EXPLORE A QUESTION</span>
        <div className="mini-ai-chips">
          {SCRIPTED_KEYS.map((key) => (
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
              {SCRIPTED[key].label}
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
