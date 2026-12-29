const b = {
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
}, v = {
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3
};
function N(n) {
  return {
    state: "idle",
    modifiers: { disguise: !1, dark: !1, reduced: !1, paused: !1, ...n.modifiers },
    quiet: n.quiet ?? !1,
    authenticated: n.authenticated,
    greeted: !1,
    lastWelcomeAt: n.lastWelcomeAt,
    lastActivityAt: n.now,
    field: !1,
    reveal: !1,
    danger: !1,
    search: !1,
    browserOffline: n.browserOffline ?? !1,
    networkDown: !1,
    requests: {},
    longWaitSpoken: !1,
    moment: null,
    cooldownUntil: { success: 0, error: 0, speak: 0 }
  };
}
function f(n, t) {
  return n.name === t ? n.payload : null;
}
function W(n, t, e, a = v) {
  const s = {
    ...n,
    modifiers: { ...n.modifiers },
    requests: { ...n.requests },
    cooldownUntil: { ...n.cooldownUntil }
  }, i = [];
  s.moment !== null && e >= s.moment.until && (s.moment = null);
  const o = (u) => {
    s.quiet || e < s.cooldownUntil.speak || (s.cooldownUntil.speak = e + a.cooldownMs.speak, i.push({ type: "speak", phrase: u }));
  }, r = (u) => s.moment !== null && b[s.moment.kind] < b[u] ? !1 : (s.moment = { kind: u, until: e + a.momentMs[u] }, !0);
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
      const u = f(t, "page:enter");
      u !== null && (u.kind === "forbidden" && r("blocked"), u.kind === "notFound" && r("lost"), s.authenticated && !s.greeted && u.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || e - s.lastWelcomeAt >= a.welcomeEveryMs) && r("welcome") && (s.lastWelcomeAt = e, i.push({ type: "persist", lastWelcomeAt: e }), o("welcome"))));
      const x = f(t, "request:start");
      x !== null && (s.requests[x.id] = { at: e, background: x.background });
      const g = f(t, "request:end");
      if (g !== null) {
        const T = s.requests[g.id];
        delete s.requests[g.id], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1), g.ok ? s.networkDown = !1 : g.error === "network" ? s.networkDown = !0 : g.error === "server" && T?.background !== !0 && c();
      }
      const E = f(t, "toast");
      E?.level === "success" && e >= s.cooldownUntil.success && (s.cooldownUntil.success = e + a.cooldownMs.success, r("success")), E?.level === "error" && c(), f(t, "confirm:open")?.destructive === !0 && !s.danger && (s.danger = !0, o("danger")), t.name === "confirm:close" && (s.danger = !1), t.name === "reveal:open" && (s.reveal = !0), t.name === "reveal:close" && (s.reveal = !1);
      const S = f(t, "field:focus");
      S !== null && (s.field = S.sensitive), t.name === "field:blur" && (s.field = !1), t.name === "search:open" && (s.search = !0), t.name === "search:close" && (s.search = !1), f(t, "search:results")?.empty === !0 && s.search && r("shrug");
      const y = f(t, "auth:change");
      y !== null && (s.authenticated = y.authenticated, y.authenticated || (s.greeted = !1), s.modifiers.disguise = y.impersonating || y.rolePreview);
      const q = f(t, "theme:change");
      q !== null && (s.modifiers.dark = q.theme === "dark");
      break;
    }
  }
  function c() {
    e < s.cooldownUntil.error || (s.cooldownUntil.error = e + a.cooldownMs.error, r("error") && o("error"));
  }
  const d = e - s.lastActivityAt >= a.sleepMs, h = P(s), l = h === null ? 0 : e - h;
  let m = d ? "sleep" : "idle";
  const p = (u) => {
    b[u] < b[m] && (m = u);
  };
  return (s.field || s.reveal) && p("privacy"), s.danger && p("danger"), (s.browserOffline || s.networkDown) && p("offline"), l >= a.longWaitMs ? p("long-wait") : l >= a.thinkingMs && p("thinking"), s.search && p("search"), s.moment !== null && b[s.moment.kind] <= b[m] && (m = s.moment.kind), s.state = m, l >= a.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, o("long-wait")), { state: s, effects: i, wakeAt: C(s, e, a, h) };
}
function P(n) {
  let t = null;
  for (const e of Object.values(n.requests))
    e.background || (t === null || e.at < t) && (t = e.at);
  return t;
}
function C(n, t, e, a) {
  const s = [];
  n.moment !== null && s.push(n.moment.until), a !== null && s.push(a + e.thinkingMs, a + e.longWaitMs), s.push(n.lastActivityAt + e.sleepMs);
  const i = s.filter((o) => o > t);
  return i.length === 0 ? null : Math.min(...i);
}
const j = "admin-mascot:select", F = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function A(n) {
  return typeof n == "object" && n !== null && !Array.isArray(n) ? n : {};
}
function R(n, t) {
  if (n === "" || /\s/.test(n) || n.startsWith("//")) return null;
  try {
    const e = new URL(n, t);
    if (e.protocol !== "http:" && e.protocol !== "https:") return null;
  } catch {
    return null;
  }
  return n.startsWith("/") || /^https?:\/\//i.test(n) ? n : null;
}
function U(n, t) {
  const e = A(n), a = Array.isArray(e.items) ? e.items : [], s = [], i = /* @__PURE__ */ new Set();
  for (const r of a) {
    const c = A(r), d = c.id;
    if (typeof d != "string" || !F.test(d) || i.has(d)) continue;
    const h = {};
    for (const [l, m] of Object.entries(A(c.label)))
      typeof m == "string" && m.trim() !== "" && (h[l] = m);
    if (Object.keys(h).length !== 0) {
      if (c.kind === "link") {
        const l = typeof c.url == "string" ? R(c.url, t) : null;
        if (l === null) continue;
        s.push({ id: d, labels: h, kind: "link", url: l, newTab: c.new_tab === !0 });
      } else if (c.kind === "event")
        s.push({ id: d, labels: h, kind: "event", url: null, newTab: !1 });
      else
        continue;
      i.add(d);
    }
  }
  const o = e.dropped;
  return { items: s, dropped: typeof o == "number" && Number.isInteger(o) && o > 0 ? o : 0 };
}
function Y(n, t, e) {
  const a = t.split(/[-_]/)[0] ?? t;
  return n[t] ?? n[a] ?? n.en ?? Object.values(n)[0] ?? e;
}
function B(n, t) {
  return n.map((e) => ({
    id: e.id,
    label: Y(e.labels, t, e.id),
    kind: e.kind,
    href: e.url,
    newTab: e.newTab
  }));
}
const $ = ["bottom-right", "bottom-left", "top-right", "top-left"], H = ["s", "m", "l"];
function k(n) {
  return typeof n == "object" && n !== null && !Array.isArray(n) ? n : {};
}
function M(n, t) {
  return typeof n == "number" && Number.isFinite(n) && n > 0 ? n : t;
}
function _(n, t = location.href) {
  const e = k(n), a = k(e.thresholds), s = {};
  for (const [r, c] of Object.entries(k(e.phrases))) {
    const d = Object.entries(k(c)).filter((h) => typeof h[1] == "string");
    s[r] = Object.fromEntries(d);
  }
  const i = $.find((r) => r === e.corner) ?? "bottom-right", o = H.find((r) => r === e.size) ?? "m";
  return {
    corner: i,
    size: o,
    showOnLogin: e.show_on_login === !0,
    quiet: e.quiet === !0,
    phrases: s,
    menu: U(e.menu, t),
    director: {
      ...v,
      thinkingMs: M(a.thinking_ms, v.thinkingMs),
      longWaitMs: M(a.long_wait_ms, v.longWaitMs),
      sleepMs: M(a.sleep_ms, v.sleepMs)
    }
  };
}
const G = 1, K = `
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
`, V = `/*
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
`, X = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
`, J = 1, Q = "ball", Z = { en: "Ball", ru: "Шарик" }, tt = "0.1.0", et = "Denis Skripchenko", st = "MIT", nt = "svg", at = { image: "ball.svg", styles: "ball.css" }, it = { width: 96, height: 96 }, ot = { x: 0.5, y: 0.2 }, rt = { group: "eyes", radius: 3 }, lt = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, ct = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, dt = {
  schema: J,
  id: Q,
  name: Z,
  version: tt,
  author: et,
  license: st,
  renderer: nt,
  files: at,
  size: it,
  anchor: ot,
  look: rt,
  states: lt,
  variables: ct
}, ut = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, ht = {
  manifest: dt,
  svg: X,
  css: V
};
function mt(n, t) {
  if (t.states[n] !== void 0) return n;
  for (const e of ut[n] ?? ["idle"])
    if (t.states[e] !== void 0) return e;
  return null;
}
function ft(n, t) {
  return (t.dark ? n.variables?.dark : n.variables?.light) ?? {};
}
class pt {
  capabilities = { look: !0 };
  svg = null;
  pack = null;
  current = null;
  mount(t, e) {
    const a = new DOMParser().parseFromString(e.svg, "image/svg+xml"), s = a.documentElement;
    if (s.localName !== "svg" || a.querySelector("parsererror") !== null)
      throw new Error(`The pack "${e.manifest.id}" has no readable SVG`);
    const i = document.importNode(s, !0);
    i.setAttribute("aria-hidden", "true"), i.setAttribute("focusable", "false"), t.replaceChildren(i), this.svg = i, this.pack = e, this.current = null;
  }
  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(t) {
    if (this.svg === null || this.pack === null) return;
    const e = mt(t, this.pack.manifest);
    e === null || e === this.current || (this.current = e, this.svg.setAttribute("data-state", e));
  }
  setModifiers(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Object.keys(t).filter((a) => t[a]).sort();
    this.svg.setAttribute("data-modifiers", e.join(" "));
    for (const [a, s] of Object.entries(ft(this.pack.manifest, t)))
      this.svg.style.setProperty(a, s);
  }
  /** The direction of the gaze, -1..1 on both axes. */
  look(t, e) {
    this.svg === null || this.pack?.manifest.look === void 0 || (this.svg.style.setProperty("--look-x", t.toFixed(2)), this.svg.style.setProperty("--look-y", e.toFixed(2)));
  }
  destroy() {
    this.svg?.remove(), this.svg = null, this.pack = null, this.current = null;
  }
}
const O = "admin-mascot";
function gt(n, t) {
  if ("adoptedStyleSheets" in n && typeof CSSStyleSheet < "u" && "replaceSync" in CSSStyleSheet.prototype) {
    n.adoptedStyleSheets = t.map((e) => {
      const a = new CSSStyleSheet();
      return a.replaceSync(e), a;
    });
    return;
  }
  for (const e of t) {
    const a = document.createElement("style");
    a.textContent = e, n.append(a);
  }
}
class bt extends HTMLElement {
  /** Called when the person picks a menu item. */
  onAction = null;
  /** Called with the id of a project item of the "event" kind. */
  onSelect = null;
  #s = new pt();
  #t = null;
  #o = null;
  #a = null;
  #n = null;
  #e = null;
  #r = null;
  #f = null;
  #i = null;
  #p = 0;
  #l = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(t) {
    const e = this.shadowRoot;
    e.replaceChildren(), gt(e, [K, t.pack.css]), this.setAttribute("data-testid", "mascot"), this.setAttribute("data-corner", t.corner), this.setAttribute("data-size", t.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const a = document.createElement("div");
    a.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("role", "status"), s.setAttribute("aria-live", "polite"), s.setAttribute("data-testid", "mascot-bubble");
    const i = document.createElement("button");
    i.type = "button", i.className = "trigger", i.setAttribute("data-testid", "mascot-menu-button"), i.setAttribute("aria-haspopup", "menu"), i.setAttribute("aria-expanded", "false"), i.setAttribute("aria-label", t.labels.open), i.addEventListener("click", () => this.#h());
    const o = document.createElement("div");
    o.className = "character", o.setAttribute("data-testid", "mascot-character"), i.append(o);
    const r = document.createElement("div");
    r.className = "menu", r.setAttribute("role", "menu"), r.setAttribute("data-testid", "mascot-menu"), r.hidden = !0, r.addEventListener("keydown", (m) => this.#b(m));
    const c = this.#c(t.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), d = this.#c(t.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), h = this.#c(t.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    r.append(c, d, h);
    const l = document.createElement("button");
    l.type = "button", l.className = "restore", l.hidden = !0, l.setAttribute("data-testid", "mascot-restore"), l.setAttribute("aria-label", t.labels.show), l.addEventListener("click", () => this.onAction?.("show")), a.append(s, i, r, l), e.append(a), this.#t = i, this.#o = o, this.#a = s, this.#n = r, this.#e = l, this.#r = c, this.#f = d, this.#s.mount(o, t.pack), this.setPrefs(t.prefs), this.setItems(t.items ?? []), requestAnimationFrame(() => a.setAttribute("data-ready", ""));
  }
  render(t, e) {
    this.setAttribute("data-state", t);
    const a = Object.keys(e).filter((s) => e[s]).sort();
    this.setAttribute("data-modifiers", a.join(" ")), this.#s.play(t), this.#s.setModifiers(e);
  }
  /** Moves the character up by this many pixels, away from the toast stack. */
  setLift(t) {
    this.#p = t, this.style.setProperty("--mascot-lift", `${t}px`);
  }
  /** The place the character takes with no lift, or null while it is not drawn. */
  naturalBox() {
    if (!(this.getAttribute("data-corner") ?? "").startsWith("bottom")) return null;
    const t = this.getBoundingClientRect();
    return t.width === 0 && t.height === 0 ? null : { left: t.left, right: t.right, bottom: t.bottom + this.#p };
  }
  look(t, e) {
    this.#s.look(t, e);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const t = this.#o?.getBoundingClientRect();
    return t === void 0 || t.width === 0 && t.height === 0 ? null : { x: t.left + t.width / 2, y: t.top + t.height / 2 };
  }
  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(t) {
    const e = this.#n;
    if (e === null) return;
    for (const s of Array.from(e.querySelectorAll("[data-custom]"))) s.remove();
    if (t.length === 0) return;
    const a = document.createElement("div");
    a.className = "separator", a.setAttribute("role", "separator"), a.setAttribute("data-custom", ""), a.setAttribute("data-testid", "mascot-menu-separator"), e.prepend(...t.map((s) => this.#g(s)), a);
  }
  setPrefs(t) {
    this.#r?.setAttribute("aria-checked", String(t.paused)), this.#f?.setAttribute("aria-checked", String(t.quiet)), this.toggleAttribute("data-hidden", t.hidden), this.#t !== null && (this.#t.hidden = t.hidden), this.#e !== null && (this.#e.hidden = !t.hidden), t.hidden && (this.closeMenu(), this.#m());
  }
  /** One bubble at a time; the text is set as text, never as markup. */
  say(t, e = 4500) {
    this.#a === null || this.hasAttribute("data-hidden") || (this.#i !== null && clearTimeout(this.#i), this.#a.textContent = t, this.#a.setAttribute("data-visible", ""), this.#i = setTimeout(() => this.#m(), e));
  }
  closeMenu(t = !1) {
    this.#n === null || this.#n.hidden || (this.#n.hidden = !0, this.#t?.setAttribute("aria-expanded", "false"), this.#l !== null && document.removeEventListener("pointerdown", this.#l, !0), this.#l = null, t && this.#t?.focus());
  }
  destroy() {
    this.closeMenu(), this.#m(), this.#s.destroy(), this.remove();
  }
  #c(t, e, a, s) {
    const i = document.createElement("button");
    return i.type = "button", i.className = "item", i.setAttribute("role", a), i.setAttribute("data-testid", e), i.textContent = t, i.addEventListener("click", () => {
      this.onAction?.(s), s === "hide" && this.closeMenu();
    }), i;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #g(t) {
    const e = document.createElement(t.href !== null ? "a" : "button");
    return e.className = "item", e.setAttribute("role", "menuitem"), e.setAttribute("data-custom", ""), e.setAttribute("data-testid", `mascot-menu-item-${t.id}`), e.textContent = t.label, e instanceof HTMLAnchorElement && t.href !== null ? (e.href = t.href, t.newTab && (e.target = "_blank", e.rel = "noopener noreferrer"), e.addEventListener("click", () => this.closeMenu(t.newTab))) : e instanceof HTMLButtonElement && (e.type = "button", e.addEventListener("click", () => {
      this.closeMenu(!0), this.onSelect?.(t.id);
    })), e;
  }
  #u() {
    return Array.from(this.#n?.querySelectorAll(".item") ?? []);
  }
  #h() {
    if (this.#n !== null) {
      if (!this.#n.hidden) {
        this.closeMenu();
        return;
      }
      this.#m(), this.#n.hidden = !1, this.#t?.setAttribute("aria-expanded", "true"), this.#u()[0]?.focus(), this.#l = (t) => {
        t.composedPath().includes(this) || this.closeMenu();
      }, document.addEventListener("pointerdown", this.#l, !0);
    }
  }
  #b(t) {
    const e = this.#u(), a = this.shadowRoot?.activeElement, s = e.indexOf(a);
    t.key === "Escape" ? (t.preventDefault(), this.closeMenu(!0)) : t.key === "ArrowDown" ? (t.preventDefault(), e[(s + 1) % e.length]?.focus()) : t.key === "ArrowUp" ? (t.preventDefault(), e[(s - 1 + e.length) % e.length]?.focus()) : t.key === "Home" ? (t.preventDefault(), e[0]?.focus()) : t.key === "End" ? (t.preventDefault(), e[e.length - 1]?.focus()) : t.key === " " && a instanceof HTMLAnchorElement ? (t.preventDefault(), a.click()) : t.key === "Tab" && this.closeMenu();
  }
  #m() {
    this.#i !== null && clearTimeout(this.#i), this.#i = null, this.#a?.removeAttribute("data-visible");
  }
}
function yt() {
  customElements.get(O) === void 0 && customElements.define(O, bt);
}
const vt = {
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
class kt {
  constructor(t, e) {
    this.books = t, this.locale = e;
  }
  books;
  locale;
  get(t, e = {}) {
    const a = this.locale(), s = a.split(/[-_]/)[0] ?? a;
    return (this.books[a]?.[t] ?? this.books[s]?.[t] ?? this.books.en?.[t] ?? vt[t]).replace(/:([a-z]+)/g, (o, r) => e[r] ?? o);
  }
}
const I = "admin-mascot:prefs:v1", D = "admin-mascot:welcome-at:v1", L = { quiet: !1, paused: !1, hidden: !1 };
function w() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function wt() {
  try {
    const n = JSON.parse(w()?.getItem(I) ?? "null");
    if (typeof n != "object" || n === null) return { ...L };
    const t = n;
    return {
      quiet: t.quiet === !0,
      paused: t.paused === !0,
      hidden: t.hidden === !0
    };
  } catch {
    return { ...L };
  }
}
function xt(n) {
  try {
    w()?.setItem(I, JSON.stringify(n));
  } catch {
  }
}
function At() {
  try {
    const n = Number(w()?.getItem(D));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}
function Mt(n) {
  try {
    w()?.setItem(D, String(n));
  } catch {
  }
}
function Et(n, t, e) {
  return n.height <= 0 || n.right <= t.left || n.left >= t.right ? 0 : Math.max(0, Math.ceil(t.bottom - (n.top - e)));
}
const St = "(min-width: 768px)", z = "(prefers-reduced-motion: reduce)", qt = 1e3, Tt = ".uid-toast-list", Ot = 8, Lt = /* @__PURE__ */ new Set([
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
class zt {
  #s;
  #t;
  #o;
  #a = wt();
  #n;
  #e = null;
  #r = null;
  #f = 0;
  #i = 0;
  #p = null;
  #l = null;
  #c = [];
  #g = null;
  #u = null;
  constructor(t, e) {
    this.#s = t, this.#t = e, this.#o = new kt(e.phrases, () => t.locale), this.#n = N({
      now: Date.now(),
      authenticated: t.session.authenticated,
      lastWelcomeAt: At(),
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
    this.#x();
    const t = window.matchMedia(St), e = () => t.matches ? this.#b() : this.#m();
    t.addEventListener("change", e), this.#c.push(() => t.removeEventListener("change", e)), e(), this.#l = this.#s.events.onAny((o, r) => {
      Lt.has(o) && this.#d({ type: "event", name: o, payload: r });
    }), this.#c.push(this.#s.events.on("config:change", () => this.#S())), this.#s.page !== null && this.#d({ type: "event", name: "page:enter", payload: { kind: this.#s.page } }), this.#h(window, "online", () => this.#d({ type: "online", online: !0 })), this.#h(window, "offline", () => this.#d({ type: "online", online: !1 })), this.#h(document, "visibilitychange", () => this.#A());
    const a = window.matchMedia(z), s = () => this.#d({ type: "modifier", name: "reduced", on: a.matches });
    a.addEventListener("change", s), this.#c.push(() => a.removeEventListener("change", s));
    const i = { passive: !0, capture: !0 };
    return this.#h(window, "pointermove", (o) => {
      this.#v(), this.#O(o);
    }, i), this.#h(window, "pointerdown", () => this.#v(), i), this.#h(window, "keydown", () => this.#v(), i), () => this.stop();
  }
  stop() {
    this.#l?.(), this.#l = null, this.#u?.disconnect(), this.#u = null, this.#g = null, this.#r !== null && clearTimeout(this.#r), cancelAnimationFrame(this.#i);
    for (const t of this.#c.splice(0)) t();
    this.#m();
  }
  #h(t, e, a, s) {
    t.addEventListener(e, a, s), this.#c.push(() => t.removeEventListener(e, a, s));
  }
  #b() {
    if (this.#e !== null) return;
    yt();
    const t = document.createElement("admin-mascot");
    t.onAction = (e) => this.#T(e), t.onSelect = (e) => this.#q(e), t.hidden = !this.#k(), document.body.append(t), t.mount({
      pack: ht,
      corner: this.#t.corner,
      size: this.#t.size,
      prefs: this.#a,
      items: this.#y(),
      labels: {
        open: this.#o.get("menu.open"),
        pause: this.#o.get("menu.pause"),
        quiet: this.#o.get("menu.quiet"),
        hide: this.#o.get("menu.hide"),
        show: this.#o.get("menu.show")
      }
    }), this.#e = t, t.render(this.#n.state, this.#n.modifiers);
  }
  #m() {
    this.#e?.destroy(), this.#e = null;
  }
  #k() {
    return this.#t.showOnLogin || this.#s.page !== null && this.#s.page !== "login";
  }
  #d(t) {
    const e = this.#n, a = W(e, t, Date.now(), this.#t.director);
    this.#n = a.state, t.type === "event" && t.name === "auth:change" && !a.state.authenticated && (this.#t = { ...this.#t, menu: { items: [], dropped: 0 } }), this.#e !== null && (t.type === "event" && t.name === "page:enter" && (this.#e.hidden = !this.#k()), t.type === "event" && t.name === "auth:change" && this.#e.setItems(this.#y()), (a.state.state !== e.state || !_t(a.state, e)) && this.#e.render(a.state.state, a.state.modifiers)), t.type === "event" && t.name === "toast" && this.#M();
    for (const s of a.effects) this.#E(s);
    this.#r !== null && clearTimeout(this.#r), this.#r = null, a.wakeAt !== null && (this.#r = setTimeout(() => this.#d({ type: "tick" }), Math.max(0, a.wakeAt - Date.now()) + 5));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #M() {
    if (typeof ResizeObserver > "u") return;
    const t = document.querySelector(Tt);
    t === null || t === this.#g || (this.#u?.disconnect(), this.#g = t, this.#u = new ResizeObserver(() => this.#w(t)), this.#u.observe(t), this.#w(t));
  }
  #w(t) {
    const e = this.#e, a = e?.naturalBox() ?? null;
    if (e === null) return;
    const s = t.getBoundingClientRect(), i = { left: s.left, right: s.right, top: s.top, height: s.height };
    e.setLift(a === null ? 0 : Et(i, a, Ot));
  }
  #E(t) {
    if (t.type === "persist") {
      Mt(t.lastWelcomeAt);
      return;
    }
    const e = t.phrase, a = (this.#s.user?.name ?? "").trim().split(/\s+/)[0] ?? "";
    this.#e?.say(this.#o.get(e, { name: a }));
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #y() {
    return this.#n.authenticated ? B(this.#t.menu.items, this.#s.locale) : [];
  }
  #S() {
    const t = _(this.#s.config).menu;
    this.#t = { ...this.#t, menu: t }, this.#x(), this.#e?.setItems(this.#y());
  }
  #x() {
    this.#t.menu.dropped > 0 && this.#s.warn(`${this.#t.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #q(t) {
    window.dispatchEvent(new CustomEvent(j, { detail: { id: t } }));
  }
  #T(t) {
    const e = { ...this.#a };
    t === "pause" && (e.paused = !e.paused), t === "quiet" && (e.quiet = !e.quiet), t === "hide" && (e.hidden = !0), t === "show" && (e.hidden = !1), this.#a = e, xt(e), this.#e?.setPrefs(e), this.#d({ type: "quiet", on: this.#t.quiet || e.quiet }), this.#A();
  }
  #A() {
    this.#d({ type: "modifier", name: "paused", on: this.#a.paused || document.hidden });
  }
  #v() {
    const t = Date.now();
    t - this.#f < qt || (this.#f = t, this.#d({ type: "activity" }));
  }
  #O(t) {
    this.#p = { x: t.clientX, y: t.clientY }, !(this.#i !== 0 || this.#n.modifiers.reduced) && (this.#i = requestAnimationFrame(() => {
      this.#i = 0;
      const e = this.#p, a = this.#e?.center() ?? null;
      if (e === null || a === null) return;
      const s = e.x - a.x, i = e.y - a.y, o = Math.hypot(s, i);
      if (o < 1) return this.#e?.look(0, 0);
      const r = Math.min(1, o / 160);
      this.#e?.look(s / o * r, i / o * r);
    }));
  }
}
function _t(n, t) {
  return Object.keys(n.modifiers).every((a) => n.modifiers[a] === t.modifiers[a]);
}
const It = {
  name: "mascot",
  api: G,
  install(n) {
    return new zt(n, _(n.config)).start();
  }
};
(window.__ADMIN_PLUGINS__ ??= []).push(It);
