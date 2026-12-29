const g = {
  privacy: 1,
  danger: 2,
  offline: 3,
  error: 4,
  "long-wait": 5,
  thinking: 6,
  search: 7,
  shrug: 7,
  success: 8,
  blocked: 8,
  lost: 8,
  welcome: 8,
  idle: 9,
  sleep: 9
}, y = {
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3
};
function W(a) {
  return {
    state: "idle",
    modifiers: { disguise: !1, dark: !1, reduced: !1, paused: !1, ...a.modifiers },
    quiet: a.quiet ?? !1,
    authenticated: a.authenticated,
    greeted: !1,
    lastWelcomeAt: a.lastWelcomeAt,
    lastActivityAt: a.now,
    field: !1,
    reveal: !1,
    danger: !1,
    search: !1,
    browserOffline: a.browserOffline ?? !1,
    networkDown: !1,
    requests: {},
    longWaitSpoken: !1,
    moment: null,
    cooldownUntil: { success: 0, error: 0, speak: 0 }
  };
}
function d(a, t) {
  return a.name === t ? a.payload : null;
}
function _(a, t, e, n = y) {
  const s = {
    ...a,
    modifiers: { ...a.modifiers },
    requests: { ...a.requests },
    cooldownUntil: { ...a.cooldownUntil }
  }, i = [];
  s.moment !== null && e >= s.moment.until && (s.moment = null);
  const o = (l) => {
    s.quiet || e < s.cooldownUntil.speak || (s.cooldownUntil.speak = e + n.cooldownMs.speak, i.push({ type: "speak", phrase: l }));
  }, r = (l) => s.moment !== null && g[s.moment.kind] < g[l] ? !1 : (s.moment = { kind: l, until: e + n.momentMs[l] }, !0);
  switch (t.type) {
    case "activity":
      s.lastActivityAt = e;
      break;
    case "online":
      s.browserOffline = !t.online, t.online && (s.networkDown = !1);
      break;
    case "modifier":
      s.modifiers[t.name] = t.on;
      break;
    case "quiet":
      s.quiet = t.on;
      break;
    case "tick":
      break;
    case "event": {
      const l = d(t, "page:enter");
      l !== null && (l.kind === "forbidden" && r("blocked"), l.kind === "notFound" && r("lost"), s.authenticated && !s.greeted && l.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || e - s.lastWelcomeAt >= n.welcomeEveryMs) && r("welcome") && (s.lastWelcomeAt = e, i.push({ type: "persist", lastWelcomeAt: e }), o("welcome"))));
      const x = d(t, "request:start");
      x !== null && (s.requests[x.id] = { at: e, background: x.background });
      const p = d(t, "request:end");
      if (p !== null) {
        const E = s.requests[p.id];
        delete s.requests[p.id], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1), p.ok ? s.networkDown = !1 : p.error === "network" ? s.networkDown = !0 : p.error === "server" && E?.background !== !0 && u();
      }
      const M = d(t, "toast");
      M?.level === "success" && e >= s.cooldownUntil.success && (s.cooldownUntil.success = e + n.cooldownMs.success, r("success")), M?.level === "error" && u(), d(t, "confirm:open")?.destructive === !0 && !s.danger && (s.danger = !0, o("danger")), t.name === "confirm:close" && (s.danger = !1), t.name === "reveal:open" && (s.reveal = !0), t.name === "reveal:close" && (s.reveal = !1);
      const q = d(t, "field:focus");
      q !== null && (s.field = q.sensitive), t.name === "field:blur" && (s.field = !1), t.name === "search:open" && (s.search = !0), t.name === "search:close" && (s.search = !1), d(t, "search:results")?.empty === !0 && s.search && r("shrug");
      const v = d(t, "auth:change");
      v !== null && (s.authenticated = v.authenticated, v.authenticated || (s.greeted = !1), s.modifiers.disguise = v.impersonating || v.rolePreview);
      const S = d(t, "theme:change");
      S !== null && (s.modifiers.dark = S.theme === "dark");
      break;
    }
  }
  function u() {
    e < s.cooldownUntil.error || (s.cooldownUntil.error = e + n.cooldownMs.error, r("error") && o("error"));
  }
  const m = e - s.lastActivityAt >= n.sleepMs, b = D(s), c = b === null ? 0 : e - b;
  let h = m ? "sleep" : "idle";
  const f = (l) => {
    g[l] < g[h] && (h = l);
  };
  return (s.field || s.reveal) && f("privacy"), s.danger && f("danger"), (s.browserOffline || s.networkDown) && f("offline"), c >= n.longWaitMs ? f("long-wait") : c >= n.thinkingMs && f("thinking"), s.search && f("search"), s.moment !== null && g[s.moment.kind] <= g[h] && (h = s.moment.kind), s.state = h, c >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, o("long-wait")), { state: s, effects: i, wakeAt: N(s, e, n, b) };
}
function D(a) {
  let t = null;
  for (const e of Object.values(a.requests))
    e.background || (t === null || e.at < t) && (t = e.at);
  return t;
}
function N(a, t, e, n) {
  const s = [];
  a.moment !== null && s.push(a.moment.until), n !== null && s.push(n + e.thinkingMs, n + e.longWaitMs), s.push(a.lastActivityAt + e.sleepMs);
  const i = s.filter((o) => o > t);
  return i.length === 0 ? null : Math.min(...i);
}
const C = ["bottom-right", "bottom-left", "top-right", "top-left"], I = ["s", "m", "l"];
function k(a) {
  return typeof a == "object" && a !== null && !Array.isArray(a) ? a : {};
}
function A(a, t) {
  return typeof a == "number" && Number.isFinite(a) && a > 0 ? a : t;
}
function F(a) {
  const t = k(a), e = k(t.thresholds), n = {};
  for (const [o, r] of Object.entries(k(t.phrases))) {
    const u = Object.entries(k(r)).filter((m) => typeof m[1] == "string");
    n[o] = Object.fromEntries(u);
  }
  const s = C.find((o) => o === t.corner) ?? "bottom-right", i = I.find((o) => o === t.size) ?? "m";
  return {
    corner: s,
    size: i,
    showOnLogin: t.show_on_login === !0,
    quiet: t.quiet === !0,
    phrases: n,
    director: {
      ...y,
      thinkingMs: A(e.thinking_ms, y.thinkingMs),
      longWaitMs: A(e.long_wait_ms, y.longWaitMs),
      sleepMs: A(e.sleep_ms, y.sleepMs)
    }
  };
}
const R = 1, U = `
:host {
  --mascot-gap: 16px;
  --mascot-size: 72px;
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
.trigger:focus-visible,
.item:focus-visible,
.restore:focus-visible {
  outline: 2px solid var(--uid-color-focus-ring, var(--uid-color-primary, #0d9488));
  outline-offset: 2px;
}
/* The artwork is a square box around a round body: only the round trigger takes clicks. */
.character { width: 100%; height: 100%; pointer-events: none; }
.character svg { display: block; width: 100%; height: 100%; overflow: visible; }

.bubble,
.menu {
  position: absolute;
  box-sizing: border-box;
  background: var(--uid-color-surface-raised, #fff);
  color: var(--uid-color-text-primary, #18181b);
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-lg, 10px);
  box-shadow: var(--uid-shadow-md, 0 4px 12px rgb(0 0 0 / 0.08));
}
:host([data-corner^="bottom"]) .bubble,
:host([data-corner^="bottom"]) .menu { bottom: calc(100% + 8px); }
:host([data-corner^="top"]) .bubble,
:host([data-corner^="top"]) .menu { top: calc(100% + 8px); }
:host([data-corner$="right"]) .bubble,
:host([data-corner$="right"]) .menu { right: 0; }
:host([data-corner$="left"]) .bubble,
:host([data-corner$="left"]) .menu { left: 0; }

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
  padding: 4px;
  pointer-events: auto;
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
  .root, .bubble { transition: none; }
}
`, j = `/*
 * Ball: the built-in character of laravel-admin-mascot.
 *
 * The pack only dresses the states. What the runtime sets on the root <svg>:
 * data-state, data-modifiers, --look-x and --look-y (-1..1) and the --mascot-*
 * variables of the manifest. The runtime also switches animations off for
 * reduced motion and pauses them, so every state is told apart by properties
 * (opacity, transform, colour) and not by motion alone.
 */

svg {
  --mascot-signal: var(--mascot-accent);
}
svg[data-state="danger"] { --mascot-signal: var(--mascot-warn); }
svg[data-state="error"],
svg[data-state="blocked"] { --mascot-signal: var(--mascot-danger); }
svg[data-state="offline"] { --mascot-signal: var(--mascot-muted); }

.ground { fill: var(--mascot-ground); opacity: 0.16; }

.body { fill: var(--mascot-body); stroke: var(--mascot-outline); stroke-width: 1.5; }
.sheen { fill: #fff; opacity: 0.08; }
.shine { fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; opacity: 0.3; }

.squash {
  transform-box: view-box;
  transform-origin: 48px 84px;
  animation: ball-breathe 4.4s ease-in-out infinite;
}
.mover {
  transform-box: view-box;
  transform-origin: 48px 84px;
  transition: transform 0.2s ease-out;
}

/* Eyes */
.eyes {
  transform: translate(calc(var(--look-x, 0) * 2.4px), calc(var(--look-y, 0) * 1.8px));
  transition: transform 0.12s linear;
}
.eye {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.18s ease-out, opacity 0.15s;
  animation: ball-blink 5.2s infinite;
}
.sclera { fill: var(--mascot-sclera); }
.pupil {
  fill: var(--mascot-pupil);
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.18s ease-out;
}
.glint { fill: var(--mascot-sclera); }
.iris {
  transform: translate(calc(var(--look-x, 0) * 2.6px), calc(var(--look-y, 0) * 2.6px));
  transition: transform 0.12s linear;
}

.arcs path,
.brows path,
.glasses circle,
.glasses path {
  fill: none;
  stroke: var(--mascot-face);
  stroke-width: 3.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.glasses circle,
.glasses path { stroke-width: 2.4; }
.arcs,
.brows,
.glasses { opacity: 0; transition: opacity 0.15s; }

/* The halo: a ring that carries the state's colour */
.halo {
  fill: none;
  stroke: var(--mascot-signal);
  stroke-width: 3;
  opacity: 0;
  transform-box: view-box;
  transform-origin: 48px 48px;
  transition: opacity 0.2s;
}

/* Marks beside the ball */
.mark {
  fill: none;
  stroke: var(--mascot-signal);
  stroke-width: 3.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0;
  transition: opacity 0.15s;
}
.mark-z { stroke: var(--mascot-muted); }
.mark-drop { fill: var(--mascot-accent); stroke: none; }
.mark-check { stroke: var(--mascot-accent); stroke-width: 4.5; }

/* sleep */
svg[data-state="sleep"] .squash { animation-duration: 7s; }
svg[data-state="sleep"] .eye { opacity: 0; }
svg[data-state="sleep"] .closed { opacity: 1; }
svg[data-state="sleep"] .mark-z { opacity: 1; animation: ball-float 3.6s ease-in-out infinite; }

/* privacy: the eyes are shut. This is a gesture, not a guarantee. */
svg[data-state="privacy"] .eye { opacity: 0; }
svg[data-state="privacy"] .closed { opacity: 1; }

/* welcome */
svg[data-state="welcome"] .eye { opacity: 0; }
svg[data-state="welcome"] .happy { opacity: 1; }
svg[data-state="welcome"] .halo { opacity: 0.9; }
svg[data-state="welcome"] .mover { animation: ball-hop 0.6s ease-out 2; }

/* success */
svg[data-state="success"] .eye { opacity: 0; }
svg[data-state="success"] .happy { opacity: 1; }
svg[data-state="success"] .halo { opacity: 0.9; }
svg[data-state="success"] .mark-check { opacity: 1; }
svg[data-state="success"] .mover { animation: ball-hop 0.5s ease-out 1; }

/* thinking: looks up and aside, a ring runs around */
svg[data-state="thinking"] .iris { transform: translate(2.4px, -2.6px); }
svg[data-state="thinking"] .halo {
  opacity: 0.9;
  stroke-dasharray: 58 219;
  animation: ball-spin 2.4s linear infinite;
}

/* long-wait: the same, slower, with a drop of sweat and heavy eyelids */
svg[data-state="long-wait"] .iris { transform: translate(2.4px, -1.6px); }
svg[data-state="long-wait"] .eye { transform: scaleY(0.6); animation: none; }
svg[data-state="long-wait"] .halo {
  opacity: 0.9;
  stroke-dasharray: 58 219;
  animation: ball-spin 6s linear infinite;
}
svg[data-state="long-wait"] .mark-drop { opacity: 1; }

/* search: eyes wide, scanning */
svg[data-state="search"] .eye { transform: scale(1.12); animation: none; }
svg[data-state="search"] .iris { animation: ball-scan 1.6s ease-in-out infinite; }
svg[data-state="search"] .halo { opacity: 0.55; }

/* shrug: tilts and asks */
svg[data-state="shrug"] .mover { transform: rotate(-7deg); }
svg[data-state="shrug"] .mark-q { opacity: 1; }

/* lost: looks around */
svg[data-state="lost"] .iris { animation: ball-wander 2.6s ease-in-out infinite; }
svg[data-state="lost"] .mark-q { opacity: 1; }

/* danger: wide eyes, small pupils, worried brows, a warm ring */
svg[data-state="danger"] .brows { opacity: 1; }
svg[data-state="danger"] .eye { transform: scale(1.08); animation: none; }
svg[data-state="danger"] .pupil { transform: scale(0.7); }
svg[data-state="danger"] .halo { opacity: 0.9; }
svg[data-state="danger"] .mark-bang { opacity: 1; }
svg[data-state="danger"] .squash { animation: ball-alert 1.2s ease-in-out infinite; }

/* error: worried brows, a red ring, a short shake */
svg[data-state="error"] .brows { opacity: 1; }
svg[data-state="error"] .pupil { transform: scale(0.75); }
svg[data-state="error"] .halo { opacity: 0.9; }
svg[data-state="error"] .mark-bang { opacity: 1; }
svg[data-state="error"] .mover { animation: ball-shake 0.4s linear 2; }

/* blocked: like an error, without the shake */
svg[data-state="blocked"] .brows { opacity: 1; }
svg[data-state="blocked"] .pupil { transform: scale(0.75); }
svg[data-state="blocked"] .halo { opacity: 0.9; }
svg[data-state="blocked"] .mark-bang { opacity: 1; }

/* offline: heavy eyes and a dotted grey ring */
svg[data-state="offline"] .eye { transform: scaleY(0.5); animation: none; }
svg[data-state="offline"] .iris { transform: translate(0, 1.6px); }
svg[data-state="offline"] .halo { opacity: 0.8; stroke-dasharray: 3 9; }

/* disguise: glasses, over any state */
svg[data-modifiers~="disguise"] .glasses { opacity: 1; }

@keyframes ball-breathe {
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(1.015, 1.03); }
}
@keyframes ball-alert {
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(1.04, 0.97); }
}
@keyframes ball-blink {
  0%, 92%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(0.08); }
}
@keyframes ball-hop {
  0%, 100% { transform: translateY(0); }
  45% { transform: translateY(-10px); }
}
@keyframes ball-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-2px); }
  75% { transform: translateX(2px); }
}
@keyframes ball-spin {
  to { transform: rotate(360deg); }
}
@keyframes ball-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
@keyframes ball-scan {
  0%, 100% { transform: translate(-2.4px, 1.2px); }
  50% { transform: translate(2.4px, 1.2px); }
}
@keyframes ball-wander {
  0%, 100% { transform: translate(-2.4px, 0); }
  33% { transform: translate(2.4px, -1.6px); }
  66% { transform: translate(0.8px, 2.4px); }
}
`, Y = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <clipPath id="ball-clip">
      <circle cx="48" cy="50" r="34"/>
    </clipPath>
  </defs>
  <ellipse class="ground" cx="48" cy="89" rx="24" ry="4"/>
  <circle class="halo" cx="48" cy="48" r="45"/>
  <g class="mover">
    <g class="squash">
      <circle class="body" cx="48" cy="50" r="34"/>
      <circle class="sheen" cx="36" cy="37" r="27" clip-path="url(#ball-clip)"/>
      <path class="shine" d="M24 42a25 25 0 0 1 12-15"/>
      <g id="eyes" class="eyes">
        <g class="eye">
          <circle class="sclera" cx="37" cy="51" r="9"/>
          <g class="iris">
            <circle class="pupil" cx="37" cy="51" r="4.6"/>
            <circle class="glint" cx="35.2" cy="48.8" r="1.5"/>
          </g>
        </g>
        <g class="eye">
          <circle class="sclera" cx="59" cy="51" r="9"/>
          <g class="iris">
            <circle class="pupil" cx="59" cy="51" r="4.6"/>
            <circle class="glint" cx="57.2" cy="48.8" r="1.5"/>
          </g>
        </g>
      </g>
      <g class="arcs happy">
        <path d="M28 54q9-11 18 0"/>
        <path d="M50 54q9-11 18 0"/>
      </g>
      <g class="arcs closed">
        <path d="M28 50q9 8 18 0"/>
        <path d="M50 50q9 8 18 0"/>
      </g>
      <g class="brows">
        <path d="M29 38l15-5"/>
        <path d="M67 38l-15-5"/>
      </g>
      <g class="glasses">
        <circle cx="37" cy="51" r="11.5"/>
        <circle cx="59" cy="51" r="11.5"/>
        <path d="M48.5 50.5h-1"/>
      </g>
    </g>
  </g>
  <path class="mark mark-z" d="M70 16h10l-10 12h10"/>
  <path class="mark mark-q" d="M72 20c0-7 12-7 12 0c0 5-6 5-6 11M78 38v.1"/>
  <path class="mark mark-drop" d="M80 14c-5 7-6 10-6 12a6 6 0 0 0 12 0c0-2-1-5-6-12z"/>
  <path class="mark mark-check" d="M68 24l7 7l13-15"/>
  <path class="mark mark-bang" d="M80 12v15M80 35v.1"/>
</svg>
`, B = 1, $ = "ball", G = { en: "Ball", ru: "Шарик" }, H = "0.1.0", K = "Denis Skripchenko", X = "MIT", V = "svg", J = { image: "ball.svg", styles: "ball.css" }, Q = { width: 96, height: 96 }, Z = { x: 0.5, y: 0.2 }, tt = { group: "eyes", radius: 3 }, et = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, st = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, nt = {
  schema: B,
  id: $,
  name: G,
  version: H,
  author: K,
  license: X,
  renderer: V,
  files: J,
  size: Q,
  anchor: Z,
  look: tt,
  states: et,
  variables: st
}, at = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, it = {
  manifest: nt,
  svg: Y,
  css: j
};
function ot(a, t) {
  if (t.states[a] !== void 0) return a;
  for (const e of at[a] ?? ["idle"])
    if (t.states[e] !== void 0) return e;
  return null;
}
function rt(a, t) {
  return (t.dark ? a.variables?.dark : a.variables?.light) ?? {};
}
class lt {
  capabilities = { look: !0 };
  svg = null;
  pack = null;
  current = null;
  mount(t, e) {
    const n = new DOMParser().parseFromString(e.svg, "image/svg+xml"), s = n.documentElement;
    if (s.localName !== "svg" || n.querySelector("parsererror") !== null)
      throw new Error(`The pack "${e.manifest.id}" has no readable SVG`);
    const i = document.importNode(s, !0);
    i.setAttribute("aria-hidden", "true"), i.setAttribute("focusable", "false"), t.replaceChildren(i), this.svg = i, this.pack = e, this.current = null;
  }
  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(t) {
    if (this.svg === null || this.pack === null) return;
    const e = ot(t, this.pack.manifest);
    e === null || e === this.current || (this.current = e, this.svg.setAttribute("data-state", e));
  }
  setModifiers(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Object.keys(t).filter((n) => t[n]).sort();
    this.svg.setAttribute("data-modifiers", e.join(" "));
    for (const [n, s] of Object.entries(rt(this.pack.manifest, t)))
      this.svg.style.setProperty(n, s);
  }
  /** The direction of the gaze, -1..1 on both axes. */
  look(t, e) {
    this.svg === null || this.pack?.manifest.look === void 0 || (this.svg.style.setProperty("--look-x", t.toFixed(2)), this.svg.style.setProperty("--look-y", e.toFixed(2)));
  }
  destroy() {
    this.svg?.remove(), this.svg = null, this.pack = null, this.current = null;
  }
}
const T = "admin-mascot";
function ct(a, t) {
  if ("adoptedStyleSheets" in a && typeof CSSStyleSheet < "u" && "replaceSync" in CSSStyleSheet.prototype) {
    a.adoptedStyleSheets = t.map((e) => {
      const n = new CSSStyleSheet();
      return n.replaceSync(e), n;
    });
    return;
  }
  for (const e of t) {
    const n = document.createElement("style");
    n.textContent = e, a.append(n);
  }
}
class dt extends HTMLElement {
  /** Called when the person picks a menu item. */
  onAction = null;
  #s = new lt();
  #n = null;
  #o = null;
  #a = null;
  #e = null;
  #t = null;
  #r = null;
  #p = null;
  #i = null;
  #g = 0;
  #l = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(t) {
    const e = this.shadowRoot;
    e.replaceChildren(), ct(e, [U, t.pack.css]), this.setAttribute("data-testid", "mascot"), this.setAttribute("data-corner", t.corner), this.setAttribute("data-size", t.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("role", "status"), s.setAttribute("aria-live", "polite"), s.setAttribute("data-testid", "mascot-bubble");
    const i = document.createElement("button");
    i.type = "button", i.className = "trigger", i.setAttribute("data-testid", "mascot-menu-button"), i.setAttribute("aria-haspopup", "menu"), i.setAttribute("aria-expanded", "false"), i.setAttribute("aria-label", t.labels.open), i.addEventListener("click", () => this.#h());
    const o = document.createElement("div");
    o.className = "character", o.setAttribute("data-testid", "mascot-character"), i.append(o);
    const r = document.createElement("div");
    r.className = "menu", r.setAttribute("role", "menu"), r.setAttribute("data-testid", "mascot-menu"), r.hidden = !0, r.addEventListener("keydown", (h) => this.#u(h));
    const u = this.#d(t.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), m = this.#d(t.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), b = this.#d(t.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    r.append(u, m, b);
    const c = document.createElement("button");
    c.type = "button", c.className = "restore", c.hidden = !0, c.setAttribute("data-testid", "mascot-restore"), c.setAttribute("aria-label", t.labels.show), c.addEventListener("click", () => this.onAction?.("show")), n.append(s, i, r, c), e.append(n), this.#n = i, this.#o = o, this.#a = s, this.#e = r, this.#t = c, this.#r = u, this.#p = m, this.#s.mount(o, t.pack), this.setPrefs(t.prefs), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
  }
  render(t, e) {
    this.setAttribute("data-state", t);
    const n = Object.keys(e).filter((s) => e[s]).sort();
    this.setAttribute("data-modifiers", n.join(" ")), this.#s.play(t), this.#s.setModifiers(e);
  }
  /** Moves the character up by this many pixels, away from the toast stack. */
  setLift(t) {
    this.#g = t, this.style.setProperty("--mascot-lift", `${t}px`);
  }
  /** The place the character takes with no lift, or null while it is not drawn. */
  naturalBox() {
    if (!(this.getAttribute("data-corner") ?? "").startsWith("bottom")) return null;
    const t = this.getBoundingClientRect();
    return t.width === 0 && t.height === 0 ? null : { left: t.left, right: t.right, bottom: t.bottom + this.#g };
  }
  look(t, e) {
    this.#s.look(t, e);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const t = this.#o?.getBoundingClientRect();
    return t === void 0 || t.width === 0 && t.height === 0 ? null : { x: t.left + t.width / 2, y: t.top + t.height / 2 };
  }
  setPrefs(t) {
    this.#r?.setAttribute("aria-checked", String(t.paused)), this.#p?.setAttribute("aria-checked", String(t.quiet)), this.toggleAttribute("data-hidden", t.hidden), this.#n !== null && (this.#n.hidden = t.hidden), this.#t !== null && (this.#t.hidden = !t.hidden), t.hidden && (this.closeMenu(), this.#f());
  }
  /** One bubble at a time; the text is set as text, never as markup. */
  say(t, e = 4500) {
    this.#a === null || this.hasAttribute("data-hidden") || (this.#i !== null && clearTimeout(this.#i), this.#a.textContent = t, this.#a.setAttribute("data-visible", ""), this.#i = setTimeout(() => this.#f(), e));
  }
  closeMenu(t = !1) {
    this.#e === null || this.#e.hidden || (this.#e.hidden = !0, this.#n?.setAttribute("aria-expanded", "false"), this.#l !== null && document.removeEventListener("pointerdown", this.#l, !0), this.#l = null, t && this.#n?.focus());
  }
  destroy() {
    this.closeMenu(), this.#f(), this.#s.destroy(), this.remove();
  }
  #d(t, e, n, s) {
    const i = document.createElement("button");
    return i.type = "button", i.className = "item", i.setAttribute("role", n), i.setAttribute("data-testid", e), i.textContent = t, i.addEventListener("click", () => {
      this.onAction?.(s), s === "hide" && this.closeMenu();
    }), i;
  }
  #m() {
    return Array.from(this.#e?.querySelectorAll(".item") ?? []);
  }
  #h() {
    if (this.#e !== null) {
      if (!this.#e.hidden) {
        this.closeMenu();
        return;
      }
      this.#f(), this.#e.hidden = !1, this.#n?.setAttribute("aria-expanded", "true"), this.#m()[0]?.focus(), this.#l = (t) => {
        t.composedPath().includes(this) || this.closeMenu();
      }, document.addEventListener("pointerdown", this.#l, !0);
    }
  }
  #u(t) {
    const e = this.#m(), n = e.indexOf(this.shadowRoot?.activeElement);
    t.key === "Escape" ? (t.preventDefault(), this.closeMenu(!0)) : t.key === "ArrowDown" ? (t.preventDefault(), e[(n + 1) % e.length]?.focus()) : t.key === "ArrowUp" ? (t.preventDefault(), e[(n - 1 + e.length) % e.length]?.focus()) : t.key === "Tab" && this.closeMenu();
  }
  #f() {
    this.#i !== null && clearTimeout(this.#i), this.#i = null, this.#a?.removeAttribute("data-visible");
  }
}
function ut() {
  customElements.get(T) === void 0 && customElements.define(T, dt);
}
const ht = {
  welcome: "Hello, :name",
  "long-wait": "Still working on it",
  error: "Something went wrong",
  danger: "Check once more before you confirm",
  "menu.open": "Mascot menu",
  "menu.pause": "Pause animation",
  "menu.quiet": "Quiet mode",
  "menu.hide": "Hide",
  "menu.show": "Show the mascot"
};
class mt {
  constructor(t, e) {
    this.books = t, this.locale = e;
  }
  books;
  locale;
  get(t, e = {}) {
    const n = this.locale(), s = n.split(/[-_]/)[0] ?? n;
    return (this.books[n]?.[t] ?? this.books[s]?.[t] ?? this.books.en?.[t] ?? ht[t]).replace(/:([a-z]+)/g, (o, r) => e[r] ?? o);
  }
}
const L = "admin-mascot:prefs:v1", P = "admin-mascot:welcome-at:v1", O = { quiet: !1, paused: !1, hidden: !1 };
function w() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function ft() {
  try {
    const a = JSON.parse(w()?.getItem(L) ?? "null");
    if (typeof a != "object" || a === null) return { ...O };
    const t = a;
    return {
      quiet: t.quiet === !0,
      paused: t.paused === !0,
      hidden: t.hidden === !0
    };
  } catch {
    return { ...O };
  }
}
function pt(a) {
  try {
    w()?.setItem(L, JSON.stringify(a));
  } catch {
  }
}
function gt() {
  try {
    const a = Number(w()?.getItem(P));
    return Number.isFinite(a) && a > 0 ? a : null;
  } catch {
    return null;
  }
}
function bt(a) {
  try {
    w()?.setItem(P, String(a));
  } catch {
  }
}
function vt(a, t, e) {
  return a.height <= 0 || a.right <= t.left || a.left >= t.right ? 0 : Math.max(0, Math.ceil(t.bottom - (a.top - e)));
}
const yt = "(min-width: 768px)", z = "(prefers-reduced-motion: reduce)", kt = 1e3, wt = ".uid-toast-list", xt = 8, At = /* @__PURE__ */ new Set([
  "page:enter",
  "request:start",
  "request:end",
  "toast",
  "confirm:open",
  "confirm:close",
  "reveal:open",
  "reveal:close",
  "search:open",
  "search:close",
  "search:results",
  "field:focus",
  "field:blur",
  "auth:change",
  "theme:change"
]);
class Mt {
  #s;
  #n;
  #o;
  #a = ft();
  #e;
  #t = null;
  #r = null;
  #p = 0;
  #i = 0;
  #g = null;
  #l = null;
  #d = [];
  #m = null;
  #h = null;
  constructor(t, e) {
    this.#s = t, this.#n = e, this.#o = new mt(e.phrases, () => t.locale), this.#e = W({
      now: Date.now(),
      authenticated: t.session.authenticated,
      lastWelcomeAt: gt(),
      quiet: e.quiet || this.#a.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      modifiers: {
        dark: t.theme === "dark",
        disguise: t.session.impersonating || t.session.rolePreview,
        reduced: window.matchMedia(z).matches,
        paused: this.#a.paused || document.hidden
      }
    });
  }
  start() {
    const t = window.matchMedia(yt), e = () => t.matches ? this.#f() : this.#v();
    t.addEventListener("change", e), this.#d.push(() => t.removeEventListener("change", e)), e(), this.#l = this.#s.events.onAny((o, r) => {
      At.has(o) && this.#c({ type: "event", name: o, payload: r });
    }), this.#s.page !== null && this.#c({ type: "event", name: "page:enter", payload: { kind: this.#s.page } }), this.#u(window, "online", () => this.#c({ type: "online", online: !0 })), this.#u(window, "offline", () => this.#c({ type: "online", online: !1 })), this.#u(document, "visibilitychange", () => this.#w());
    const n = window.matchMedia(z), s = () => this.#c({ type: "modifier", name: "reduced", on: n.matches });
    n.addEventListener("change", s), this.#d.push(() => n.removeEventListener("change", s));
    const i = { passive: !0, capture: !0 };
    return this.#u(window, "pointermove", (o) => {
      this.#b(), this.#q(o);
    }, i), this.#u(window, "pointerdown", () => this.#b(), i), this.#u(window, "keydown", () => this.#b(), i), () => this.stop();
  }
  stop() {
    this.#l?.(), this.#l = null, this.#h?.disconnect(), this.#h = null, this.#m = null, this.#r !== null && clearTimeout(this.#r), cancelAnimationFrame(this.#i);
    for (const t of this.#d.splice(0)) t();
    this.#v();
  }
  #u(t, e, n, s) {
    t.addEventListener(e, n, s), this.#d.push(() => t.removeEventListener(e, n, s));
  }
  #f() {
    if (this.#t !== null) return;
    ut();
    const t = document.createElement("admin-mascot");
    t.onAction = (e) => this.#M(e), t.hidden = !this.#y(), document.body.append(t), t.mount({
      pack: it,
      corner: this.#n.corner,
      size: this.#n.size,
      prefs: this.#a,
      labels: {
        open: this.#o.get("menu.open"),
        pause: this.#o.get("menu.pause"),
        quiet: this.#o.get("menu.quiet"),
        hide: this.#o.get("menu.hide"),
        show: this.#o.get("menu.show")
      }
    }), this.#t = t, t.render(this.#e.state, this.#e.modifiers);
  }
  #v() {
    this.#t?.destroy(), this.#t = null;
  }
  #y() {
    return this.#n.showOnLogin || this.#s.page !== null && this.#s.page !== "login";
  }
  #c(t) {
    const e = this.#e, n = _(e, t, Date.now(), this.#n.director);
    this.#e = n.state, this.#t !== null && (t.type === "event" && t.name === "page:enter" && (this.#t.hidden = !this.#y()), (n.state.state !== e.state || !qt(n.state, e)) && this.#t.render(n.state.state, n.state.modifiers)), t.type === "event" && t.name === "toast" && this.#x();
    for (const s of n.effects) this.#A(s);
    this.#r !== null && clearTimeout(this.#r), this.#r = null, n.wakeAt !== null && (this.#r = setTimeout(() => this.#c({ type: "tick" }), Math.max(0, n.wakeAt - Date.now()) + 5));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #x() {
    if (typeof ResizeObserver > "u") return;
    const t = document.querySelector(wt);
    t === null || t === this.#m || (this.#h?.disconnect(), this.#m = t, this.#h = new ResizeObserver(() => this.#k(t)), this.#h.observe(t), this.#k(t));
  }
  #k(t) {
    const e = this.#t, n = e?.naturalBox() ?? null;
    if (e === null) return;
    const s = t.getBoundingClientRect(), i = { left: s.left, right: s.right, top: s.top, height: s.height };
    e.setLift(n === null ? 0 : vt(i, n, xt));
  }
  #A(t) {
    if (t.type === "persist") {
      bt(t.lastWelcomeAt);
      return;
    }
    const e = t.phrase, n = (this.#s.user?.name ?? "").trim().split(/\s+/)[0] ?? "";
    this.#t?.say(this.#o.get(e, { name: n }));
  }
  #M(t) {
    const e = { ...this.#a };
    t === "pause" && (e.paused = !e.paused), t === "quiet" && (e.quiet = !e.quiet), t === "hide" && (e.hidden = !0), t === "show" && (e.hidden = !1), this.#a = e, pt(e), this.#t?.setPrefs(e), this.#c({ type: "quiet", on: this.#n.quiet || e.quiet }), this.#w();
  }
  #w() {
    this.#c({ type: "modifier", name: "paused", on: this.#a.paused || document.hidden });
  }
  #b() {
    const t = Date.now();
    t - this.#p < kt || (this.#p = t, this.#c({ type: "activity" }));
  }
  #q(t) {
    this.#g = { x: t.clientX, y: t.clientY }, !(this.#i !== 0 || this.#e.modifiers.reduced) && (this.#i = requestAnimationFrame(() => {
      this.#i = 0;
      const e = this.#g, n = this.#t?.center() ?? null;
      if (e === null || n === null) return;
      const s = e.x - n.x, i = e.y - n.y, o = Math.hypot(s, i);
      if (o < 1) return this.#t?.look(0, 0);
      const r = Math.min(1, o / 160);
      this.#t?.look(s / o * r, i / o * r);
    }));
  }
}
function qt(a, t) {
  return Object.keys(a.modifiers).every((n) => a.modifiers[n] === t.modifiers[n]);
}
const St = {
  name: "mascot",
  api: R,
  install(a) {
    return new Mt(a, F(a.config)).start();
  }
};
(window.__ADMIN_PLUGINS__ ??= []).push(St);
