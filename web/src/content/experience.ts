// Professional experience: the About page career cards (V21
// design-reference/about.html) and the Experience timeline (experience.html),
// which uses V21's own shorter employer name, dates and description.
import type { Employer } from "@/components/ui/EmployerLink";

export type Job = {
  index: string; // card label, e.g. "02 / BANKING"
  dates: string;
  mark: string; // decorative card symbol
  role: string;
  organisation: string;
  summary: string;
  tags: string[];
  employer: string;
  employerLink: Employer; // the employer's website (EmployerLink)
  timelineDates: string;
  timelineSummary: string;
  timelineDetail: string; // from the public CV, with the exclusions in lib/ask-faizan/knowledge.ts
};

export const jobs: Job[] = [
  {
    index: "02 / BANKING",
    dates: "Jan – Oct 2026",
    mark: "↗",
    role: "IT Project Manager",
    organisation: "Aman Bank for Commerce & Investment",
    summary:
      "Coordinated digital banking technology projects across stakeholders, development teams and external vendors, with a focus on planning, testing and delivery.",
    tags: ["Digital banking", "Project delivery", "Cross-functional work"],
    employer: "Aman Bank",
    employerLink: "amanBank",
    timelineDates: "Jan 2026 – Oct 2026",
    timelineSummary:
      "Digital banking project coordination, vendor delivery, API integration discussions, testing and production readiness.",
    timelineDetail:
      "I took vendor-delivered digital banking projects to production: holding vendors to agreed scope, timelines and testing standards, coordinating REST and SOAP API integration testing, preparing test procedures and pre-go-live checklists, validating releases in UAT and tracking risks and issues to closure.",
  },
  {
    index: "01 / ENGINEERING",
    dates: "Mar – Dec 2025",
    mark: "⌘",
    role: "Software Developer",
    organisation: "AlphaSoft360",
    summary:
      "Developed practical application features while strengthening my software engineering, debugging and development workflow foundations.",
    tags: ["Application development", "Problem solving", "Engineering"],
    employer: "AlphaSoft360",
    employerLink: "alphasoft360",
    timelineDates: "Mar 2025 – Dec 2025",
    timelineSummary:
      "Application development work across software features, backend and frontend development practices.",
    timelineDetail:
      "I developed full-stack web modules and eCommerce features with PHP, Laravel, Symfony, Next.js and Tailwind CSS, built REST APIs connecting interfaces to business logic and MySQL databases, and turned Figma designs into responsive interfaces through code reviews and sprints.",
  },
];
