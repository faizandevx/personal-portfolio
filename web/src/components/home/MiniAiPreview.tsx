"use client";

import AskFaizanChat from "@/components/ask-faizan/AskFaizanChat";
import ScriptedPreview from "@/components/ask-faizan/ScriptedPreview";
import { FALLBACK_NOTES } from "@/content/ask-faizan";
import { useAskFaizan } from "@/context/AskFaizanContext";

// The V21 "Ask Faizan AI" card on the homepage (design-reference/index.html + app.js).
// - live (set at build time when Groq and Upstash are configured): the AI chat, sharing
//   the site-wide conversation with the floating widget (AskFaizanContext).
// - otherwise, or when the AI is unavailable, rate-limited or out of its daily budget:
//   the scripted demo, whose note then says why. The fallback is remembered for this
//   browser session (until the limit resets), so the page doesn't keep sending requests.
export default function MiniAiPreview() {
  const { live, fallback } = useAskFaizan();
  if (live && !fallback) return <AskFaizanChat variant="card" />;
  return <ScriptedPreview variant="card" note={fallback ? FALLBACK_NOTES[fallback] : null} />;
}
