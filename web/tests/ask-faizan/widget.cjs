// Floating Ask Faizan AI widget checks (CLAUDE.md change 34), run by run.cjs against the
// live (mock-configured) build. They cover the launcher on every page, the panel at five
// widths in both themes, keyboard and focus, the conversation shared with the homepage
// card across client-side navigation, request discipline, fallback and reduced motion.
const { AxeBuilder } = require("@axe-core/playwright");

const PAGES = [
  "/",
  "/about",
  "/projects",
  "/projects/personal-portfolio",
  "/experience",
  "/contact",
  "/faq",
];
const WIDTHS = [
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 740],
];

module.exports = async function widgetChecks({
  b,
  APP,
  SHOTS_DIR,
  check,
  groq,
  setGroq,
  resetRedis,
  redis,
  today,
  sleep,
}) {
  const open = async ({
    width = 1440,
    height = 900,
    theme = "dark",
    motion = "no-preference",
    ip,
    path = "/",
    touch = false,
  }) => {
    const ctx = await b.newContext({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: motion,
      extraHTTPHeaders: { "X-Forwarded-For": ip },
    });
    await ctx.addInitScript((t) => localStorage.setItem("fa-theme", t), theme);
    const p = await ctx.newPage();
    p.errs = [];
    p.calls = [];
    p.on("pageerror", (e) => p.errs.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" && !/status of (4|5)\d\d/.test(m.text())) p.errs.push(m.text());
    });
    p.on("request", (r) => r.url().includes("/api/ask-faizan") && p.calls.push(r.url()));
    await p.goto(APP + path, { waitUntil: "networkidle" });
    return { ctx, p };
  };
  const launcher = ".ask-widget-launcher";
  const panel = "#ask-faizan-panel";
  const geometry = (p) =>
    p.evaluate(
      ({ launcher, panel }) => {
        const box = (s) => {
          const el = document.querySelector(s);
          if (!el || (!el.offsetParent && getComputedStyle(el).position !== "fixed")) return null;
          const r = el.getBoundingClientRect();
          return {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          };
        };
        const l = document.querySelector(launcher);
        const lb = l.getBoundingClientRect();
        const hit = document.elementFromPoint(lb.left + lb.width / 2, lb.top + lb.height / 2);
        return {
          // The layout viewport, without a classic scrollbar.
          vw: document.documentElement.clientWidth,
          vh: document.documentElement.clientHeight,
          overflow: document.documentElement.scrollWidth - innerWidth,
          launcher: box(launcher),
          launcherFixed: getComputedStyle(l).position === "fixed",
          launcherOnTop: l.contains(hit),
          panel: box(panel),
        };
      },
      { launcher, panel },
    );
  const inside = (g, r) =>
    r && r.left >= 0 && r.top >= 0 && r.right <= g.vw + 0.5 && r.bottom <= g.vh + 0.5;

  console.log("\n=== Floating widget ===");
  // 1. The launcher on every page: bottom-right, fixed, on top, closed, no request.
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const { ctx, p } = await open({ width, height, ip: `192.0.2.${width === 1440 ? 150 : 151}` });
    const bad = [];
    for (const path of PAGES) {
      if (path !== "/") await p.goto(APP + path, { waitUntil: "networkidle" });
      const top = await geometry(p);
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await sleep(250);
      const bottom = await geometry(p);
      const margin = width === 1440 ? 20 : 16;
      const ok =
        top.launcherFixed &&
        top.panel === null &&
        Math.abs(top.launcher.right - (top.vw - margin)) <= 1 &&
        Math.abs(top.launcher.bottom - (top.vh - margin)) <= 1 &&
        JSON.stringify(top.launcher) === JSON.stringify(bottom.launcher) &&
        top.launcherOnTop &&
        bottom.launcherOnTop &&
        top.overflow <= 0;
      if (!ok) bad.push(`${path} ${JSON.stringify({ top, bottom })}`);
    }
    check(
      `${width}: launcher on all 7 pages, fixed bottom-right (${width === 1440 ? 20 : 16}px), same spot after scrolling to the footer, on top, closed, no horizontal scroll`,
      bad.length === 0,
      bad.join(" || ").slice(0, 600),
    );
    check(
      `${width}: no Ask Faizan request on page loads and navigation; no browser errors`,
      p.calls.length === 0 && p.errs.length === 0,
      p.errs.join(" | "),
    );
    await ctx.close();
  }

  // 2. Launcher design, tooltip, accessible name, keyboard open/close and focus.
  {
    const { ctx, p } = await open({ ip: "192.0.2.152", path: "/about" });
    const style = await p.evaluate((s) => {
      const cs = getComputedStyle(document.querySelector(s));
      return {
        radius: cs.borderRadius,
        backdrop: cs.backdropFilter,
        width: cs.width,
        z: cs.zIndex,
      };
    }, launcher);
    check(
      "launcher: 56px circle, glass backdrop blur, z-index 60 (under the drawer, headers and CV modal)",
      style.radius === "50%" &&
        /blur/.test(style.backdrop) &&
        style.width === "56px" &&
        style.z === "60",
      JSON.stringify(style),
    );
    const name = await p.getAttribute(launcher, "aria-label");
    await p.hover(launcher);
    await sleep(300);
    const tip = await p.evaluate(() => {
      const t = document.querySelector(".ask-widget-tooltip");
      return {
        text: t.textContent,
        opacity: getComputedStyle(t).opacity,
        hidden: t.getAttribute("aria-hidden"),
      };
    });
    check(
      "launcher: accessible name 'Open Ask Faizan AI', aria-expanded=false; hover shows the 'Ask Faizan AI' tooltip",
      name === "Open Ask Faizan AI" &&
        (await p.getAttribute(launcher, "aria-expanded")) === "false" &&
        tip.text === "Ask Faizan AI" &&
        tip.opacity === "1" &&
        tip.hidden === "true",
      JSON.stringify(tip),
    );
    await p.mouse.move(0, 0);
    await p.focus(launcher);
    await p.keyboard.press("Enter");
    await p.waitForSelector(panel);
    const opened = await p.evaluate(() => {
      const d = document.querySelector("#ask-faizan-panel");
      return {
        role: d.getAttribute("role"),
        modal: d.getAttribute("aria-modal"),
        label: document.getElementById(d.getAttribute("aria-labelledby"))?.textContent,
        focus: document.activeElement?.id,
        expanded: document.querySelector(".ask-widget-launcher").getAttribute("aria-expanded"),
        name: document.querySelector(".ask-widget-launcher").getAttribute("aria-label"),
        chips: document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
        welcome: document.querySelector("#ask-faizan-panel .mini-ai-welcome .assistant-bubble")
          ?.textContent,
        privacy: document
          .querySelector("#ask-faizan-panel .mini-ai-privacy")
          ?.textContent.includes("external AI provider (Groq)"),
      };
    });
    check(
      "Enter opens a non-modal dialog labelled 'Ask Faizan AI', with the panel welcome, no chips until typing starts, privacy note and focus in the question box",
      opened.role === "dialog" &&
        opened.modal === "false" &&
        opened.label === "Ask Faizan AI" &&
        opened.focus === "ask-faizan-panel-question" &&
        opened.expanded === "true" &&
        opened.name === "Close Ask Faizan AI" &&
        opened.chips === 0 &&
        opened.welcome ===
          "Hi there! 👋 I’m Faizan’s AI assistant. Ask me anything about his experience, skills, projects or how to reach him." &&
        opened.privacy,
      JSON.stringify(opened),
    );
    await p.keyboard.press("Escape");
    const afterEsc = await p.evaluate(() => ({
      panel: !!document.querySelector("#ask-faizan-panel"),
      focus: document.activeElement?.className,
    }));
    await p.keyboard.press(" ");
    await p.waitForSelector(panel);
    await p.click(".ask-widget-close");
    const afterClose = await p.evaluate(() => ({
      panel: !!document.querySelector("#ask-faizan-panel"),
      focus: document.activeElement?.className,
    }));
    check(
      "Escape and the close button close the panel and return focus to the launcher; Space opens it",
      !afterEsc.panel &&
        afterEsc.focus === "ask-widget-launcher" &&
        !afterClose.panel &&
        afterClose.focus === "ask-widget-launcher",
      JSON.stringify({ afterEsc, afterClose }),
    );
    // Tab order: the page stays reachable while the panel is open (non-modal).
    await p.click(launcher);
    await p.waitForSelector(panel);
    await p.click("h1");
    const pageUsable = await p.evaluate(
      () => !!document.querySelector("#ask-faizan-panel") && !document.querySelector("main").inert,
    );
    check(
      "opening the panel sends no request; the page behind stays usable; no browser errors",
      p.calls.length === 0 && pageUsable && p.errs.length === 0,
      p.errs.join(" | "),
    );
    await ctx.close();
  }

  // 3. The panel at every width and theme: inside the viewport, below the header, axe.
  for (const [width, height] of WIDTHS)
    for (const theme of ["dark", "light"]) {
      const tag = `${theme} @${width}`;
      const { ctx, p } = await open({
        width,
        height,
        theme,
        ip: "192.0.2.153",
        path: "/experience",
      });
      await p.click(launcher);
      await p.waitForSelector(panel);
      await sleep(300);
      const g = await geometry(p);
      const close = await p.evaluate(() => {
        const r = document.querySelector(".ask-widget-close").getBoundingClientRect();
        return { top: r.top, right: r.right };
      });
      const mobile = width <= 560;
      check(
        `${tag}: panel inside the viewport, below the floating header (top ≥ 80px), ${mobile ? "full width above the safe area, launcher hidden" : "≤ 390px wide above the launcher"}; close button reachable; no horizontal scroll`,
        inside(g, g.panel) &&
          g.panel.top >= 80 &&
          (mobile
            ? Math.round(g.panel.left) === 10 &&
              Math.round(g.vw - g.panel.right) === 10 &&
              g.launcher.width === 0
            : g.panel.width <= 390 && g.panel.bottom <= g.launcher.top - 8) &&
          close.top >= 80 &&
          close.right <= g.vw &&
          g.overflow <= 0,
        JSON.stringify({ panel: g.panel, launcher: g.launcher, vw: g.vw, vh: g.vh }),
      );
      if (width === 1440 || width === 390) {
        const axe = await new AxeBuilder({ page: p })
          .include(panel)
          .include(".ask-widget-launcher")
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        check(
          `${tag}: zero axe violations in the open panel and launcher`,
          axe.violations.length === 0,
          axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`).join(", "),
        );
      }
      if (width <= 390) {
        await p.focus("#ask-faizan-panel-question");
        const input = await p.evaluate(() => {
          const r = document.querySelector("#ask-faizan-panel-question").getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, vh: innerHeight };
        });
        check(
          `${tag}: the question box is inside the panel and the viewport`,
          input.top > 0 && input.bottom <= input.vh,
          JSON.stringify(input),
        );
      }
      await p.screenshot({ path: `${SHOTS_DIR}/ask-faizan-widget-${theme}-${width}.png` });
      if (mobile) {
        // The launcher is hidden while the panel is open here, so focus returns after it shows.
        await p.keyboard.press("Escape");
        const back = await p.evaluate(() => ({
          panel: !!document.querySelector("#ask-faizan-panel"),
          focus: document.activeElement?.className,
        }));
        check(
          `${tag}: Escape closes the panel and returns focus to the (again visible) launcher`,
          !back.panel && back.focus === "ask-widget-launcher",
          JSON.stringify(back),
        );
      }
      check(`${tag}: no browser errors`, p.errs.length === 0, p.errs.join(" | "));
      await ctx.close();
    }

  // 4. One conversation: Home card → client navigation → widget → Home card → Clear.
  {
    resetRedis();
    setGroq({ delay: 500 });
    groq.requests = [];
    const { ctx, p } = await open({ ip: "192.0.2.160" });
    const cardSel = "#home-contact .mini-ai-preview";
    await p.click(`${cardSel} .mini-ai-question[data-ai-question="banking"]`);
    await p.waitForFunction(
      (s) => document.querySelectorAll(`${s} .mini-ai-answer-text`).length === 1,
      cardSel,
    );
    // The footer's links are static (the header links may be mid-animation after scrolling).
    await p.locator('footer a[href="/experience"]').first().click();
    await p.waitForURL(`${APP}/experience`);
    // Still the first document: the move to /experience was client-side.
    const navigated = await p.evaluate(
      () => performance.getEntriesByType("navigation").length === 1,
    );
    await p.click(launcher);
    await p.waitForSelector(panel);
    const carried = await p.evaluate(() => ({
      q: [...document.querySelectorAll("#ask-faizan-panel .mini-ai-user-turn")].map(
        (e) => e.textContent,
      ),
      a: [...document.querySelectorAll("#ask-faizan-panel .mini-ai-answer-text")].map((e) =>
        e.textContent.slice(0, 40),
      ),
    }));
    check(
      "shared state: the question asked on the Home card is in the widget after client-side navigation to /experience",
      navigated &&
        JSON.stringify(carried.q) === '["You asked: What is his banking experience?"]' &&
        carried.a.length === 1 &&
        carried.a[0].startsWith("Faizan worked as an IT Project"),
      JSON.stringify({ navigated, carried }),
    );
    await p.fill("#ask-faizan-panel-question", "And what did he do before that?");
    await p.keyboard.press("Enter");
    await p.waitForSelector("#ask-faizan-panel .mini-ai-typing");
    // The panel's chips are hidden once the conversation has begun; its send button is
    // what shows the pending state there.
    const panelPending = await p.evaluate(
      () =>
        document.querySelector("#ask-faizan-panel .mini-ai-send").disabled &&
        document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length === 0,
    );
    await p.waitForFunction(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-answer-text").length === 2,
    );
    const sent = groq.requests.at(-1)?.body.messages ?? [];
    check(
      "a follow-up from the widget sends the shared history (system + 3); the panel is disabled while it is pending",
      sent.length === 4 && sent[1].content === "What is his banking experience?" && panelPending,
      JSON.stringify({ n: sent.length, panelPending }),
    );
    await p.keyboard.press("Escape");
    await p.locator("footer a.footer-reference-brand").click();
    await p.waitForURL(`${APP}/`);
    await p.locator(cardSel).scrollIntoViewIfNeeded();
    const home = await p.evaluate(
      (s) => [...document.querySelectorAll(`${s} .mini-ai-user-turn`)].map((e) => e.textContent),
      cardSel,
    );
    check(
      "back on Home (client-side), the card shows the follow-up asked in the widget",
      JSON.stringify(home) ===
        '["You asked: What is his banking experience?","You asked: And what did he do before that?"]',
      JSON.stringify(home),
    );
    await p.click(`${cardSel} .mini-ai-clear`);
    await p.click(launcher);
    await p.waitForSelector(panel);
    const cleared = await p.evaluate(() => ({
      card: document.querySelectorAll("#home-contact .mini-ai-user-turn").length,
      panel: document.querySelectorAll("#ask-faizan-panel .mini-ai-user-turn").length,
      status: document.getElementById("ask-faizan-status")?.textContent,
      statusCount: document.querySelectorAll('[role="status"]#ask-faizan-status').length,
      dupIds: ["ask-faizan-question", "ask-faizan-panel-question", "miniAiAnswer"].map(
        (id) => document.querySelectorAll(`#${id}`).length,
      ),
    }));
    check(
      "Clear chat on the card clears the widget too; one shared announcer; unique ids with both open",
      cleared.card === 0 &&
        cleared.panel === 0 &&
        cleared.status === "Chat cleared." &&
        cleared.statusCount === 1 &&
        JSON.stringify(cleared.dupIds) === "[1,1,0]",
      JSON.stringify(cleared),
    );
    check(
      "exactly 2 provider requests for 2 questions (none on navigation, opening or clearing); no browser errors",
      groq.requests.length === 2 && p.errs.length === 0,
      `${groq.requests.length} requests; ${p.errs.join(" | ")}`,
    );
    // Double submission from both interfaces at once: one request only.
    groq.requests = [];
    setGroq({ delay: 1200 });
    await p.fill("#ask-faizan-panel-question", "Tell me about Faizan.");
    await p.fill("#ask-faizan-question", "What are his skills?");
    await p.evaluate(() => {
      document.querySelector("#ask-faizan-panel .mini-ai-form").requestSubmit();
      document.querySelector("#home-contact .mini-ai-form").requestSubmit();
    });
    // On Home both interfaces are visible: both show the pending state.
    // (A hidden, cached page such as Home seen from /experience updates when shown again.)
    const pendingBoth = await p.evaluate(() =>
      ["#ask-faizan-panel", "#home-contact"].map(
        (s) =>
          !!document.querySelector(`${s} .mini-ai-typing`) &&
          document.querySelector(`${s} .mini-ai-send`).disabled &&
          [...document.querySelectorAll(`${s} .mini-ai-question`)].every((c) => c.disabled),
      ),
    );
    await p.waitForFunction(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-answer-text").length === 1,
    );
    check(
      "submitting in the card and the widget at the same moment sends one request, both show it pending, and the refused question stays in its box",
      groq.requests.length === 1 &&
        (await p.inputValue("#ask-faizan-question")) === "What are his skills?" &&
        JSON.stringify(pendingBoth) === "[true,true]",
      `${groq.requests.length} requests; pending in [panel, card]: ${JSON.stringify(pendingBoth)}`,
    );
    setGroq();
    await ctx.close();
  }

  // 5. Fallback inside the widget, and reduced motion.
  {
    resetRedis();
    const { ctx, p } = await open({ ip: "192.0.2.161", path: "/" });
    redis.store.set(`ask-faizan:day:${today()}`, { value: "150", exp: Date.now() + 1e8 });
    await p.click(launcher);
    await p.fill("#ask-faizan-panel-question", "Tell me about Faizan.");
    await p.keyboard.press("Enter");
    await p.waitForSelector("#ask-faizan-panel .mini-ai-demo-pill", { timeout: 5000 });
    await sleep(300);
    const before = p.calls.length;
    await p.click('#ask-faizan-panel .mini-ai-question[data-ai-question="contact"]');
    const fb = await p.evaluate(() => ({
      note: document.querySelector("#ask-faizan-panel .mini-ai-note")?.textContent,
      answer: document.querySelector("#ask-faizan-panel .assistant-bubble")?.textContent,
      card: !!document.querySelector("#home-contact .mini-ai-demo-pill"),
      status: document.getElementById("ask-faizan-status")?.textContent,
      dupIds: document.querySelectorAll("#miniAiAnswer").length,
      close: !!document.querySelector("#ask-faizan-panel .ask-widget-close"),
    }));
    check(
      "quota reached in the widget: both widget and card switch to the scripted demo (announced once); chips answer with no request; close button kept",
      fb.note === "Live AI answers have reached today’s limit, so these are pre-written answers." &&
        fb.answer.startsWith("You can reach Faizan by email") &&
        fb.card &&
        fb.status === fb.note &&
        fb.dupIds === 1 &&
        fb.close &&
        p.calls.length === before,
      JSON.stringify(fb),
    );
    await ctx.close();
    const rm = await open({ ip: "192.0.2.162", motion: "reduce", path: "/faq" });
    await rm.p.click(launcher);
    await rm.p.waitForSelector(panel);
    const motion = await rm.p.evaluate(() => ({
      panel: getComputedStyle(document.querySelector("#ask-faizan-panel")).animationName,
      launcher: getComputedStyle(document.querySelector(".ask-widget-launcher")).transitionDuration,
    }));
    check(
      "reduced motion: no panel animation and no launcher transition",
      // The site-wide reduced-motion rule leaves transitions at 0.01 ms at most.
      motion.panel === "none" && parseFloat(motion.launcher) <= 0.00001,
      JSON.stringify(motion),
    );
    await rm.ctx.close();
  }

  // 6. Panel suggestions appear when a first question is started and hide once it is sent
  // (the homepage card always keeps them); the question box stays visible when an
  // on-screen keyboard shortens the panel.
  {
    resetRedis();
    setGroq();
    const { ctx, p } = await open({ ip: "192.0.2.163", path: "/" });
    await p.click(launcher);
    await p.waitForSelector(panel);
    const beforeTyping = await p.evaluate(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
    );
    await p.keyboard.type("Wh");
    const whileTyping = await p.evaluate(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
    );
    await p.click('#ask-faizan-panel .mini-ai-question[data-ai-question="banking"]');
    const asked = await p.evaluate(() => ({
      draft: document.querySelector("#ask-faizan-panel-question").value,
      panelChips: document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
      label: !!document.querySelector("#ask-faizan-panel .mini-ai-suggest-label"),
      cardChips: document.querySelectorAll("#home-contact .mini-ai-question").length,
      cardWelcome: document
        .querySelector("#home-contact .mini-ai-welcome .assistant-bubble")
        ?.textContent.startsWith("Hi! I’m an AI assistant for Faizan Ali’s portfolio."),
      focus: document.activeElement?.id,
      form: !!document.querySelector("#ask-faizan-panel .mini-ai-form"),
    }));
    await p.waitForFunction(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-answer-text").length === 1,
    );
    await p.click("#ask-faizan-panel .mini-ai-clear");
    const cleared = await p.evaluate(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
    );
    await p.keyboard.type("Te");
    const typingAgain = await p.evaluate(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
    );
    await p.keyboard.press("Backspace");
    await p.keyboard.press("Backspace");
    const emptied = await p.evaluate(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
    );
    check(
      "panel: chips only while typing (none on open, 3 after typing); a chip sends, clears the typed text and hides them (focus stays in the question box); none after Clear chat until typing again; emptying the box hides them; the homepage card keeps its 3 chips and V21-era welcome",
      beforeTyping === 0 &&
        whileTyping === 3 &&
        asked.draft === "" &&
        typingAgain === 3 &&
        emptied === 0 &&
        asked.panelChips === 0 &&
        !asked.label &&
        asked.cardChips === 3 &&
        asked.cardWelcome &&
        asked.focus === "ask-faizan-panel-question" &&
        asked.form &&
        cleared === 0,
      JSON.stringify({ beforeTyping, whileTyping, asked, cleared, typingAgain, emptied }),
    );
    await p.fill("#ask-faizan-panel-question", "Tell me about Faizan.");
    await p.keyboard.press("Enter");
    const typed = await p.evaluate(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-question").length,
    );
    await p.waitForFunction(
      () => document.querySelectorAll("#ask-faizan-panel .mini-ai-answer-text").length === 1,
    );
    check(
      "panel: a typed first question hides the suggestions too",
      typed === 0 && p.errs.length === 0,
      `${typed} chips; ${p.errs.join(" | ")}`,
    );
    await ctx.close();

    // Phones: no chips when the panel opens; tapping the question box shows them, for every
    // question. Playwright can't open a real keyboard, so the test sets what the
    // visualViewport handler sets for one (the visible height, the covered height and
    // data-keyboard), and resets it when the keyboard would close.
    for (const [width, height, keyboard] of [
      [390, 844, 336],
      [360, 640, 290],
    ]) {
      const tag = `keyboard @${width}×${height}`;
      const k = await open({ width, height, touch: true, ip: "192.0.2.164", path: "/experience" });
      await k.p.tap(launcher);
      await k.p.waitForSelector(panel);
      await sleep(300);
      const chipCount = () =>
        k.p.evaluate(
          () =>
            [...document.querySelectorAll("#ask-faizan-panel .mini-ai-question")].filter(
              (c) => c.getClientRects().length > 0,
            ).length,
        );
      const setKeyboard = async (open) => {
        await k.p.evaluate(
          ([vh, kb]) => {
            const d = document.querySelector("#ask-faizan-panel");
            d.style.setProperty("--ask-viewport", `${vh - kb}px`);
            d.style.setProperty("--ask-keyboard", `${kb}px`);
            d.dataset.keyboard = kb > 0 ? "true" : "false";
          },
          [height, open ? keyboard : 0],
        );
        await sleep(450); // the panel's 0.3s height transition
      };
      const measure = () =>
        k.p.evaluate((kb) => {
          const r = (s) => document.querySelector(s)?.getBoundingClientRect();
          const panelBox = r("#ask-faizan-panel");
          const input = r("#ask-faizan-panel-question");
          const send = r("#ask-faizan-panel .mini-ai-send");
          const chips = [...document.querySelectorAll("#ask-faizan-panel .mini-ai-question")]
            .filter((c) => c.getClientRects().length > 0)
            .map((c) => Math.round(c.getBoundingClientRect().top));
          return {
            ok:
              panelBox.top >= 0 &&
              input.top >= panelBox.top &&
              send.bottom <= panelBox.bottom &&
              panelBox.bottom <= innerHeight - kb,
            panel: [Math.round(panelBox.top), Math.round(panelBox.bottom)],
            input: [Math.round(input.top), Math.round(input.bottom)],
            conversation: Math.round(r("#ask-faizan-panel .mini-ai-thread").height),
            chips,
            oneRow: chips.length === 3 && chips.every((t) => t === chips[0]),
            footer: getComputedStyle(document.querySelector("#ask-faizan-panel .mini-ai-footer"))
              .display,
            font: getComputedStyle(document.querySelector("#ask-faizan-panel-question")).fontSize,
            z: getComputedStyle(document.querySelector("#ask-faizan-panel")).zIndex,
            focus: document.activeElement?.className,
          };
        }, kb);
      let kb = 0;
      const onOpen = await chipCount();
      await k.p.tap("#ask-faizan-panel-question");
      const onTap = await chipCount();
      kb = keyboard;
      await setKeyboard(true);
      await k.p.keyboard.type("Tell me");
      const typing = await measure();
      await k.p.fill("#ask-faizan-panel-question", "Tell me about Faizan.");
      await k.p.keyboard.press("Enter");
      const sent = await measure();
      kb = 0;
      await setKeyboard(false);
      await k.p.waitForFunction(
        () => document.querySelectorAll("#ask-faizan-panel .mini-ai-answer-text").length === 1,
      );
      const reading = await measure();
      await k.p.tap("#ask-faizan-panel-question");
      const tapAgain = await chipCount();
      kb = keyboard;
      await setKeyboard(true);
      await k.p.keyboard.type("And");
      const again = await measure();
      const thread = await k.p.evaluate(() => {
        const t = document.querySelector("#ask-faizan-panel .mini-ai-thread");
        return Math.abs(t.scrollHeight - t.clientHeight - t.scrollTop) <= 2;
      });
      await k.p.screenshot({ path: `${SHOTS_DIR}/ask-faizan-widget-keyboard-${width}.png` });
      check(
        `${tag}: no chips on open or on tapping the question box; typing shows them, for the first and the next question; while typing the panel fills the area above the keyboard (over the header) with the chips in one row, the question box and send button visible and room for the conversation; after sending, the chips hide and the keyboard closes (focus on the conversation) and the panel returns below the header`,
        onOpen === 0 &&
          onTap === 0 &&
          tapAgain === 0 &&
          typing.ok &&
          typing.oneRow &&
          typing.conversation >= 60 &&
          typing.z === "96" &&
          typing.footer === "none" &&
          typing.font === "16px" &&
          sent.chips.length === 0 &&
          sent.focus.includes("mini-ai-thread") &&
          reading.ok &&
          reading.panel[0] >= 80 &&
          reading.chips.length === 0 &&
          again.ok &&
          again.oneRow &&
          again.conversation >= 60 &&
          thread &&
          k.p.errs.length === 0,
        JSON.stringify({
          onOpen,
          onTap,
          tapAgain,
          typing,
          sent,
          reading,
          again,
          thread,
          errs: k.p.errs,
        }),
      );
      await k.ctx.close();
    }

    // A phone held sideways: a short panel without a keyboard still shows the question box.
    const l = await open({ width: 844, height: 390, ip: "192.0.2.165", path: "/experience" });
    await l.p.click(launcher);
    await l.p.waitForSelector(panel);
    await sleep(300);
    const side = await l.p.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const box = r("#ask-faizan-panel");
      const input = r("#ask-faizan-panel-question");
      const send = r("#ask-faizan-panel .mini-ai-send");
      return {
        inside: input.top >= box.top && send.bottom <= box.bottom && box.bottom <= innerHeight,
        below: box.top >= 80,
        panel: [box.top, box.bottom],
        input: [input.top, input.bottom],
      };
    });
    await l.p.screenshot({ path: `${SHOTS_DIR}/ask-faizan-widget-landscape-844.png` });
    check(
      "landscape @844×390: the question box and send button are inside the panel, below the floating header",
      side.inside && side.below && l.p.errs.length === 0,
      JSON.stringify({ side, errs: l.p.errs }),
    );
    await l.ctx.close();
  }
};
