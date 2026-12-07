# CLAUDE.md — working rules for this repository

Project: personal portfolio for **Faizan Ali — Software Engineer & IT Project Manager**.
This is a migration of the approved V21 static design (`design-reference/`) to Next.js in `web/`.
See `README.md` for commands and phase status.

## Communication preference (set by the user on 2026-11-28)

- Talk to the user in **Roman Urdu**: explanations, progress updates, questions and final reports.
- Code, variable names, comments, documentation, website UI text, error messages and tests stay in
  professional **English**.
- Never add Roman Urdu (or other extra-language) content to the website unless the user
  specifically asks for a content-language change. Ask Faizan AI answers in English by default.
- Keep replies concise and professional; avoid unnecessary explanation.

## Non-negotiable rules

1. **`design-reference/` is read-only.** Never edit, move, rename, reformat or delete anything in
   it, including the ZIP. Tests may only read it and serve it (`npm run reference`).
2. **Work one phase at a time.** Do only the phase the user has authorised. At the end of each
   phase, report the files changed, the commands, and the build/lint/typecheck/test results, then
   **stop and wait for approval**.
3. **Preserve the approved design.** Do not change the header, footer, page layouts, colour
   schemes, animations or responsive behaviour. Make no unnecessary visual changes.
4. **No extra chrome.** Never add an extra header, toolbar, navigation layer or review control.
   The site has one navigation bar. Like the reference, it is rendered as a hero header that
   glides away and a floating header that slides in after the hero. That two-stage behaviour is
   the approved sticky behaviour.
5. **No fake functionality.** Demo-only features (contact delivery, AI) must be clearly marked as
   unavailable or scripted until they are really connected. The CV download and WhatsApp are
   connected (changes 24 and 30). Contact delivery is built (change 31) but says "sent" only after
   the email provider accepts a message; without a key the form stays mailto. Ask Faizan AI is
   live only when Groq and Upstash are configured (change 33); otherwise, and whenever the AI is
   unavailable or over its limits, the card is the clearly labelled scripted demo.
6. **No confidential data.** Never publish private repository URLs, client or banking
   implementation details, internal names, or credentials. Private projects get summaries only.
7. **Keep the docs accurate.** Update `README.md` (phase status, commands, structure) and this
   file at the end of every phase.

## CSS strategy (hybrid)

- `web/src/app/globals.css` imports Tailwind's **theme and utilities layers only**. Preflight is
  deliberately left out because it would reset styles the V21 CSS relies on.
- In Phase 1 the approved `styles.css` is copied **intact, as one file, in its original source
  order** to `web/src/styles/legacy/styles.css`. It is imported after Tailwind and left
  **unlayered**, so it always wins over utilities. Prettier ignores that folder.
- **Source of truth for byte-identity is the V21 ZIP** (`design-reference/Faizan_Ali_Portfolio_Multipage_V21.zip`).
  Every extracted file in `design-reference/` and `web/src/styles/legacy/styles.css` must match it
  exactly. The root `.prettierignore` stops editor format-on-save or "Format Document" from
  touching `design-reference/` and `web/src/styles/legacy/`.
- **Build-compatibility fixes** (Phase 2 Step 2A). Neither one changes the design:
  - `globals.css` has `@source not inline("container")` and `@source not inline("visible")`.
    These are the only V21 class names that are also Tailwind utilities (checked against every
    class in `design-reference/`). Tailwind's `.container` added a `max-width` that narrowed
    every V21 container at 840–1023px.
  - `web/src/styles/legacy-compat.css` is imported right after the legacy file. It re-declares
    V21 values that Lightning CSS drops. Currently that is the two navbar `backdrop-filter` rules,
    where the `backdrop-filter` + `-webkit-backdrop-filter` pair was collapsed to the prefixed
    form only, which Chrome ignores. Only exact V21 values go there, never design changes.
- Do not split or rewrite the legacy CSS early. A later, gradual Tailwind conversion happens one
  component at a time, and only when the screenshot parity tests still pass.
- Keep the reference DOM structure. Selectors depend on it: `.inside-hero:has(+ …)`,
  `.v21-step:nth-child(n)`, child combinators (`>`), `body.menu-open`. Use fragments, not wrapper
  divs.
- Font: the reference font stack is used as-is (Inter → system-ui). Do not add `next/font` or web
  fonts without approval.

## Review-only elements (not ported)

These are not ported: the "Design preview" note ribbon, the Home "PREVIEW THE LOOK" A/B switch
and second-photo panel, the photo-upload controls, and "design preview" disclaimer wording.

Approved UI that is kept: the CV button, the WhatsApp button, the scripted "Ask Faizan AI" card
(labelled as scripted), the contact form, and the photo panel frame. Each one gets honest
not-yet-available behaviour until it is connected (CV: change 24, WhatsApp: change 30).

## Approved design changes (apply only in the named phase)

These are user-approved deviations from V21. Parity tests must mask them and list them as
intentional differences.

**Phase 2: Home page** (approved 2026-11-02; do NOT apply earlier)

1. Remove the `01 /`, `02 /`, `03 /`, `04 /` numbering from the four homepage section labels
   (eyebrows). They read ABOUT ME, SELECTED WORK, EXPERTISE and CONTACT.
2. Make those four eyebrow labels consistently a little larger, about 15–16px (V21 uses 11px).
   Keep every other eyebrow style (orange colour, uppercase, letter-spacing, weight). Do not resize
   the main headings.
3. Remove the "Tech visual / Second photo" toggle, the "PREVIEW THE LOOK" caption and the
   second-photo panel from the homepage About section. Keep the approved Tech Visual (`tech-v16`)
   unchanged.
4. Housekeeping (not a design change): remove the TEMPORARY scroll-test spacer `<section>` in
   `web/src/app/page.tsx` that was added in Phase 1 Step F. (Done in Step 2B.)
5. Hero photo panel (approved 2026-11-03; the label was replaced by the photo in change 25).
   Keep the V21 frame and avatar outline. Remove the
   upload control, the instructions and the "Photo-ready hero" tag. Show only the label
   "Professional photo coming soon", slightly smaller and muted (14px, or 13px at ≤620px; weight
   600; `--muted`).

6. Home About spacing refinement (approved 2026-11-03), scoped to `.about-home-v15`:
   - The label row's gap drops from 24px to 14px.
   - The columns are top-aligned instead of centred. Centring had pushed the heading 49–75px
     below the label on desktop.
   - Paragraphs are capped at `35em` (V21: 610px).

   Heading size, text, colours and the Tech Visual are unchanged.

7. Home About employer links (approved 2026-11-03):
   - The name "AlphaSoft K60" is corrected to **AlphaSoft360**.
   - **AlphaSoft360** (`https://www.alphasoft360.com/`) and **Aman Bank**
     (`https://www.aman-bank.com/`) become external links. They open in a new tab with
     `rel="noopener noreferrer"`, and each has a visually hidden "(opens in a new tab)".
   - They stay bold and turn orange on hover and keyboard focus, with a 0.22s transition that
     is turned off for reduced motion.

8. Home Contact wording (approved 2026-11-03). This replaces review-only text with honest text
   for visitors:
   - **WhatsApp modal body** (until change 30 removed the modal): "WhatsApp chat isn't available
     yet. In the meantime, you're welcome to get in touch through the Contact page or by email at
     faizandevx@gmail.com."
   - **Ask Faizan AI subtitle:** "Portfolio guide · Scripted demo".
   - **Hidden accessible labels:** "Ask Faizan AI (scripted demo)", and "Let's Chat on WhatsApp
     (coming soon)" until change 30.
   - Never add a live AI call, or any WhatsApp number other than change 30's, without approval.

**Phase 6: homepage accessibility** (approved 2026-11-03)

9. WCAG 2.1 AA fixes. The approved V21 look is otherwise unchanged.
   - **Light theme only:** orange text uses `--orange: #b84604` (normal text, 4.75:1 or more).
     Large headline accents (`h1 .line-accent`, `h2 .accent`, `.tech-v16-heading span`,
     `.footer-reference-brand span`) use `--orange-large: #e56122` (3.06:1 or more). Both keep
     V21's OKLCH hue and chroma (h 42.3, C 0.179); only the lightness is lower.
   - Decorative orange (dots, underlines, dividers, the avatar outline) is reset to
     `--orange-brand: #f97338`. Buttons and the dark theme are unchanged.
   - The light-theme footer timezone has `opacity: 1` (4.75:1).
   - The pending footer LinkedIn icon is `role="img"`. It is not focusable and not a link until
     its URL is confirmed.
   - Brand links: `aria-label="FA Faizan Ali, go to homepage"`, plus a space between the two
     spans. The space is not rendered (flex container).
   - Favicon: `web/src/app/icon.svg` (the FA brand icon).
   - The suites apply these changes to V21 too, through `harness.cjs`, which injects
     `approved-changes.css` into every V21 page.

**Phase 3: About page** (approved 2026-11-04)

10. The five numbered About section labels ("01 / About me" … "05 / Education") lose their
    numbers and use the 15px section-label size (`.about-section-label`, same rule as
    `.home-section-label`). Unnumbered small labels stay as in V21.
11. "AlphaSoft K60" is corrected to AlphaSoft360 in both places (Step 3C). In the story
    paragraph, AlphaSoft360 and "Aman Bank for Commerce & Investment" use the same external
    links as the homepage. Career-card names stay plain text.
12. The light-theme large-accent orange (`--orange-large`) also applies to `h1 .accent`
    ("Beyond the delivery.") and `.about-v18-identity h3 .accent` ("One approach.").
13. The hero workflow card follows V21 exactly: dark navy in the dark theme, warm white in
    the light theme.
14. The meta description uses visitor-facing text. V21's says "interactive design preview".
15. About hero spacing (approved 2026-11-04, CSS only, markup unchanged).
    - The label → heading gap is 22px at every width (h1 `margin-top: 3px`). V21 had 31px
      stacked and 63–83px on desktop.
    - Desktop two-column layout (1041px and up): the label joins the text column, and label,
      heading, text and buttons are centred together against the workflow card. Column sizes,
      the gap, the card and the breakpoints are V21's.

16. Education note (approved 2026-11-04, Step 3E): "The degree most relevant to my professional
    work." V21's second sentence ("Earlier qualifications are intentionally not displayed in this
    portfolio.") is removed. Never invent other education details.

**Content correction: no kiosk references** (approved 2026-11-05)

17. "kiosks" is removed from the Ask Faizan AI banking answer, which now reads "He has worked on
    digital banking projects involving customer channels, service integrations, and coordination
    across technical teams." Never add kiosk-related information to any portfolio page. V21's
    `app.js` keeps the old text because `design-reference/` is read-only. The `contact` suite applies
    the correction to the V21 page before comparing, and checks that `web/src` has no "kiosk".

**Phases 4–7: final delivery** (approved 2026-11-05)

18. Wording. Home Selected work intro: "A look at my project work and professional experience."
    Full-stack Applications card: "Explore my project work, including how it was designed, built and
    tested." (links to the case study since change 35). About journey intro: "A brief overview here; the Experience
    page has the full timeline."
19. Projects (`content/projects.ts`). Only Personal Portfolio is shown, as one full-width wide card
    (`.bento-grid-single`). The case study has Overview, Architecture, Results and a link to the public
    repository, and no screenshot panel until real screenshots exist. New labels use
    `.page-section-label` (15px). Experience uses V21's text with AlphaSoft360 (employer names are
    links since change 29).
20. Contact and FAQ. Without a mail service the form validates and then opens the visitor's own
    email app with a prefilled message; it never claims a message was sent (direct delivery: change 31). FAQ answers
    that described the preview are reworded (`content/faq.ts`), and each answer is a named region.
21. Phase 6 shell. A skip link is the first Tab stop (off-screen until focused; every `<main>` has
    `id="main-content"`). Escape on the mobile drawer returns focus to the menu button. The pending
    hero LinkedIn button is `aria-disabled`. Also added: custom 404 page, canonical and Open Graph
    metadata (`pageMetadata` in `lib/site.ts`), sitemap, robots, Open Graph image, Person JSON-LD and
    security headers. `src/proxy.ts` gives unknown project URLs a real 404 status, because the partially
    prerendered case-study route has already started its response when `notFound()` runs (and
    `dynamicParams` is unavailable with Cache Components). `SITE_URL` (`lib/site.ts`) is `NEXT_PUBLIC_SITE_URL`, then Vercel's `VERCEL_PROJECT_PRODUCTION_URL`, then localhost (see README, "Before and after deployment").

**Final pre-deployment improvements** (approved 2026-11-23)

22. Contact hero label. "LET'S CONNECT — OPEN TO OPPORTUNITIES" needs 435px on one line. Each
    phrase is now a nowrap `.eyebrow-phrase` inside `.contact-hero-label`. At 480px and below,
    the phrases stack on two lines without the divider; V21 broke "OPEN TO / OPPORTUNITIES".
23. 404 on tall screens. The hero grows so the footer reaches the bottom of the window. It is
    scoped with `body:has(> main.not-found-main:not([style*="display: none"]))`, because a hidden
    404 stays in the DOM after client-side navigation.
24. CV download (approved 2026-11-23). The user's original PDF is `web/public/cv/Faizan-Ali-CV.pdf`
    (one page, 69,075 bytes, SHA-256 `d90f308d…`). Never edit or replace it. `CV_FILE` in
    `lib/site.ts` points to it. It was renamed from `Faizan_CV.pdf` on 2026-11-25 (contents
    unchanged): Vercel serves PDFs with `Content-Disposition: inline; filename="<file name>"`, and
    Chrome takes that name over the link's `download` attribute. Keep the file name and the
    `download` attribute the same.
    - Every CV button (navbar, floating navbar, hero, mobile drawer, Experience) opens the V21 CV
      modal, which now reads "Download CV (PDF)".
    - The modal has a secondary "Close" button and a primary "Download PDF" link on the right,
      where V21's button was. The link downloads the file as `Faizan-Ali-CV.pdf`. Focus starts on
      it, and the modal closes as the download starts.
    - FAQ #5 now explains where to download the CV.
    - WhatsApp stayed inactive until the number was approved (change 30).
25. Professional photos (approved 2026-11-23). They are the user's own unedited files in
    `web/public/images/`: `faizan-ali-hero.png` (blue suit, 1070×1470) and
    `faizan-ali-about.png` (grey suit, 1122×1402). They are set in `content/photos.ts` and
    rendered by `ui/ProfileImage` (`next/image`, `object-fit: cover`). Never edit, regenerate or
    replace them.
    - Home hero: the photo fills the V21 frame. The gradient border, padding and 23px corners
      stay. It has no caption and no avatar outline, so it replaces change 5's label. The panel
      is 4:5 (`.photo-panel-filled`): about 450px tall on desktop, as in V21, and 418px instead
      of 350px at ≤620px. The photo is cropped from the bottom (`object-position: 50% 0%`) and
      loads eagerly with high priority.
    - About: a 4:3 photo in the "At a glance" card, between its label row and its heading
      (`.about-glance-photo`, 18px corners, no border, glow or added background). It loads
      lazily. The card's content and the hero workflow card are unchanged. On wide screens the
      card is taller than the story column; V21's card was already 63px taller.
    - Tests: `harness.cjs` adds an empty photo element with the same markup to the V21 pages.
      Pixel comparisons mask the photo (`#hero .photo-panel`, `.about-glance-photo`), and
      separate checks verify it.

26. LinkedIn (confirmed by the user on 2026-11-24): `https://www.linkedin.com/in/faizan-ali-5aa430380`
    (`LINKEDIN_PROFILE_URL` in `lib/site.ts`, the URL on the CV). V21's pending items become links
    like GitHub's, opening in a new tab with `rel="noopener noreferrer"`. This replaces the pending
    LinkedIn parts of changes 9 and 21.
    - The hero icon and the footer icon are links at full opacity, with no pending classes.
    - The Contact "Professional network" card is a link like the email card (`↗` arrow, and a hidden
      "(opens in a new tab)").
    - Person JSON-LD `sameAs` lists GitHub and LinkedIn.
    - `harness.cjs` applies the same markup to the V21 pages. AlphaSoft360's dates stay as on the
      site (Mar 2025), by the user's choice.

27. SEO Phase 1 (2026-11-24; metadata only, no visible change). The home page sets its own
    canonical link (`/`) in `app/page.tsx`, not the layout, so that the 404 page has none.
    `pageMetadata` repeats the Open Graph type, site name and share image (`/opengraph-image`)
    and sets a `summary_large_image` Twitter card, because a page's `openGraph`/`twitter` objects
    replace the layout's (shallow merge). The `pages` suite checks each page's share image and card,
    and that every sitemap URL is its page's canonical link.
28. SEO Phase 2 (2026-11-24; head and JSON-LD only, no visible change).
    - Titles and descriptions (each page file, and `SITE_DESCRIPTION`) use only what the pages show:
      Software Engineer / Software Developer (the AlphaSoft360 role), IT Project Manager,
      full-stack, Next.js, Pakistan. Every title and description is different. The home title
      still starts with "Faizan Ali", and About keeps its V21 title. The case-study title comes
      from `metaTitle` in `content/projects.ts`.
    - `og:locale` is `en_US`. About uses the Open Graph `profile` type (first and last name); the
      other pages use `website`.
    - JSON-LD (`lib/structured-data.ts`, rendered by `components/seo/JsonLd.tsx`). The layout's
      `<head>` has a site graph with Person (`/#person`) and WebSite (`/#website`). Each page adds
      its own graph **just before `<main>`**, so the DOM inside `<main>` still matches V21 and the
      floating header still follows `<main>` (the `about` suite checks this; Phase 5 moved it
      from after `</main>`). That graph is
      WebPage, ProfilePage (About), CollectionPage (Projects), ContactPage or FAQPage (from
      `content/faq.ts`), plus a BreadcrumbList below the home page. The case study's main entity is
      its public repository (SoftwareSourceCode). Never add ratings, awards, credentials or
      employers (`worksFor`) to it; the `pages` suite checks for them.

29. Experience page (approved 2026-11-25).
    - Timeline employer names ("Aman Bank", "AlphaSoft360") use `ui/EmployerLink`, like Home and
      About: same URLs, new tab, `rel="noopener noreferrer"`, hidden "(opens in a new tab)", orange
      on hover and focus. Role titles stay plain text. This replaces "plain-text employer names on
      the timeline".
    - The single V21 "Download CV" button became a `.project-actions.experience-cv-actions` row (no
      extra top margin): a primary "View CV ↗" link to `CV_FILE` in a new tab (no `download`
      attribute; Vercel serves the PDF `inline`, so it opens in the browser's viewer), then V21's
      secondary "Download CV", which still opens the CV modal. The buttons wrap on narrow screens.
    - `pages.regression.cjs` applies the same markup to V21 and checks links, hover, the new tab
      and the layout.

30. WhatsApp and contact (approved 2026-11-26). The user approved the public number
    **+92 347 3057550** (`WHATSAPP_NUMBER`) and `https://wa.me/923473057550` (`WHATSAPP_URL`), both in
    `lib/site.ts`. wa.me opens the app on a phone and offers WhatsApp Web or the desktop app on a
    computer. No message is prefilled or sent, and no WhatsApp API or paid service is used. Every
    WhatsApp link opens in a new tab with `rel="noopener noreferrer"`.
    - Home "Let's Chat" (`home/WhatsAppChat.tsx`) is a link with V21's button look, hover and focus;
      V21's "coming soon" modal is gone. Accessible name: "Let's Chat on WhatsApp, +92 347 3057550
      (opens in a new tab)". Its icon keeps `flex: none` (V21's rule targeted `button svg`).
    - Contact: the orange "Prefer a quick chat?" card is the WhatsApp link. It says it opens the app on
      a phone or WhatsApp Web on a computer, and shows the number with a "Chat on WhatsApp" pill (V21's
      `.soon-tag` style). It lifts 2px on hover like the contact-method cards, and the pill brightens.
    - Ask Faizan AI's contact answer and FAQ #6 give the number (FAQ #6 also feeds the FAQPage JSON-LD).
      Person JSON-LD is unchanged (no `telephone`).
    - Contact form: still `mailto:` only. After a valid submit, the status message keeps the visible
      address and adds a "Copy email address" button ("Address copied" on success) for visitors with no
      email app. It never says a message was sent.
    - Tests: `harness.cjs` turns V21's button into the same link; `contact` checks the link, new tab,
      keyboard, hover and focus against V21, and that every WhatsApp link and number on the site is
      the approved one; `pages` applies the card markup to V21 and checks the card and the copy button.

31. Contact form direct delivery (approved and released 2026-11-27). `app/api/contact/route.ts`
    sends through Resend's REST API with `fetch` (no new dependency). Configuration is in
    `lib/contact-delivery.ts`: `RESEND_API_KEY` (server-only), plus optional `CONTACT_TO_EMAIL`
    (default `PUBLIC_EMAIL`) and `CONTACT_FROM_EMAIL` (default `Portfolio Contact
<onboarding@resend.dev>`). `RESEND_API_URL` is for tests only. Validation and spam rules are in
    `lib/contact-message.ts`. README "Contact form delivery" covers the rationale and setup.
    - The contact page passes `directDelivery` to `ContactForm` at build time (prerendered; redeploy
      after changing the variables). **Without the key nothing changes:** the V21 mailto form, text and
      DOM are as before, and `/api/contact` answers 503 `not_configured`.
    - **With the key:**
      - "Send message ↗" with the note "Goes straight to my inbox. Nothing is stored on this site."
      - While sending: "Sending…", disabled, `aria-busy`, and one in-flight request at most.
      - Only after Resend returns an id, the status box turns into the success state
        (`.form-status-success`, approved 2026-11-27): a subtle green tint and check icon (#4ade80
        dark, #15803d light), the bold title "Your message has been sent successfully." and "Thank you
        for reaching out!" (wording requested 2026-12-04). It never shows the visitor's email
        address. The form then resets.
      - Errors keep the typed text and offer "open it in your email app" (the mailto message) and
        "Copy email address". Since 2026-12-04 the error is red (`.form-status-error`, same box and
        layout as success: alert icon and bold title in #f87171 dark / #b91c1c light, red tint),
        with the error as its title.
      - Everything is announced through the existing polite `role="status"` region.
      - A honeypot field (`.contact-trap`: off-screen, `aria-hidden`, `tabIndex=-1`) exists only in
        this mode.
    - **Server:**
      - same-origin JSON only, 10 KB maximum;
      - field validation mirroring the form's `maxLength` values;
      - control characters and line breaks are stripped from one-line fields (no header injection);
      - spam is rejected: honeypot, under 3 s since the form appeared, more than 3 links;
      - 5 messages per 10 minutes per IP (in memory, per instance);
      - plain text only, Reply-To the visitor, subject "Portfolio enquiry from <name>[: <subject>]";
      - the `Idempotency-Key` is reused on retries;
      - failures (provider error, quota, bad key, timeout) are never reported as sent;
      - errors are logged by status only, never with the message;
      - `no-store`; the CSP and other headers apply to `/api` too.
    - **Tests:**
      - `npm run test:contact-delivery` (61 checks, about 3 minutes) builds with a mock provider on
        :4300, serves :3002, then rebuilds normally. It is not part of `test:regression`, because it
        needs its own build. Screenshots: `test-results/regression/screenshots/contact-delivery-*`.
      - `pages` (+1) checks the 503 and the unchanged mailto form on the key-less dev server.
    - Resend's shared `onboarding@resend.dev` sender delivers only to the Resend account's own
      address (403 otherwise; Resend docs, checked 2026-11-27). The account must use
      faizandevx@gmail.com; another recipient or sender needs a verified domain.
    - Real delivery to Gmail was **verified by the user on 2026-12-04**: a message sent from the
      production Contact page arrived (README steps 5–6).

32. Contact "Email me" card (approved and released 2026-11-27). The card was already a correct
    `mailto:` link, but on a computer with no email app (for example Windows with `mailto:` assigned
    to Chrome and no web mail handler) a click does nothing visible. The whole card stays the V21
    mailto link. A "Copy email" pill (`ContactSide.tsx` → `contact/CopyEmailButton.tsx`) sits in the
    card's top-right corner as a **sibling** of the link inside `.contact-method-email`, never inside
    it. It copies `PUBLIC_EMAIL` (Clipboard API, with an `execCommand` fallback), shows "Copied" for
    2.5 s and announces it in a polite live region. The wrapper carries V21's card hover, so card and
    pill lift 2px together; the pill turns orange on hover and keyboard focus (site-wide
    `:focus-visible` outline).
    - **Email options (approved and released 2026-11-27).** The pill alone did not fix the card:
      clicking the card still did nothing visible. The card is now a `<button>` (`contact/EmailCard.tsx`)
      with V21's look, arrow, hover and layout (`button.contact-method` resets the button styles). A
      click opens a small options list below it (`#email-options`, `role="group"`, "Email options";
      disclosure pattern with `aria-expanded`/`aria-controls`):
      - "Compose in Gmail ↗": `https://mail.google.com/mail/?view=cm&fs=1&to=faizandevx@gmail.com`,
        new tab, `rel="noopener noreferrer"`;
      - "Open email application": the existing `mailto:` link;
      - "Copy email address": copies (`lib/clipboard.ts`), shows "Email address copied ✓", announced.
      - Escape closes and returns focus to the card; a click elsewhere, choosing a link or tabbing out
        closes it; ArrowUp/ArrowDown move between the options. The open card keeps the hover border.
        Full width at 560px and below. Fade-in turned off for reduced motion.
      - The "Copy email" pill stays (now `z-index: 1`, above the card button).
    - `pages` (+4) applies the markup to V21 and checks that a click on the card itself shows the
      options (and starts no mailto), the Gmail URL and mailto, closing, the keyboard flow, axe while
      open, the pill and the hover lift. Gmail is stubbed in the test.

**Ask Faizan AI v1** (approved 2026-11-28; released and live since 2026-11-28)

33. Live AI portfolio assistant (Groq + Upstash Redis free tiers). See README "Ask Faizan AI".
    - **Modes.** The homepage is prerendered, so the mode is decided at build time:
      `HomeContactSection` passes `live={isAskFaizanConfigured()}` (all of `GROQ_API_KEY`,
      `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`). **Without them nothing changes:** the V21
      scripted card, its DOM and text are as before, `/api/ask-faizan` answers 503 `not_configured`,
      and FAQ #7 keeps its scripted-demo answer. Redeploy after changing the variables.
    - **Live card** (`home/AskFaizanChat.tsx`, styles only for new elements in
      `styles/ask-faizan.css`): same V21 card, heading "Ask Faizan AI", subtitle "AI-powered portfolio
      guide", a subtle "AI" pill instead of DEMO, footer "AI-generated answers · Based on Faizan's public
      portfolio", a welcome bubble, the three V21 chips (now asking the AI), a compact question box
      (500 characters) with a send button, a privacy note ("processed by an external AI provider
      (Groq)… don't share personal or sensitive information… may contain mistakes"), a typing
      indicator, Retry, and "Clear chat". The conversation scrolls inside the card (max 340px, 300px
      at ≤560px, keyboard-focusable). Answers are plain text; links are buttons from the allowlist
      only (`lib/ask-faizan/links.ts`: the 7 site routes, the CV, LinkedIn, GitHub, WhatsApp, the
      email mailto). Screen readers hear answers through a polite status region.
    - **Fallback.** Rate limit, daily quota, Redis or provider unavailable, or three failures in a
      row switch the card to the scripted demo, whose note says why (announced). The fallback is
      remembered in `sessionStorage` until the limit resets, so nothing is re-sent. Busy (429),
      timeout and provider errors show Retry instead.
    - **Server** (`app/api/ask-faizan/route.ts`, `lib/ask-faizan/*`): same-origin JSON only, 24 KB
      body, at most 8 messages, questions ≤500 characters, only `user`/`assistant` roles, alternating
      turns. Assistant turns must carry the server's HMAC signature (no forged history). The system
      prompt and knowledge base are server-side. Groq Chat Completions with plain `fetch`: model
      `GROQ_MODEL` limited to `openai/gpt-oss-120b` (default) or `openai/gpt-oss-20b`,
      `reasoning_effort: "low"`, `include_reasoning: false`, `max_completion_tokens: 900`,
      temperature 0.4, no tools, 15 s timeout, one attempt. Output: the `LINKS:` line becomes
      allowlisted ids (plus keyword suggestions from the question), Markdown is stripped, answers
      over 1,600 characters are cut, and answers that contain secrets, variable names, prompt text
      or the term removed by change 17 are replaced by a safe answer. Logs carry statuses only.
    - **Rate limiting** (`lib/ask-faizan/rate-limit.ts`, Upstash REST `/multi-exec`): per visitor 6
      per 10 minutes (sliding window) and one request at a time; site-wide 3 per minute, 150 per UTC
      day and 150,000 provider tokens per day (Groq's free tier was 200K TPD for GPT-OSS when
      checked). Visitors are keyed HMAC hashes of the IP; on Vercel the IP comes from
      `x-vercel-forwarded-for`/`x-real-ip`. Redis missing or failing means **no AI** (503), never
      unlimited AI. Redis stores only expiring counters, never messages or IPs.
    - **Knowledge base** (`lib/ask-faizan/knowledge.ts`): only what the site and the public CV show,
      with a source per section. Left out on purpose: the CV's bank vendor project names, payment
      and core systems, location; the CV's POS System and SkillOrbit projects; the CV's internship
      and its Feb 2025 start and "Full Stack Developer" title (the site's Mar 2025 and "Software
      Developer" are used); salary, availability, certifications, awards. The word removed by change
      17 never appears in `web/src`; the output filter matches it with a spaced pattern.
    - **Privacy.** The conversation is kept only in the page's memory (gone on reload); Clear chat
      empties it; only the last 7 messages are sent. No database, analytics or transcript storage.
    - **FAQ #7** has a live variant (`faqsFor(liveAi)` in `content/faq.ts`, used by the FAQ page and
      its JSON-LD), so the FAQ never calls the live AI "scripted".
    - **Selected work card** (approved 2026-11-29, `home/SelectedWorkSection.tsx`): with the AI
      configured, the Ask Faizan AI card reads "Now live: an AI assistant that answers questions
      about my public experience, skills and projects."; without it, the approved "Planned: …"
      text. Same link (`/about`), styling and card sizes (checked at five widths).
    - **Tests:** `npm run test:ask-faizan` (own builds with mock Groq on :4310 and mock Upstash on
      :4311, served on :3003, then a normal rebuild). Mock answers prove the integration, not the
      real model's accuracy (176 checks, about 10 minutes). Not part of `test:regression`.

34. Floating Ask Faizan AI widget (approved 2026-11-29; released 2026-11-30 as `ed03994`, live).
    Frontend only: same `/api/ask-faizan`, Groq model, knowledge base, Upstash limits, validation
    and link allowlist.
    - **Shared conversation** (`context/AskFaizanContext.tsx`, `AskFaizanProvider` in the root
      layout, `live={isAskFaizanConfigured()}`): messages, pending, failure, fallback and the
      request logic (moved out of the chat component) live here, so the homepage card and the
      widget show one conversation, also across client-side navigation. Memory only (a reload
      ends it); only the fallback marker uses `sessionStorage`. One request at a time from either
      interface (a second submit is refused and its text stays in its box). Clear chat clears both.
      One announcer, `#ask-faizan-status`, for both interfaces.
    - **Components** (`components/ask-faizan/`): `AskFaizanChat` (variants `card` / `panel`; the
      card keeps `#ask-faizan-question`, the panel uses `#ask-faizan-panel-question`),
      `ScriptedPreview` (the card variant keeps V21's markup and ids; the panel variant has none of
      the V21 ids), `AskFaizanWidget`. `home/MiniAiPreview.tsx` picks the card's mode from the
      context. Questions and scripted answers: `content/ask-faizan.ts`.
    - **Live builds only.** Without the AI variables the provider renders nothing and there is no
      widget, so V21 parity and every regression suite are unchanged.
    - **Launcher:** fixed bottom-right (20px, or 16px at ≤560px, plus safe-area insets), 56px (52px)
      glass circle with an orange-gradient chat icon, z-index 60 (under the drawer overlay 65, the
      headers and the CV modal). Hover lift and focus outline, "Ask Faizan AI" tooltip (aria-hidden;
      the button is "Open/Close Ask Faizan AI" with `aria-expanded`/`aria-controls`). Closed on load.
    - **Panel:** a non-modal `role="dialog"` labelled "Ask Faizan AI", the card's chat with a close
      button in the heading. Desktop and tablet: ≤390px wide above the launcher, up to 640px tall
      and never above 96px from the top (the floating header stays clear). ≤560px: 10px from both
      edges, launcher hidden, height follows `visualViewport` (`--ask-viewport`, `--ask-keyboard`)
      so the question box stays above the on-screen keyboard. Opening focuses the question box
      (pointer: fine) or the panel (touch); Escape or close returns focus to the launcher, after
      the re-render (on phones the launcher is hidden while the panel is open). The page stays
      usable. Fade/slide-in, off for reduced motion.
    - **No automatic requests:** nothing on load, open or navigation; only a submitted question.
    - **Tests:** `tests/ask-faizan/widget.cjs`, run by `npm run test:ask-faizan` (176 checks with
      the rest of the suite). The on-screen keyboard behaviour on a real phone is not covered by
      the automated tests; the user confirmed the keyboard behaviour on a real phone on 2026-12-08
      (change 40).

**SEO audit follow-up** (approved 2026-12-01)

35. Home Selected work links (`home/SelectedWorkSection.tsx`). Markup and styling unchanged; only
    two `href`s change.
    - The "Featured case study" card links to `/projects/personal-portfolio`, as V21's linked to
      `project-detail.html`. This replaces "still links to `/projects`" in change 18. The case
      study had only one internal link (from `/projects`). "All projects ↗" stays on `/projects`.
    - The Ask Faizan AI card links to `/#home-contact` (the homepage chat), not `/about`, which has
      no assistant. Same in scripted and live builds.
    - `harness.cjs` applies both links to V21; `homepage` and `work-skills` check them (counts
      unchanged). Released as `58245d7` (2026-12-01).

**SEO Phase 3** (requested 2026-12-01; no UI change: no new elements, styles or links)

36. Thin content. Verified sentences are added **after** the approved text, inside the existing
    elements only:
    - `/projects`: the hero paragraph and the section intro (case-study scope; other work is private
      or confidential, as FAQ #3 says).
    - `/experience`: the hero paragraph (career path, as on About) and each timeline paragraph
      (`timelineDetail` in `content/experience.ts`, from the public CV with the exclusions listed in
      `lib/ask-faizan/knowledge.ts`).
    - Case study: `overview`, `architecture` and `results` in `content/projects.ts` (also used by Ask
      Faizan AI's knowledge base). "More than 1,200 automated regression checks" matches `run.cjs`
      (1,262). No Lighthouse scores (lab data from 2026-11-25), no compliance claims, no claim that
      contact delivery works.
    - Meta descriptions, titles and JSON-LD are unchanged. `pages.regression.cjs` applies the same text
      to V21 (count unchanged).
    - Visible contextual links to the case study were **not** added here: they would change the UI.
      Experience and About got one later with approval (changes 38 and 39).
37. IndexNow, manual only. The key file is `web/public/766012a696b5a57f5c954b2a364c1705.txt` (the key
    is public by design; the file contains only the key, no newline). `npm run indexnow -- <paths>` is
    a dry run; `--submit` sends to `https://api.indexnow.org/indexnow`. Before sending, it checks that
    the key file is live and that every URL is in the live sitemap. It refuses to run on Vercel or CI,
    and refuses `--submit` for http or localhost. Nothing calls it from the build, a deployment or the
    app. Never submit without the user's approval.
38. Experience case-study link (approved 2026-12-03). The `.experience-cv-actions` row gets a third
    button after "Download CV": "View case study ↗" (`btn btn-secondary`, Next.js `Link` to
    `/projects/personal-portfolio`, same tab). Existing button styles only, no new CSS; the row
    already wraps on narrow screens. `pages.regression.cjs` applies the same button to V21 and checks
    its link, its place in the row and the navigation (count unchanged).
39. About CTA case-study link (approved 2026-12-04). No new element: the "What's next?" box's primary
    button, V21's "Explore projects ↗" (`projects.html`), becomes "View case study ↗" linking to
    `/projects/personal-portfolio` (`about/AboutCtaSection.tsx`). A third button was tried and
    rejected by the user (too crowded). The short label keeps V21's button rows at all 8 widths
    ("Explore the case study" wrapped at 1024 and 390px). The hero's "Explore my work ↗" still links
    `/projects`. The `about-page` suite applies the change to V21 (count unchanged).

**Mobile refinements** (approved 2026-12-07; released as `7df7ed9`, `a5f36aa`, `14ea675` and `b1f1fb3`)

40. Floating panel on phones (`AskFaizanChat` panel variant, `AskFaizanWidget`, `styles/ask-faizan.css`).
    The homepage card is unchanged (the user checked it on a phone), except that its question text
    is also 16px at ≤560px (approved 2026-12-08, so iOS Safari does not zoom in; `run.cjs` checks
    16px at 390 and 360px and 13px above).
    - Suggestion chips (revised on 2026-12-07 and 2026-12-08 at the user's request): shown only while
      the visitor is typing (the question box has text), for every question, with a short fade
      (off for reduced motion). Not on open, focus or tap. They hide when the question is sent
      (typed or chosen; a chip clears the typed text) or the box is emptied. After a question,
      focus moves to the question box (pointer: fine) or the conversation (touch), which closes the
      on-screen keyboard so the answer has the room.
    - Panel welcome (requested 2026-12-07): "Hi there! 👋 I’m Faizan’s AI assistant. Ask me anything
      about his experience, skills, projects or how to reach him." (the emoji is `aria-hidden`). It
      stays clearly an AI assistant; never present the AI as Faizan himself. The card keeps its text.
    - Only the conversation shrinks in a short panel (heading, suggestions and footer keep their size),
      and it stays scrolled to the newest message when the panel resizes. At ≤560px its `min-height`
      is 0 and the question text is 16px (iOS Safari zooms into smaller inputs).
    - While typing on a phone (≤560px, `data-keyboard="true"`) the panel covers the floating header
      (z-index 96) and fills the visible area above the keyboard (10px margins), with a compact
      heading (no subtitle). Its height and position change over 0.3s, so the keyboard opening and
      closing feels smooth (off for reduced motion).
    - The widget sets `data-keyboard="true"` on the panel when `visualViewport` hides more than 120px.
      The footer row and the chips' label are then hidden and the chips become one row that scrolls
      sideways (any width, for example a tablet); all return when the keyboard closes. At a height of
      500px or less (a phone held sideways) the chips, label and footer are hidden, because the
      question box was cut off there before (a V21-era issue, found 2026-12-07).
    - Tests (`widget.cjs`, +5, 176 in all): chips hide after a chip and after a typed question,
      the card keeps its 3, Clear brings them back; on touch phones (390×844, 360×640) no chips on
      open or tap, 3 in one row once typing starts (first and next question), the panel over
      the header with at least 60px of conversation, the keyboard closed after sending, and the
      question box and send button above the keyboard. A real keyboard can't be opened in Playwright, so the suite
      sets `--ask-viewport`, `--ask-keyboard` and `data-keyboard` itself; 844×390 checks landscape.
41. Mobile brand size (`approved-changes.css`). V21: 15px text and 31px icon at ≤620px, 14px and no
    icon at ≤375px. Now 17px and 34px at ≤620px, 16px and a 30px icon at ≤375px (gap 8px / 7px).
    621–1100px keeps V21's 16px. Measured from 320 to 620px: no overlap, wrap or sideways scroll.
    `harness.cjs` injects this file into V21, so parity suites compare the same brand.

`harness.cjs` applies the site-wide markup changes above to every V21 page; `pages.regression.cjs`
applies the page-specific ones. With Cache Components, visited routes stay in the DOM with
`display:none`, so tests after client-side navigation must target visible elements (`h1:visible`).

How they are applied: label text, plus modifier classes (`.home-section-label`,
`.photo-label-muted`) styled in `web/src/styles/approved-changes.css`, which loads after the
legacy file. The label size is 15px. Plain `.eyebrow` elements elsewhere stay at 11px.
Removing the About switch makes the intro row shorter. The About content therefore starts about
21px higher, or about 56px higher at ≤760px, where the switch had its own row. This is expected.

## Current status and handoff

Read this first when resuming after a compaction or in a new session.

- **Done and pushed:** Phases 0, 1, 2 (homepage), Phase 6 homepage accessibility, and Phase 3
  (About page `/about`, Steps 3A–3E). About components live in `web/src/components/about/`, plus
  `hero/InsideHero.tsx`, `ui/EmployerLink.tsx` and `content/experience.ts`. Final verification
  (2026-11-05): 898/898 regression checks, lint, typecheck, format, build, e2e and a production-mode
  `/about` smoke test all pass.
- **Final delivery run (authorised 2026-11-05).** The user approved Phases 4B → 4E, 5, 6 and 7 as one
  continuous run, with one final report and no per-step approvals. This replaces rule 2 for this run.
  Commit, push, deploy, history rewrites and visibility changes still need explicit final approval.
  Decisions: showcase only Personal Portfolio (full-width card; POS and SkillOrbit excluded); the repo
  stays public; verified details only; plain-text employer names on the timeline; 15px main section
  labels; the Full-stack Applications card stays on `/projects`; no kiosk information on public pages;
  professional fallbacks when external details are missing; no paid services. Run targeted tests while
  building and one full regression at the end.
- **Final pre-deployment improvements (started 2026-11-23):** Contact label and 404 fixes, the CV
  download, both professional photos and LinkedIn (changes 22–26). The full regression run waits until the
  final assets are integrated. Commit, push and deploy still need explicit approval.
- **Regression totals:** 1,262 checks (`npm run test:regression`, about 55 min). `about-page` is 284, `pages` is 378, `contact` is 73. Contact delivery has its own 61 checks (`npm run test:contact-delivery`). Run only the affected suites during a step
  (`npm run test:regression -- about-page footer`), and the full run at the end of a phase.
- **External details still needed:** a Resend API key for contact delivery (change 31) and
  the final domain for `NEXT_PUBLIC_SITE_URL` (optional on Vercel; see README). Phases 4–7 are complete and pushed. Deploy only after the user
  approves.
- **Deployment preparation (2026-11-24):** Next.js was upgraded from 16.4.3 to 16.4.6 (approved patch for 7
  moderate `npm audit` advisories), together with `eslint-config-next`. `SITE_URL` falls back to
  Vercel's production address. Vercel: Root Directory `web`, Production Branch `main`, no
  `vercel.json`. Push and deploy only with the user's approval.
- **SEO Phase 3, performance and accessibility (2026-11-25): measured, no code change needed.**
  Lighthouse 13.6.0 (run from a scratch folder, not a project dependency), median of 3 runs, local
  production build: mobile performance 97–99, desktop 100; accessibility, best practices and SEO
  100 on Home, About, Projects and Contact; CLS 0; mobile home LCP 2.3 s (simulated slow 4G),
  the others 0.9–1.2 s. Live production (before Phase 1/2 were deployed) scored the same (mobile
  93–97). The remaining Lighthouse items are left alone on purpose: unused CSS (the single legacy
  file, see "CSS strategy"), unused or legacy JS inside React and the Next.js runtime, and the
  render-blocking stylesheet (only `experimental.inlineCss` would remove it). The hero photo is
  already preloaded with high priority, about 16 KB WebP. axe with WCAG 2.2 AA tags finds no
  violations on the 7 pages or the 404, at 390 and 1440px, in both themes, and nothing scrolls
  sideways. There is no field data (CrUX or INP) yet, so nothing is claimed about real users.
- **SEO Phase 4, search indexing (2026-11-25).** The SEO commit `bad85f4` is pushed and deployed. The
  live site checks out: canonical links, Open Graph, JSON-LD, sitemap (7 URLs), robots, 404s with
  `noindex`, and the http and trailing-slash redirects. The project's other Vercel URLs need a
  Vercel login and send `X-Robots-Tag: noindex`. `faizan-ali-portfolio.vercel.app` is someone
  else's site. Google Search Console uses a URL-prefix property verified by an HTML tag
  (`verification.google` in `app/layout.tsx`; the token is public by design). Do not remove it.
  Bing Webmaster Tools is set up by importing from Search Console. IndexNow is prepared but manual
  only (change 37). Never report indexing, impressions or rankings without Search Console or Bing data.
- **SEO Phase 5, final verification (2026-11-25).** Full regression: 1,270/1,271 on the first run.
  The one failure was real: the Phase 2 page JSON-LD sat between `<main>` and the floating header.
  It now renders just before `<main>`, and the rerun of `about`, `homepage` and `pages` passed
  510/510. Lint, typecheck, format, build and the production smoke test pass, and
  `npm audit` (production dependencies) finds 0 vulnerabilities. Logs are in
  `.local/phase5-logs/`. Search Console and Bing have the sitemap; indexing is not yet confirmed.
  There was no CSP then; see the next item.
- **Production compatibility and security hardening (2026-11-25).** `next.config.ts` adds a minimal
  `Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'` next to the
  other headers (`X-Frame-Options: DENY` stays for older browsers; Vercel adds HSTS). Never add
  `script-src`/`style-src` with nonces: they would break partial prerendering. On the production
  build there are no CSP violations or browser errors across navigation, themes, the drawer and the
  CV modal, another origin cannot frame the site, and Chrome's PDF viewer still shows the CV. CV:
  Vercel sends the PDF `inline; filename="Faizan-Ali-CV.pdf"` (`next start` sends no
  `Content-Disposition`), so "View CV" opens it in the browser and the modal's `download` link saves
  `Faizan-Ali-CV.pdf` in both. The `pages` suite checks the CSP header (count unchanged).
- **WhatsApp integration and contact experience (2026-11-26):** change 30. Targeted runs only:
  `contact` 73/73, `homepage` 52/52, `pages` 373/373, plus lint, typecheck, format and build.
- **Combined release (approved 2026-11-26):** changes 29 and 30 and the CSP in one signed commit.
  Full regression before it: 1,257/1,257 (`npm run test:regression -- --jobs 2`, 33 min); lint,
  typecheck, format, build pass, and `npm audit --omit=dev` finds 0 vulnerabilities. Pushed as
  `dfa6a46` and deployed; live checks passed.
- **Contact form direct delivery (2026-11-27):** change 31. The user set `RESEND_API_KEY` (Production,
  Sensitive) on Vercel; committed with the user's approval as "feat(contact): enable secure direct email
  delivery via Resend", pushed and deployed. On 2026-12-04 the user sent a real message from the
  production Contact page and confirmed it arrived. A local "Send via email" form only means the local
  build has no `RESEND_API_KEY` (`web/.env.local` has none); production was in direct mode (live HTML,
  RSC `directDelivery:true`, and `/api/contact` answering 403 rather than 503 to an Origin-less POST).
- **Contact success and error states (2026-12-05):** the new success wording and the red error state
  (change 31) were released as `eb358e4`. Before it: regression 1,262/1,262, contact delivery 61/61,
  Ask Faizan 171/171 (two stale `/about` expectations updated to change 35's `/#home-contact`), e2e
  2/2, lint, typecheck, format, build. On production: the red error state (light, response mocked in
  the browser, nothing sent) and one real message: `/api/contact` 200, the green success text, all
  five fields cleared, no browser errors. Testing note: in Playwright, `await response.text()` on
  the real `/api/contact` response hung twice with no timeout; read only `response.status()`.
- **Ask Faizan AI v1 (2026-11-28):** change 33, released as `e56374d` + `84b4851`, pushed and live
  on production (Vercel Production has the four AI variables; verified 2026-11-28 with 3 real
  questions, Upstash counters, a bundle scan and smoke checks). Real-model localhost testing passed.
  Tests: `npm run test:ask-faizan` (rename `web/.env.local` first; the suite refuses to run while it
  sets AI variables), plus `contact`, `homepage` and `pages` on the key-less dev server.
  `faizan-portfolio-photos.zip` in the repo root is untracked on purpose: never stage it.
- **Selected work "Now live" wording (2026-11-29):** released as `211b584` and live.
- **Floating widget (2026-11-29):** change 34, committed as the signed `ed03994`, pushed with the
  user's approval and deployed to Vercel Production on 2026-11-30. Live checks passed with 2 real AI
  questions: launcher and panel at desktop and phone widths in both themes, focus handling, the
  shared conversation across client-side navigation and with the homepage card, Clear chat, no
  request on load or open, and no browser errors. Contact form mode, WhatsApp, CV, SEO, security
  headers, cross-origin API protection and a bundle secret scan also passed. The real-phone
  keyboard test was pending until 2026-12-08 (see "Mobile refinements" below).
- **SEO Phase 3 (2026-12-01):** changes 36 and 37, released as the signed `39389ee` and live (all 7
  routes, metadata, content and the key file verified on production). With the user's approval,
  IndexNow was submitted once on 2026-12-01 for `/projects/personal-portfolio`, `/experience` and
  `/projects`: **202 Accepted** (key still being validated). Do not resubmit these URLs unless their
  content changes. **Pending:** check Bing Webmaster Tools → IndexNow. Google indexing was requested
  on 2026-12-04 (see below). Do not report them as indexed without Search Console or Bing data.
- **Experience case-study link (2026-12-03):** change 38, released as `2ec0c47` and live (button and
  link verified in the production HTML). With the user's approval, `/experience` was resubmitted to
  IndexNow on 2026-12-03 because its content changed: **200 OK** (key validated). Do not resubmit it
  again unless its content changes.
- **About case-study link (2026-12-04):** change 39, released as `5052830` and live (button and link
  verified in the production HTML; `about-page` 284/284 before release). With the user's approval,
  `/about` was submitted to IndexNow on 2026-12-04: **200 OK**. Do not resubmit it unless its content
  changes.
- **Google indexing requested (2026-12-04):** the user reported requesting indexing in Search Console
  (URL Inspection → "Request indexing") for `/projects/personal-portfolio`, `/experience`,
  `/projects` and `/about`. A request is not indexing: Google may take days to weeks. **Pending:**
  check URL Inspection / Pages in Search Console and Bing Webmaster Tools → IndexNow, and report
  indexing only from that data.
- **Mobile refinements (2026-12-07/08):** changes 40 and 41, released in four signed commits:
  `7df7ed9` (panel keyboard layout, 16px question text, landscape fix, panel welcome, mobile brand),
  `a5f36aa` (chips hidden on open), `14ea675` (full-height panel over the header while typing, keyboard
  closes after sending, smooth 0.3s resize) and `b1f1fb3` (chips only while typing). Before release:
  `test:ask-faizan` 176/176, regression 696/696 across hero, toggle, drawer, scroll, footer, cv-modal,
  homepage and pages (on the key-less dev server), e2e 2/2, lint, typecheck, format and build. Each
  deployment was smoke-checked on production without sending AI questions. On 2026-12-08 the user
  tested the live panel on their phone and confirmed everything works (keyboard, chips, smooth
  resize, logo); the device model was not stated. Testing notes: run regression suites with
  `web/.env.local` renamed (a live-AI dev server adds the widget and fails parity checks); local
  Upstash latency from this PC (1.4–6 s per ping) can time out the 6 s limiter call and switch local
  live tests to the scripted fallback, which production does not show; a `next dev` left running on
  another port blocks the suites' own dev server.
- Keep `.local/regression-2e/` as a backup. Do not delete it.

## Git

- There is one repository, at `personal-portfolio/` (branch `main`). Never create a nested repo
  in `web/`.
- The remote is `origin` (GitHub, `faizandevx/personal-portfolio`, branch `main`). Commit and push
  only when the user explicitly approves. Never force-push or rewrite history.
- `.gitattributes` forces LF line endings and marks `design-reference/**` as `-text`, so Git
  never rewrites the reference files (this machine has `core.autocrlf=true`).
- Never commit `.env*` files (except `.env.example`), credentials or confidential data.

## Visual parity testing

- Tests run in the **installed Google Chrome** (`channel: "chrome"` in
  `web/playwright.config.ts`). Do not download Playwright's bundled Chromium (the network here is
  too slow). The fallback is Microsoft Edge (`channel: "msedge"`), which is also installed.
- Playwright compares each Next route with its `design-reference/*.html` page (served on
  :4100).
- Viewports: 1440, 1280, 1024, 900, 768, 620, 390, 360. Both themes. Reduced motion, with
  animations disabled.
- Documented tolerances: `maxDiffPixelRatio 0.01`, `threshold 0.2` (set in
  `web/playwright.config.ts`).
- Report meaningful differences with an explanation. Never hide them by raising tolerances
  silently. Removed review-only elements are the only expected differences, and they are masked
  explicitly.
- **Regression suites:** `web/tests/regression/` (run with `npm run test:regression`; see its
  README).
  - Each suite applies the approved changes to the V21 page before comparing. Everything else
    must match V21.
  - `run.cjs` fixes the expected check count of every suite. A suite with fewer checks fails.
    Change a count only together with the suite, and explain why.
  - When a page or feature changes, update or extend its suite in the same step. Never weaken a
    check to make it pass: find out whether the app or the test is wrong, and report it.

## Next.js notes

- Next.js **16.4.6** (Turbopack by default). Read `web/AGENTS.md` and the bundled docs in
  `web/node_modules/next/dist/docs/` before using unfamiliar APIs. This version differs from
  older training data.
- `next.config.ts` enables `cacheComponents` (from the scaffold). Uncached dynamic data must sit
  inside `<Suspense>`. Runtime-only values such as the footer year belong in client components.
- Do not set `output: "export"`. Server routes are needed later.
- `LayoutProps` / `PageProps` are generated global types. `npm run typecheck` runs
  `next typegen` first.
- **Dev-only reload loop (seen 2026-11-29).** One `next dev` process got into a state where every
  page load was followed by `reloadPage` ("HMR hash mismatch" in the HMR websocket): the server's
  client HMR version kept rising (~2 per second, "Compiled in 1ms" after every `GET /`) with no
  file changes, so open tabs reloaded every ~0.6 s and the hero photo replayed its fade-in. It is
  in Next.js's Turbopack dev server, not the app: a fresh `next dev` (with or without the AI
  variables, one or several tabs, across a restart) stayed stable for 3 minutes, and `next start`
  and production never reload. If it happens again: stop the dev server, close extra localhost
  tabs, start it again. Do not change app code for it.

## Commands (run in `web/`)

`npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm run format:check` ·
`npm run test:e2e` · `npm run test:visual` · `npm run test:regression` · `npm run reference` ·
`npm run test:contact-delivery` · `npm run test:ask-faizan` · `npm run indexnow` (manual, dry run
unless `--submit`)
