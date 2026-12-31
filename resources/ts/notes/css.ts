/** The styles of the card and of the reminders. They go into the shadow root of the mascot as a constructed stylesheet, which a strict CSP allows. */
export const css = `
.card[data-own] { width: min(340px, calc(100vw - 32px)); }
.card-body { display: flex; flex-direction: column; gap: 8px; }
.note-field { display: flex; flex-direction: column; gap: 4px; font-weight: 500; }
.note-input {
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
.note-input:focus-visible,
.note:focus-visible,
.note-btn:focus-visible {
  outline: 2px solid var(--uid-color-focus-ring, var(--uid-color-primary, #0d9488));
  outline-offset: 2px;
}
.notes {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 240px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.note {
  all: unset;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-md, 6px);
  cursor: pointer;
}
.note:hover { background: var(--uid-color-surface-hover, rgb(0 0 0 / 0.05)); }
.note-title { font-weight: 500; overflow-wrap: anywhere; }
.note-muted { margin: 0; font-size: 0.9em; color: var(--uid-color-text-secondary, #52525b); }
.note-muted[data-over] { color: var(--uid-color-danger, #dc2626); }
.note-error { margin: 0; color: var(--uid-color-danger, #dc2626); overflow-wrap: anywhere; }
.note-error:empty { display: none; }
.note-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.note-btn {
  all: unset;
  box-sizing: border-box;
  display: inline-block;
  padding: 5px 10px;
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-md, 6px);
  cursor: pointer;
}
.note-btn:hover { background: var(--uid-color-surface-hover, rgb(0 0 0 / 0.05)); }
.note-btn[data-primary] {
  border-color: transparent;
  background: var(--uid-color-primary, #0d9488);
  color: var(--uid-color-primary-contrast, #fff);
}
.note-btn[data-confirm] { border-color: var(--uid-color-danger, #dc2626); color: var(--uid-color-danger, #dc2626); }
.note-btn:disabled { opacity: 0.5; cursor: default; }

/* A reminder stands beside the character, not over it: the card of the notes and the bubble keep their places. */
.reminders {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(300px, calc(100vw - 32px));
  pointer-events: none;
}
:host([data-corner^="bottom"]) .reminders { bottom: 0; }
:host([data-corner^="top"]) .reminders { top: 0; }
:host([data-corner$="right"]) .reminders { right: calc(100% + 8px); }
:host([data-corner$="left"]) .reminders { left: calc(100% + 8px); }
.reminder {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  background: var(--uid-color-surface-raised, #fff);
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-lg, 10px);
  box-shadow: var(--uid-shadow-md, 0 4px 12px rgb(0 0 0 / 0.08));
  pointer-events: auto;
}
.reminder-title { font-weight: 600; overflow-wrap: anywhere; }
`
