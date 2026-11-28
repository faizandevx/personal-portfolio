// FAQ questions and answers (design-reference/faq.html). Answers that described the
// design preview are reworded for visitors; the others are V21's. The AI assistant
// answer depends on whether Ask Faizan AI is live (faqsFor, decided at build time).
export type Faq = { question: string; answer: string };

const AI_ANSWER_LIVE =
  "No. “Ask Faizan AI” on the homepage is an AI assistant that answers questions using only the public information in this portfolio. Its answers are AI-generated and may contain mistakes, so it isn’t a replacement for contacting Faizan directly. When the AI is unavailable, it shows pre-written answers instead.";

export const faqs: Faq[] = [
  {
    question: "What kind of work does Faizan do?",
    answer:
      "I work across full-stack software development, API integrations, and technology project delivery, with experience in digital banking and software engineering.",
  },
  {
    question: "Which technologies does Faizan work with?",
    answer:
      "My development experience includes JavaScript, TypeScript, React, Next.js, Node.js, REST APIs, relational and NoSQL databases, Git, and Docker. Refer to the Skills section for the current list.",
  },
  {
    question: "Can I explore Faizan’s projects?",
    answer:
      "Yes. Browse the Projects page for selected work and its case study. Some work uses private repositories or cannot disclose confidential implementation details.",
  },
  {
    question: "Is Faizan open to remote or international opportunities?",
    answer:
      "I welcome conversations about suitable remote, on-site, and international roles or collaborations. Please contact me for current availability and location arrangements.",
  },
  {
    question: "How can I get Faizan’s resume?",
    answer:
      "Use the “CV” button in the navigation, or “Download CV” on the homepage or the Experience page, to download my CV as a PDF.",
  },
  {
    question: "How can I contact Faizan directly?",
    answer:
      "Use the Contact page, email me at faizandevx@gmail.com, or message me on WhatsApp at +92 347 3057550.",
  },
  {
    question: "Is the AI assistant a real person?",
    answer:
      "No. “Ask Faizan AI” on the homepage is a scripted demo with pre-written answers about this portfolio. It isn’t a live AI, and it isn’t a replacement for contacting Faizan directly.",
  },
  {
    question: "Does Faizan share the source code for all projects?",
    answer:
      "No. Public projects may link to GitHub, while private, client, or banking projects may only have authorized summaries and non-confidential case studies.",
  },
];

export const faqsFor = (liveAi: boolean): Faq[] =>
  liveAi
    ? faqs.map((faq) =>
        faq.question === "Is the AI assistant a real person?"
          ? { ...faq, answer: AI_ANSWER_LIVE }
          : faq,
      )
    : faqs;
