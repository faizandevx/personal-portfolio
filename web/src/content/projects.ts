// Publicly showcased projects. Every statement here is verified against this
// repository. Do not add projects or details that have not been approved.
export type Project = {
  slug: string;
  type: string; // card label
  title: string;
  metaTitle: string; // page title, before " | Faizan Ali"
  titleLead: string; // case-study heading, before the accent
  titleAccent: string;
  summary: string;
  intro: string;
  overview: string;
  architecture: string;
  results: string;
  repositoryUrl: string;
};

export const projects: Project[] = [
  {
    slug: "personal-portfolio",
    type: "Web project",
    title: "Personal Portfolio",
    metaTitle: "Personal Portfolio: Next.js Case Study",
    titleLead: "Personal",
    titleAccent: "Portfolio.",
    summary:
      "A responsive Next.js portfolio with dark and light themes, accessible navigation and automated visual regression testing.",
    intro: "The design and engineering behind this website.",
    overview:
      "A personal portfolio migrated from an approved static design to Next.js, one phase at a time, while preserving the original look. The site has seven pages, dark and light themes, a downloadable CV, a contact form and Ask Faizan AI, an assistant that answers questions about my public portfolio.",
    architecture:
      "Next.js App Router, React and strict TypeScript, using the original stylesheet alongside Tailwind CSS. Pages are prerendered and deployed on Vercel; server routes handle the contact form and the AI assistant, which uses Groq with rate limiting.",
    results:
      "Pages are compared with the approved design in both themes across eight screen widths, and tested for keyboard use and WCAG 2.1 AA issues with automated checks. More than 1,200 automated regression checks cover layout, styles, links, focus handling and interactions.",
    repositoryUrl: "https://github.com/faizandevx/personal-portfolio",
  },
];

export const findProject = (slug: string) => projects.find((project) => project.slug === slug);
