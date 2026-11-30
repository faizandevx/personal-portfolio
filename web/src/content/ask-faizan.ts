import { WHATSAPP_NUMBER } from "@/lib/site";

// Ask Faizan AI's suggestion questions and the scripted demo's pre-written answers
// (V21 design-reference/app.js, with the approved corrections of CLAUDE.md changes 17
// and 30). The live chat asks the same three questions of the AI.
export const SCRIPTED = {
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

export type ScriptedKey = keyof typeof SCRIPTED;
export const SCRIPTED_KEYS = Object.keys(SCRIPTED) as ScriptedKey[];

export type FallbackReason = "rate_limited" | "quota" | "unavailable";

// Why the live chat switched to the scripted demo.
export const FALLBACK_NOTES: Record<FallbackReason, string> = {
  rate_limited:
    "You’ve reached the limit for AI questions for now, so these are pre-written answers.",
  quota: "Live AI answers have reached today’s limit, so these are pre-written answers.",
  unavailable: "Live AI answers are unavailable right now, so these are pre-written answers.",
};
