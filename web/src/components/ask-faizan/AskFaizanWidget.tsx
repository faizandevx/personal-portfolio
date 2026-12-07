"use client";

import { useEffect, useRef, useState } from "react";
import AskFaizanChat from "@/components/ask-faizan/AskFaizanChat";
import ScriptedPreview from "@/components/ask-faizan/ScriptedPreview";
import { FALLBACK_NOTES } from "@/content/ask-faizan";
import { useAskFaizan } from "@/context/AskFaizanContext";

// The floating Ask Faizan AI widget (approved 2026-11-29, CLAUDE.md change 34): a small
// launcher in the bottom-right corner of every page and a non-modal chat panel above it.
// It shows the same conversation as the homepage card (AskFaizanContext) and is only
// rendered when the live AI is configured, so builds without it keep the V21 pages.
// - Closed on load; opening it sends nothing. Only a submitted question calls the API.
// - The panel is a non-modal dialog: the page stays usable. Escape or the close button
//   closes it and returns focus to the launcher.
// - On phones the panel fills the width and follows the visual viewport, so the
//   question box stays above the on-screen keyboard.
export default function AskFaizanWidget() {
  const { live, fallback } = useAskFaizan();
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);

  // Return focus to the launcher after the panel has closed. It must wait for the
  // render: on phones the launcher is hidden (display: none) while the panel is open.
  useEffect(() => {
    if (open || !restoreFocus.current) return;
    restoreFocus.current = false;
    launcherRef.current?.focus();
  }, [open]);

  // Move focus into the panel when it opens: the question box with a mouse or keyboard;
  // the panel itself on touch screens, so the keyboard doesn't pop up uninvited. When
  // the chat falls back to the scripted demo, its content is replaced, so the panel
  // takes the focus again.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const input = panel?.querySelector<HTMLInputElement>("input.mini-ai-input");
    if (input && window.matchMedia("(pointer: fine)").matches) input.focus();
    else panel?.focus();
  }, [open, fallback]);

  // Keep the panel inside the visible area when an on-screen keyboard shrinks it.
  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = panelRef.current;
    if (!open || !viewport || !panel) return;
    const update = () => {
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      panel.style.setProperty("--ask-keyboard", `${Math.round(covered)}px`);
      panel.style.setProperty("--ask-viewport", `${Math.round(viewport.height)}px`);
      // A keyboard (not just a browser toolbar) is open: the panel makes room for typing.
      panel.dataset.keyboard = covered > 120 ? "true" : "false";
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [open]);

  if (!live) return null;

  const close = () => {
    restoreFocus.current = true;
    setOpen(false);
  };
  const closeButton = (
    <button type="button" className="ask-widget-close" aria-label="Close chat" onClick={close}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">
        <path d="M6 6l12 12M18 6L6 18" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );

  return (
    <div className="ask-widget" data-open={open ? "true" : "false"}>
      {open && (
        <div
          ref={panelRef}
          id="ask-faizan-panel"
          className="ask-widget-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="ask-faizan-panel-title"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close();
            }
          }}
        >
          {fallback ? (
            <ScriptedPreview
              variant="panel"
              note={FALLBACK_NOTES[fallback]}
              headerAction={closeButton}
            />
          ) : (
            <AskFaizanChat variant="panel" headerAction={closeButton} />
          )}
        </div>
      )}
      <button
        ref={launcherRef}
        type="button"
        className="ask-widget-launcher"
        aria-label={open ? "Close Ask Faizan AI" : "Open Ask Faizan AI"}
        aria-expanded={open}
        aria-controls="ask-faizan-panel"
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) close();
        }}
      >
        <span className="ask-widget-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path
              d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 19.5l1.4-4.3A7.5 7.5 0 1 1 20 11.5Z"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M12.5 8.2v6.6M9.2 11.5h6.6M10.2 9.2l4.6 4.6M14.8 9.2l-4.6 4.6"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="ask-widget-tooltip" aria-hidden="true">
          Ask Faizan AI
        </span>
      </button>
    </div>
  );
}
