/**
 * The runtime's own styles for the overlay: where the character sits, the
 * bubble, the menu. The pack's CSS only dresses the picture. Colours, radii,
 * shadows and the font come from the panel's tokens, which inherit into the
 * shadow root, so the overlay follows the panel's theme.
 *
 * The reduced-motion and paused rules live here and not in the pack on
 * purpose: they must hold for every pack.
 */
export const baseCss = `
:host {
  --mascot-gap: 16px;
  --mascot-size: 72px;
  --mascot-focus: var(--uid-color-focus-ring, var(--uid-color-primary, #0d9488));
  --mascot-focus-glow: var(--uid-focus-glow, 0 0 0 3px color-mix(in srgb, var(--mascot-focus) 24%, transparent), 0 0 14px 3px color-mix(in srgb, var(--mascot-focus) 34%, transparent));
  position: fixed;
  z-index: var(--uid-z-fixed, 150);
  display: block;
  pointer-events: none;
  color: var(--uid-color-text-primary, #18181b);
  font-family: var(--uid-font-family-sans, system-ui, -apple-system, 'Segoe UI', sans-serif);
  font-size: var(--uid-font-size-sm, 13px);
  line-height: 1.4;
}
:host([hidden]) { display: none; }
:host([data-size="s"]) { --mascot-size: 56px; }
:host([data-size="m"]) { --mascot-size: 72px; }
:host([data-size="l"]) { --mascot-size: 96px; }
:host([data-corner="bottom-right"]) { right: var(--mascot-gap); bottom: calc(var(--mascot-gap) + var(--mascot-lift, 0px)); }
:host([data-corner="bottom-left"]) { left: var(--mascot-gap); bottom: calc(var(--mascot-gap) + var(--mascot-lift, 0px)); }
:host([data-corner^="bottom"]) { transition: bottom 0.2s ease-out; }
:host([data-modifiers~="reduced"]) { transition: none; }
:host([data-corner="top-right"]) { right: var(--mascot-gap); top: var(--mascot-gap); }
:host([data-corner="top-left"]) { left: var(--mascot-gap); top: var(--mascot-gap); }

@media print { :host { display: none; } }

/* Rules below set display on the same elements, which would beat the hidden attribute. */
[hidden] { display: none !important; }

.root {
  position: relative;
  width: var(--mascot-size);
  height: var(--mascot-size);
  opacity: 0;
  transition: opacity 0.3s ease-out;
}
.root[data-ready] { opacity: 1; }
.root[data-settling] { transition: transform 0.2s ease-out, opacity 0.3s ease-out; }
:host([data-modifiers~="reduced"]) .root[data-settling] { transition: none; }

.trigger {
  all: unset;
  box-sizing: border-box;
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  pointer-events: auto;
  cursor: pointer;
}
:host([data-draggable]) .trigger { cursor: grab; touch-action: none; }
:host([data-dragging]) .trigger { cursor: grabbing; }
.trigger { user-select: none; -webkit-user-select: none; }
.trigger:focus-visible,
.item:focus-visible,
.card-link:focus-visible,
.card-close:focus-visible,
.card-ask-send:focus-visible,
.card-ask-action:focus-visible,
.card-ask-input:focus-visible,
.restore:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow: var(--mascot-focus-glow);
}
/* The artwork is a square box around a round body: only the round trigger takes clicks. */
.character { width: 100%; height: 100%; pointer-events: none; }
.character svg { display: block; width: 100%; height: 100%; overflow: visible; }

.bubble,
.menu,
.card {
  position: absolute;
  box-sizing: border-box;
  background: var(--uid-color-surface-raised, #fff);
  color: var(--uid-color-text-primary, #18181b);
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-lg, 10px);
  box-shadow: var(--uid-shadow-md, 0 4px 12px rgb(0 0 0 / 0.08));
}
:host([data-corner^="bottom"]) .bubble,
:host([data-corner^="bottom"]) .menu,
:host([data-corner^="bottom"]) .card { bottom: calc(100% + 8px); }
:host([data-corner^="top"]) .bubble,
:host([data-corner^="top"]) .menu,
:host([data-corner^="top"]) .card { top: calc(100% + 8px); }
:host([data-corner$="right"]) .bubble,
:host([data-corner$="right"]) .menu,
:host([data-corner$="right"]) .card { right: 0; }
:host([data-corner$="left"]) .bubble,
:host([data-corner$="left"]) .menu,
:host([data-corner$="left"]) .card { left: 0; }

.bubble {
  width: max-content;
  max-width: 240px;
  padding: 8px 12px;
  pointer-events: none;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.15s ease-out, transform 0.15s ease-out;
}
.bubble[data-visible] { opacity: 1; transform: none; }

.menu {
  min-width: 200px;
  max-width: min(320px, calc(100vw - 32px));
  padding: 4px;
  pointer-events: auto;
}
.separator {
  height: 1px;
  margin: 4px 6px;
  background: var(--uid-color-border, #e4e4e7);
}
.item {
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 7px 10px;
  border-radius: var(--uid-radius-md, 6px);
  cursor: pointer;
}
.item:hover,
.item:focus-visible { background: var(--uid-color-surface-hover, rgb(0 0 0 / 0.05)); }
.item[aria-checked="true"]::after {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--uid-color-primary, #0d9488);
}

/* The card of the help: a hint with a link, or the window of the consent for the support. Not modal. */
.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: max-content;
  min-width: 220px;
  max-width: min(320px, calc(100vw - 32px));
  padding: 12px 14px;
  pointer-events: auto;
}
.card:focus { outline: none; }
.card-title { font-weight: 600; }
.card-text {
  margin: 0;
  color: var(--uid-color-text-secondary, #52525b);
  overflow-wrap: anywhere;
}
.card-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-wrap: anywhere;
}
.card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}
.card-link,
.card-close,
.card-ask-send,
.card-ask-action {
  all: unset;
  box-sizing: border-box;
  display: inline-block;
  padding: 5px 10px;
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-md, 6px);
  cursor: pointer;
}
.card-link:hover,
.card-close:hover,
.card-ask-action:hover { background: var(--uid-color-surface-hover, rgb(0 0 0 / 0.05)); }
.card-link[data-primary],
.card-ask-send {
  border-color: transparent;
  background: var(--uid-color-primary, #0d9488);
  color: var(--uid-color-primary-contrast, #fff);
}
.card-link[data-primary]:hover,
.card-ask-send:hover { background: var(--uid-color-primary, #0d9488); opacity: 0.9; }
.card-ask-send:disabled { opacity: 0.5; cursor: default; }

/* The card of a question (ADR-008): a field, a note on the privacy and the place of the answer. */
.card[data-ask] { width: min(320px, calc(100vw - 32px)); }
.card-ask-label { font-weight: 500; }
.card-ask-input {
  box-sizing: border-box;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-md, 6px);
  background: transparent;
  color: inherit;
  font: inherit;
  resize: vertical;
}
.card-ask-privacy,
.card-ask-note,
.card-ask-sources-label { font-size: 0.9em; }
.card-ask-answer { display: flex; flex-direction: column; gap: 6px; }
.card-ask-answer:empty { display: none; }
.card-ask-text { white-space: pre-line; color: var(--uid-color-text-primary, #18181b); }
.card-ask-sources {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-wrap: anywhere;
}
.card-ask-sources a { color: var(--uid-color-primary, #0d9488); }

/* R-18: the ring around the place a hint points at. It lives in a layer of its own and takes no clicks. */
.point-ring {
  position: fixed;
  box-sizing: border-box;
  border: 2px solid var(--uid-color-primary, #0d9488);
  border-radius: var(--uid-radius-md, 6px);
  box-shadow: 0 0 0 3px rgb(13 148 136 / 0.25);
  pointer-events: none;
  animation: mascot-ring 1.6s ease-in-out infinite;
}
@keyframes mascot-ring {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}
:host([data-modifiers~="reduced"]) .point-ring { animation: none; }

/* R-21: the mood of the system. The colour follows the worst status of the indicators of the top bar. */
.badge {
  display: none;
  position: absolute;
  top: 2px;
  right: 2px;
  box-sizing: border-box;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--uid-color-surface-raised, #fff);
  background: var(--uid-color-warning, #d97706);
  pointer-events: none;
}
:host([data-modifiers~="concern"]) .badge { display: block; }
:host([data-concern="error"]) .badge { background: var(--uid-color-danger, #dc2626); }

.restore {
  all: unset;
  box-sizing: border-box;
  display: block;
  width: 20px;
  height: 20px;
  margin: 0 0 0 auto;
  border-radius: 50%;
  border: 2px solid var(--uid-color-primary, #0d9488);
  background: var(--uid-color-surface-raised, #fff);
  opacity: 0.7;
  pointer-events: auto;
  cursor: pointer;
}
.restore:hover { opacity: 1; }
:host([data-hidden]) .root { width: 20px; height: 20px; }

svg[data-modifiers~="reduced"],
svg[data-modifiers~="reduced"] * {
  animation: none !important;
  transition: none !important;
}
svg[data-modifiers~="paused"],
svg[data-modifiers~="paused"] * { animation-play-state: paused !important; }

@media (prefers-reduced-motion: reduce) {
  .root, .root[data-settling], .bubble { transition: none; }
  .point-ring { animation: none; }
}
`
