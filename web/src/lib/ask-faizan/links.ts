import {
  CV_FILE,
  GITHUB_PROFILE_URL,
  LINKEDIN_PROFILE_URL,
  PUBLIC_EMAIL,
  WHATSAPP_URL,
} from "@/lib/site";

// The only destinations Ask Faizan AI may suggest. The server returns link ids, never
// URLs; the browser renders only ids it finds here. Model-written URLs are never made
// clickable. Shared by the API route and the chat card (no secrets in this file).
export type AskLinkId =
  | "home"
  | "about"
  | "experience"
  | "projects"
  | "case-study"
  | "contact"
  | "faq"
  | "cv"
  | "linkedin"
  | "github"
  | "whatsapp"
  | "email";

export type AskLink = { label: string; href: string; external: boolean };

export const ASK_LINKS: Record<AskLinkId, AskLink> = {
  home: { label: "Home", href: "/", external: false },
  about: { label: "About", href: "/about", external: false },
  experience: { label: "Experience", href: "/experience", external: false },
  projects: { label: "Projects", href: "/projects", external: false },
  "case-study": {
    label: "Portfolio case study",
    href: "/projects/personal-portfolio",
    external: false,
  },
  contact: { label: "Contact page", href: "/contact", external: false },
  faq: { label: "FAQ", href: "/faq", external: false },
  // CV_FILE is set (lib/site.ts); "/contact" is never reached while it is.
  cv: { label: "View CV (PDF)", href: CV_FILE ?? "/contact", external: true },
  linkedin: { label: "LinkedIn", href: LINKEDIN_PROFILE_URL, external: true },
  github: { label: "GitHub", href: GITHUB_PROFILE_URL, external: true },
  whatsapp: { label: "WhatsApp", href: WHATSAPP_URL, external: true },
  // The same mailto the Contact page's email options use.
  email: { label: "Email", href: `mailto:${PUBLIC_EMAIL}`, external: false },
};

export const ASK_LINK_IDS = Object.keys(ASK_LINKS) as AskLinkId[];
export const isAskLinkId = (value: unknown): value is AskLinkId =>
  typeof value === "string" && Object.hasOwn(ASK_LINKS, value);
