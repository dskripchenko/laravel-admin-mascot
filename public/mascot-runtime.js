const y = {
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
}, k = {
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3,
  hintDelayMs: 6e3,
  disabled: []
};
function j(n) {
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
    hintSeen: n.hintSeen ?? !1,
    hintAt: null,
    hintPlanned: !1,
    moment: null,
    cooldownUntil: { success: 0, error: 0, speak: 0 }
  };
}
function g(n, t) {
  return n.name === t ? n.payload : null;
}
function H(n, t, e, i = k) {
  const s = {
    ...n,
    modifiers: { ...n.modifiers },
    requests: { ...n.requests },
    cooldownUntil: { ...n.cooldownUntil }
  }, a = [];
  s.moment !== null && e >= s.moment.until && (s.moment = null);
  const r = (c) => i.disabled.includes(c), l = (c) => {
    s.quiet || e < s.cooldownUntil.speak || (s.cooldownUntil.speak = e + i.cooldownMs.speak, a.push({ type: "speak", phrase: c }));
  }, o = (c) => s.moment !== null && y[s.moment.kind] < y[c] ? !1 : (s.moment = { kind: c, until: e + i.momentMs[c] }, !0);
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
      const c = g(t, "page:enter");
      c !== null && (c.kind === "forbidden" && !r("blocked") && o("blocked"), c.kind === "notFound" && !r("lost") && o("lost"), s.authenticated && c.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = e + i.hintDelayMs), s.authenticated && !s.greeted && c.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || e - s.lastWelcomeAt >= i.welcomeEveryMs) && !r("welcome") && o("welcome") && (s.lastWelcomeAt = e, a.push({ type: "persist", lastWelcomeAt: e }), l("welcome"))));
      const A = g(t, "request:start");
      A !== null && (s.requests[A.id] = { at: e, background: A.background });
      const b = g(t, "request:end");
      if (b !== null) {
        const z = s.requests[b.id];
        delete s.requests[b.id], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1), b.ok ? s.networkDown = !1 : b.error === "network" ? s.networkDown = !0 : b.error === "server" && z?.background !== !0 && d();
      }
      const T = g(t, "toast");
      T?.level === "success" && !r("success") && e >= s.cooldownUntil.success && (s.cooldownUntil.success = e + i.cooldownMs.success, o("success")), T?.level === "error" && d(), g(t, "confirm:open")?.destructive === !0 && !s.danger && !r("danger") && (s.danger = !0, l("danger")), t.name === "confirm:close" && (s.danger = !1), t.name === "reveal:open" && (s.reveal = !0), t.name === "reveal:close" && (s.reveal = !1);
      const C = g(t, "field:focus");
      C !== null && (s.field = C.sensitive), t.name === "field:blur" && (s.field = !1), t.name === "search:open" && (s.search = !0), t.name === "search:close" && (s.search = !1), g(t, "search:results")?.empty === !0 && s.search && !r("shrug") && o("shrug");
      const v = g(t, "auth:change");
      v !== null && (s.authenticated = v.authenticated, v.authenticated || (s.greeted = !1), s.modifiers.disguise = v.impersonating || v.rolePreview);
      const O = g(t, "theme:change");
      O !== null && (s.modifiers.dark = O.theme === "dark");
      break;
    }
  }
  function d() {
    r("error") || e < s.cooldownUntil.error || (s.cooldownUntil.error = e + i.cooldownMs.error, o("error") && l("error"));
  }
  const f = e - s.lastActivityAt >= i.sleepMs, m = B(s), u = m === null ? 0 : e - m;
  let p = f ? "sleep" : "idle";
  const h = (c) => {
    y[c] < y[p] && (p = c);
  };
  return (s.field || s.reveal) && !r("privacy") && h("privacy"), s.danger && h("danger"), (s.browserOffline || s.networkDown) && !r("offline") && h("offline"), u >= i.longWaitMs && !r("long-wait") ? h("long-wait") : u >= i.thinkingMs && !r("thinking") && h("thinking"), s.search && !r("search") && h("search"), s.moment !== null && y[s.moment.kind] <= y[p] && (p = s.moment.kind), s.state = p, u >= i.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, r("long-wait") || l("long-wait")), s.hintAt !== null && e >= s.hintAt && (s.hintAt = null, !s.quiet && !r("search") && (p === "idle" || p === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = e + i.cooldownMs.speak, a.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: a, wakeAt: Y(s, e, i, m) };
}
function B(n) {
  let t = null;
  for (const e of Object.values(n.requests))
    e.background || (t === null || e.at < t) && (t = e.at);
  return t;
}
function Y(n, t, e, i) {
  const s = [];
  n.moment !== null && s.push(n.moment.until), i !== null && s.push(i + e.thinkingMs, i + e.longWaitMs), s.push(n.lastActivityAt + e.sleepMs), n.hintAt !== null && s.push(n.hintAt);
  const a = s.filter((r) => r > t);
  return a.length === 0 ? null : Math.min(...a);
}
const $ = "admin-mascot:select", K = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function S(n) {
  return typeof n == "object" && n !== null && !Array.isArray(n) ? n : {};
}
const X = /[\s\\\x00-\x1f\x7f]/;
function E(n, t) {
  if (n === "" || X.test(n) || n.startsWith("//")) return null;
  try {
    const e = new URL(n, t);
    if (e.protocol !== "http:" && e.protocol !== "https:" || n.startsWith("/") && e.origin !== new URL(t).origin) return null;
  } catch {
    return null;
  }
  return n.startsWith("/") || /^https?:\/\//i.test(n) ? n : null;
}
function G(n, t = location.href) {
  return typeof n != "string" || !n.startsWith("/") ? null : E(n, t);
}
function V(n, t) {
  const e = S(n), i = Array.isArray(e.items) ? e.items : [], s = [], a = /* @__PURE__ */ new Set();
  for (const l of i) {
    const o = S(l), d = o.id;
    if (typeof d != "string" || !K.test(d) || a.has(d)) continue;
    const f = {};
    for (const [m, u] of Object.entries(S(o.label)))
      typeof u == "string" && u.trim() !== "" && (f[m] = u);
    if (Object.keys(f).length !== 0) {
      if (o.kind === "link") {
        const m = typeof o.url == "string" ? E(o.url, t) : null;
        if (m === null) continue;
        s.push({ id: d, labels: f, kind: "link", url: m, newTab: o.new_tab === !0 });
      } else if (o.kind === "event")
        s.push({ id: d, labels: f, kind: "event", url: null, newTab: !1 });
      else
        continue;
      a.add(d);
    }
  }
  const r = e.dropped;
  return { items: s, dropped: typeof r == "number" && Number.isInteger(r) && r > 0 ? r : 0 };
}
function Q(n, t, e) {
  const i = t.split(/[-_]/)[0] ?? t;
  return n[t] ?? n[i] ?? n.en ?? Object.values(n)[0] ?? e;
}
function J(n, t) {
  return n.map((e) => ({
    id: e.id,
    label: Q(e.labels, t, e.id),
    kind: e.kind,
    href: e.url,
    newTab: e.newTab
  }));
}
const Z = [
  "welcome",
  "thinking",
  "long-wait",
  "search",
  "shrug",
  "success",
  "error",
  "danger",
  "privacy",
  "blocked",
  "lost",
  "offline"
], tt = ["search"];
function L(n, t) {
  return Array.isArray(t) ? n.filter((e) => t.includes(e)) : [];
}
const et = ["bottom-right", "bottom-left", "top-right", "top-left"], st = ["s", "m", "l"], nt = /^[a-z0-9][a-z0-9_-]{0,63}$/;
function w(n) {
  return typeof n == "object" && n !== null && !Array.isArray(n) ? n : {};
}
function M(n, t) {
  return typeof n == "number" && Number.isFinite(n) && n > 0 ? n : t;
}
function U(n, t = location.href) {
  const e = w(n), i = w(e.thresholds), s = {};
  for (const [o, d] of Object.entries(w(e.phrases))) {
    const f = Object.entries(w(d)).filter((m) => typeof m[1] == "string");
    s[o] = Object.fromEntries(f);
  }
  const a = et.find((o) => o === e.corner) ?? "bottom-right", r = st.find((o) => o === e.size) ?? "m", l = typeof e.screen == "string" && nt.test(e.screen) ? e.screen : null;
  return {
    corner: a,
    size: r,
    showOnLogin: e.show_on_login === !0,
    enabled: e.enabled === !0,
    quiet: e.quiet === !0,
    quietForced: e.quiet_forced === !0,
    paused: e.paused === !0,
    locked: e.locked === !0,
    api: e.locked === !0 ? null : G(e.api, t),
    screen: l,
    seen: L(tt, e.seen),
    phrases: s,
    menu: V(e.menu, t),
    director: {
      ...k,
      thinkingMs: M(i.thinking_ms, k.thinkingMs),
      longWaitMs: M(i.long_wait_ms, k.longWaitMs),
      sleepMs: M(i.sleep_ms, k.sleepMs),
      disabled: L(Z, e.disabled_reactions)
    }
  };
}
const it = `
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
`, at = `/*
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
`, rt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
`, ot = 1, lt = "ball", ct = { en: "Ball", ru: "Шарик" }, ut = "0.1.0", ht = "Denis Skripchenko", dt = "MIT", mt = "svg", ft = { image: "ball.svg", styles: "ball.css" }, pt = { width: 96, height: 96 }, gt = { x: 0.5, y: 0.2 }, bt = { group: "eyes", radius: 3 }, yt = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, vt = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, kt = {
  schema: ot,
  id: lt,
  name: ct,
  version: ut,
  author: ht,
  license: dt,
  renderer: mt,
  files: ft,
  size: pt,
  anchor: gt,
  look: bt,
  states: yt,
  variables: vt
}, wt = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, xt = {
  manifest: kt,
  svg: rt,
  css: at
};
function At(n, t) {
  if (t.states[n] !== void 0) return n;
  for (const e of wt[n] ?? ["idle"])
    if (t.states[e] !== void 0) return e;
  return null;
}
function St(n, t) {
  return (t.dark ? n.variables?.dark : n.variables?.light) ?? {};
}
class Mt {
  capabilities = { look: !0 };
  svg = null;
  pack = null;
  current = null;
  mount(t, e) {
    const i = new DOMParser().parseFromString(e.svg, "image/svg+xml"), s = i.documentElement;
    if (s.localName !== "svg" || i.querySelector("parsererror") !== null)
      throw new Error(`The pack "${e.manifest.id}" has no readable SVG`);
    const a = document.importNode(s, !0);
    a.setAttribute("aria-hidden", "true"), a.setAttribute("focusable", "false"), t.replaceChildren(a), this.svg = a, this.pack = e, this.current = null;
  }
  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(t) {
    if (this.svg === null || this.pack === null) return;
    const e = At(t, this.pack.manifest);
    e === null || e === this.current || (this.current = e, this.svg.setAttribute("data-state", e));
  }
  setModifiers(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Object.keys(t).filter((i) => t[i]).sort();
    this.svg.setAttribute("data-modifiers", e.join(" "));
    for (const [i, s] of Object.entries(St(this.pack.manifest, t)))
      this.svg.style.setProperty(i, s);
  }
  /** The direction of the gaze, -1..1 on both axes. */
  look(t, e) {
    this.svg === null || this.pack?.manifest.look === void 0 || (this.svg.style.setProperty("--look-x", t.toFixed(2)), this.svg.style.setProperty("--look-y", e.toFixed(2)));
  }
  destroy() {
    this.svg?.remove(), this.svg = null, this.pack = null, this.current = null;
  }
}
const P = "admin-mascot";
function qt(n, t) {
  if ("adoptedStyleSheets" in n && typeof CSSStyleSheet < "u" && "replaceSync" in CSSStyleSheet.prototype) {
    n.adoptedStyleSheets = t.map((e) => {
      const i = new CSSStyleSheet();
      return i.replaceSync(e), i;
    });
    return;
  }
  for (const e of t) {
    const i = document.createElement("style");
    i.textContent = e, n.append(i);
  }
}
class Et extends HTMLElement {
  /** Called when the person picks a menu item. */
  onAction = null;
  /** Called with the id of a project item of the "event" kind. */
  onSelect = null;
  /** Called when one of the element's own handlers throws; without it the error goes on to the page. */
  onError = null;
  #e = new Mt();
  #i = null;
  #a = null;
  #n = null;
  #t = null;
  #r = null;
  #s = null;
  #o = null;
  #g = null;
  #h = null;
  #y = null;
  #m = null;
  #f = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(t) {
    const e = this.shadowRoot;
    e.replaceChildren(), qt(e, [it, t.pack.css]), this.setAttribute("data-testid", "mascot"), this.setAttribute("data-corner", t.corner), this.setAttribute("data-size", t.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const i = document.createElement("div");
    i.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("role", "status"), s.setAttribute("aria-live", "polite"), s.setAttribute("data-testid", "mascot-bubble");
    const a = document.createElement("button");
    a.type = "button", a.className = "trigger", a.setAttribute("data-testid", "mascot-menu-button"), a.setAttribute("aria-haspopup", "menu"), a.setAttribute("aria-expanded", "false"), a.setAttribute("aria-label", t.labels.open), a.addEventListener("click", this.#c(() => this.#v()));
    const r = document.createElement("div");
    r.className = "character", r.setAttribute("data-testid", "mascot-character"), a.append(r);
    const l = document.createElement("div");
    l.className = "menu", l.setAttribute("role", "menu"), l.setAttribute("data-testid", "mascot-menu"), l.hidden = !0, l.addEventListener("keydown", this.#c((c) => this.#A(c)));
    const o = this.#d(t.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), d = this.#d(t.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), f = this.#d(t.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), m = this.#d(t.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), u = document.createElement("a");
    u.className = "item", u.setAttribute("role", "menuitem"), u.setAttribute("data-testid", "mascot-menu-settings"), u.textContent = t.labels.settings, u.addEventListener("click", this.#c(() => this.closeMenu()));
    const p = this.#d(t.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    l.append(o, d, f, m, u, p);
    const h = document.createElement("button");
    h.type = "button", h.className = "restore", h.hidden = !0, h.setAttribute("data-testid", "mascot-restore"), h.setAttribute("aria-label", t.labels.show), h.addEventListener("click", this.#c(() => this.onAction?.("show"))), i.append(s, a, l, h), e.append(i), this.#i = a, this.#a = r, this.#n = s, this.#t = l, this.#r = h, this.#s = o, this.#o = d, this.#g = f, this.#h = m, this.#y = u, this.#e.mount(r, t.pack), this.setPrefs(t.prefs), this.setCapabilities(t.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(t.items ?? []), requestAnimationFrame(() => i.setAttribute("data-ready", ""));
  }
  render(t, e) {
    this.setAttribute("data-state", t);
    const i = Object.keys(e).filter((s) => e[s]).sort();
    this.setAttribute("data-modifiers", i.join(" ")), this.#e.play(t), this.#e.setModifiers(e);
  }
  setCorner(t) {
    this.setAttribute("data-corner", t);
  }
  setSize(t) {
    this.setAttribute("data-size", t);
  }
  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(t) {
    if (this.#o !== null && (this.#o.hidden = !t.quiet), this.#g !== null && (this.#g.hidden = !t.dnd), this.#h !== null && (this.#h.hidden = !t.dnd), this.#y !== null) {
      const e = t.settingsHref;
      this.#y.hidden = e === null, e === null ? this.#y.removeAttribute("href") : this.#y.href = e;
    }
  }
  /** Moves the character up by this many pixels, away from what stands over its place (toasts, the bar of unsaved changes). */
  setLift(t) {
    this.style.setProperty("--mascot-lift", `${t}px`);
  }
  /** The place the character takes with no lift, or null while it is not drawn. */
  naturalBox() {
    if (!(this.getAttribute("data-corner") ?? "").startsWith("bottom")) return null;
    const t = this.getBoundingClientRect();
    if (t.width === 0 && t.height === 0) return null;
    const e = Number.parseFloat(getComputedStyle(this).getPropertyValue("--mascot-gap")) || 16, i = document.documentElement.clientHeight - e;
    return { left: t.left, right: t.right, top: i - t.height, bottom: i };
  }
  look(t, e) {
    this.#e.look(t, e);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const t = this.#a?.getBoundingClientRect();
    return t === void 0 || t.width === 0 && t.height === 0 ? null : { x: t.left + t.width / 2, y: t.top + t.height / 2 };
  }
  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(t) {
    const e = this.#t;
    if (e === null) return;
    for (const s of Array.from(e.querySelectorAll("[data-custom]"))) s.remove();
    if (t.length === 0) return;
    const i = document.createElement("div");
    i.className = "separator", i.setAttribute("role", "separator"), i.setAttribute("data-custom", ""), i.setAttribute("data-testid", "mascot-menu-separator"), e.prepend(...t.map((s) => this.#w(s)), i);
  }
  setPrefs(t) {
    this.#s?.setAttribute("aria-checked", String(t.paused)), this.#o?.setAttribute("aria-checked", String(t.quiet)), this.toggleAttribute("data-hidden", t.hidden), this.#i !== null && (this.#i.hidden = t.hidden), this.#r !== null && (this.#r.hidden = !t.hidden), t.hidden && (this.closeMenu(), this.#u());
  }
  /** One bubble at a time; the text is set as text, never as markup. */
  say(t, e = 4500) {
    this.#n === null || this.hasAttribute("data-hidden") || (this.#m !== null && clearTimeout(this.#m), this.#n.textContent = t, this.#n.setAttribute("data-visible", ""), this.#m = setTimeout(() => this.#u(), e));
  }
  closeMenu(t = !1) {
    this.#t === null || this.#t.hidden || (this.#t.hidden = !0, this.#i?.setAttribute("aria-expanded", "false"), this.#f !== null && document.removeEventListener("pointerdown", this.#f, !0), this.#f = null, t && this.#i?.focus());
  }
  destroy() {
    this.closeMenu(), this.#u(), this.#e.destroy(), this.remove();
  }
  #c(t) {
    return (...e) => {
      try {
        t(...e);
      } catch (i) {
        if (this.onError === null) throw i;
        this.onError(i);
      }
    };
  }
  #d(t, e, i, s) {
    const a = document.createElement("button");
    return a.type = "button", a.className = "item", a.setAttribute("role", i), a.setAttribute("data-testid", e), a.textContent = t, a.addEventListener(
      "click",
      this.#c(() => {
        this.onAction?.(s), (s === "hide" || s === "dnd-hour" || s === "dnd-day") && this.closeMenu();
      })
    ), a;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #w(t) {
    const e = document.createElement(t.href !== null ? "a" : "button");
    return e.className = "item", e.setAttribute("role", "menuitem"), e.setAttribute("data-custom", ""), e.setAttribute("data-testid", `mascot-menu-item-${t.id}`), e.textContent = t.label, e instanceof HTMLAnchorElement && t.href !== null ? (e.href = t.href, t.newTab && (e.target = "_blank", e.rel = "noopener noreferrer"), e.addEventListener("click", this.#c(() => this.closeMenu(t.newTab)))) : e instanceof HTMLButtonElement && (e.type = "button", e.addEventListener(
      "click",
      this.#c(() => {
        this.closeMenu(!0), this.onSelect?.(t.id);
      })
    )), e;
  }
  #b() {
    return Array.from(this.#t?.querySelectorAll(".item") ?? []).filter((t) => !t.hidden);
  }
  #v() {
    if (this.#t !== null) {
      if (!this.#t.hidden) {
        this.closeMenu();
        return;
      }
      this.#u(), this.#t.hidden = !1, this.#i?.setAttribute("aria-expanded", "true"), this.#b()[0]?.focus(), this.#f = this.#c((t) => {
        t.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#f, !0);
    }
  }
  #A(t) {
    const e = this.#b(), i = this.shadowRoot?.activeElement, s = e.indexOf(i);
    t.key === "Escape" ? (t.preventDefault(), this.closeMenu(!0)) : t.key === "ArrowDown" ? (t.preventDefault(), e[(s + 1) % e.length]?.focus()) : t.key === "ArrowUp" ? (t.preventDefault(), e[(s - 1 + e.length) % e.length]?.focus()) : t.key === "Home" ? (t.preventDefault(), e[0]?.focus()) : t.key === "End" ? (t.preventDefault(), e[e.length - 1]?.focus()) : t.key === " " && i instanceof HTMLAnchorElement ? (t.preventDefault(), i.click()) : t.key === "Tab" && this.closeMenu();
  }
  #u() {
    this.#m !== null && clearTimeout(this.#m), this.#m = null, this.#n?.removeAttribute("data-visible");
  }
}
function Tt() {
  customElements.get(P) === void 0 && customElements.define(P, Et);
}
const Ct = {
  welcome: "Hello, :name",
  "long-wait": "Still working on it",
  error: "Something went wrong",
  danger: "Check once more before you confirm",
  "hint.search": "Press :key to search. Click me for the menu",
  "menu.open": "Mascot menu",
  "menu.pause": "Pause animation",
  "menu.quiet": "Quiet mode",
  "menu.dnd-hour": "Do not disturb for an hour",
  "menu.dnd-day": "Do not disturb until the end of the day",
  "menu.settings": "Settings",
  "menu.hide": "Hide",
  "menu.show": "Show the mascot"
};
class D {
  constructor(t, e) {
    this.books = t, this.locale = e;
  }
  books;
  locale;
  get(t, e = {}) {
    const i = this.locale(), s = i.split(/[-_]/)[0] ?? i;
    return (this.books[i]?.[t] ?? this.books[s]?.[t] ?? this.books.en?.[t] ?? Ct[t]).replace(/:([a-z]+)/g, (r, l) => e[l] ?? r);
  }
}
const W = "admin-mascot:prefs:v1", I = "admin-mascot:welcome-at:v1", F = { quiet: null, paused: null, hidden: null, seen: [] };
function x() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function q(n) {
  return typeof n == "boolean" ? n : null;
}
function Ot() {
  try {
    const n = JSON.parse(x()?.getItem(W) ?? "null");
    if (typeof n != "object" || n === null) return { ...F };
    const t = n;
    return {
      quiet: q(t.quiet),
      paused: q(t.paused),
      hidden: q(t.hidden),
      seen: Array.isArray(t.seen) ? t.seen.filter((e) => typeof e == "string") : []
    };
  } catch {
    return { ...F };
  }
}
function zt(n) {
  try {
    x()?.setItem(W, JSON.stringify(n));
  } catch {
  }
}
function Lt() {
  try {
    const n = Number(x()?.getItem(I));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}
function Pt(n) {
  try {
    x()?.setItem(I, String(n));
  } catch {
  }
}
function Dt(n, t = !1) {
  return {
    enabled: n.enabled !== !1,
    quiet: typeof n.quiet == "boolean" ? n.quiet : t,
    paused: n.paused === !0,
    seen: Array.isArray(n.seen) ? n.seen.filter((e) => typeof e == "string") : []
  };
}
class Ft {
  #e;
  #i;
  #a;
  #n;
  #t;
  #r;
  #s;
  #o = Promise.resolve();
  constructor(t) {
    this.#e = t.api, this.#i = t.server, this.#a = t.quietForced, this.#n = t.locked, this.#t = { ...t.local, seen: [...t.local.seen] }, this.#r = t.onChange, this.#s = t.save ?? zt;
  }
  view() {
    return {
      quiet: this.#a || (this.canQuiet ? this.#t.quiet ?? this.#i.quiet : this.#i.quiet),
      paused: this.#t.paused ?? this.#i.paused,
      hidden: this.#t.hidden ?? !this.#i.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#a && !this.#n;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#e !== null;
  }
  isSeen(t) {
    return this.#i.seen.includes(t) || this.#t.seen.includes(t);
  }
  /** The settings as the server holds them now, after the person saved them on the screen. */
  reload(t) {
    this.#e = t.api, this.#i = t.server, this.#a = t.quietForced, this.#n = t.locked, this.#r(this.view());
  }
  toggle(t) {
    t === "quiet" && !this.canQuiet || this.#g(t, !this.view()[t]);
  }
  setHidden(t) {
    this.#g("hidden", t);
  }
  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(t) {
    this.isSeen(t) || (this.#t.seen = [...this.#t.seen, t], this.#s(this.#t), this.#e !== null && this.#h({ seen: [t] }, null));
  }
  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(t) {
    return this.#e === null ? Promise.resolve() : this.#h({ dnd_until: t }, null);
  }
  /** Resolves when every write sent so far has been answered. */
  settled() {
    return this.#o;
  }
  #g(t, e) {
    if (this.#t[t] = e, this.#r(this.view()), this.#e === null) {
      this.#s(this.#t);
      return;
    }
    const i = t === "hidden" ? { enabled: !e } : { [t]: e };
    this.#h(i, { key: t, value: e });
  }
  #h(t, e) {
    const i = this.#e;
    return this.#o = this.#o.then(async () => {
      const s = i === null ? null : await i.put(t);
      if (s === null) {
        this.#s(this.#t);
        return;
      }
      this.#i = Dt(s, this.#i.quiet), e !== null && this.#t[e.key] === e.value && (this.#t[e.key] = null, this.#s(this.#t));
      const a = this.#t.seen.filter((r) => !this.#i.seen.includes(r));
      a.length !== this.#t.seen.length && (this.#t.seen = a, this.#s(this.#t)), this.#r(this.view());
    }), this.#o;
  }
}
function Nt(n) {
  for (const t of document.cookie.split("; ")) {
    const e = t.indexOf("=");
    if (e > 0 && t.slice(0, e) === n) return t.slice(e + 1);
  }
  return null;
}
function Rt() {
  const n = Nt("XSRF-TOKEN");
  if (n !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(n) };
    } catch {
      return {};
    }
  const t = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return t ? { "X-CSRF-TOKEN": t } : {};
}
class _t {
  constructor(t, e) {
    this.url = t, this.locale = e;
  }
  url;
  locale;
  get() {
    return this.#e("GET");
  }
  put(t) {
    return this.#e("PUT", t);
  }
  async #e(t, e) {
    try {
      const i = await fetch(this.url, {
        method: t,
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Admin-Locale": this.locale(),
          ...e === void 0 ? {} : { "Content-Type": "application/json", ...Rt() }
        },
        ...e === void 0 ? {} : { body: JSON.stringify(e) }
      });
      if (!i.ok) return null;
      const s = await i.json(), a = typeof s == "object" && s !== null ? s.payload : null, r = typeof a == "object" && a !== null ? a.prefs : null;
      return typeof r == "object" && r !== null && !Array.isArray(r) ? r : null;
    } catch {
      return null;
    }
  }
}
function Ut(n, t, e) {
  return n.height <= 0 || n.right <= t.left || n.left >= t.right || n.top + n.height <= t.top ? 0 : Math.max(0, Math.ceil(t.bottom - (n.top - e)));
}
function Wt(n, t, e) {
  return n.reduce((i, s) => Math.max(i, Ut(s, t, e)), 0);
}
const N = "(prefers-reduced-motion: reduce)", It = 1e3, jt = ".uid-toast-list", Ht = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', Bt = 8, Yt = 120, $t = 3600 * 1e3, Kt = /* @__PURE__ */ new Set([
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
function R(n) {
  return { enabled: n.enabled, quiet: n.quiet, paused: n.paused, seen: n.seen };
}
function _(n, t) {
  return n.api === null ? null : new _t(n.api, () => t.locale);
}
function Xt() {
  const n = navigator, t = n.userAgentData?.platform ?? n.platform ?? "";
  return /mac|iphone|ipad/i.test(t) ? "⌘K" : "Ctrl+K";
}
class Gt {
  #e;
  #i;
  #a;
  #n;
  #t;
  #r;
  #s = null;
  #o = null;
  #g = 0;
  #h = 0;
  #y = null;
  #m = null;
  #f = [];
  #c = null;
  #d = null;
  #w = null;
  #b = null;
  #v = null;
  #A = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #u = 0;
  #x = null;
  #S = !1;
  #L = !1;
  constructor(t, e, i) {
    this.#e = t, this.#i = i, this.#a = e, this.#n = new D(e.phrases, () => t.locale), this.#t = new Ft({
      api: _(e, t),
      server: R(e),
      quietForced: e.quietForced,
      locked: e.locked,
      local: Ot(),
      onChange: (a) => this.#l(() => this.#B(a))()
    });
    const s = this.#t.view();
    this.#r = j({
      now: Date.now(),
      authenticated: t.session.authenticated,
      lastWelcomeAt: Lt(),
      quiet: s.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#t.isSeen("search"),
      modifiers: {
        dark: t.theme === "dark",
        disguise: t.session.impersonating || t.session.rolePreview,
        reduced: window.matchMedia(N).matches,
        paused: s.paused || document.hidden
      }
    });
  }
  start() {
    this.#P(), this.#F(), this.#m = this.#e.events.onAny(
      this.#l((s, a) => {
        Kt.has(s) && this.#p({ type: "event", name: s, payload: a });
      })
    ), this.#e.page !== null && this.#p({ type: "event", name: "page:enter", payload: { kind: this.#e.page } }), this.#k(window, "online", () => this.#p({ type: "online", online: !0 })), this.#k(window, "offline", () => this.#p({ type: "online", online: !1 })), this.#k(document, "visibilitychange", () => this.#D());
    const t = window.matchMedia(N), e = this.#l(() => this.#p({ type: "modifier", name: "reduced", on: t.matches }));
    t.addEventListener("change", e), this.#f.push(() => t.removeEventListener("change", e));
    const i = { passive: !0, capture: !0 };
    this.#k(window, "pointermove", (s) => {
      this.#z(), this.#Y(s);
    }, i), this.#k(window, "pointerdown", () => this.#z(), i), this.#k(window, "keydown", () => this.#z(), i), this.#_();
  }
  stop() {
    if (!this.#S) {
      this.#S = !0, this.#m?.(), this.#m = null, this.#d?.disconnect(), this.#d = null, this.#c = null, this.#b?.disconnect(), this.#b = null, this.#w = null, this.#v !== null && clearTimeout(this.#v), this.#v = null, cancelAnimationFrame(this.#A), this.#x !== null && clearTimeout(this.#x), this.#x = null, this.#o !== null && clearTimeout(this.#o), this.#o = null, cancelAnimationFrame(this.#h);
      for (const t of this.#f.splice(0)) t();
      this.#N();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(t, e = !1) {
    if (this.#S) return;
    e && (this.#u = 0);
    const i = U(t);
    this.#a = i, this.#n = new D(i.phrases, () => this.#e.locale), this.#P(), this.#t.reload({ api: _(i, this.#e), server: R(i), quietForced: i.quietForced, locked: i.locked });
    const s = this.#s;
    s !== null && (s.setCorner(i.corner), s.setSize(i.size), s.setCapabilities(this.#q()), s.setItems(this.#T()), s.hidden = !this.#E()), this.#p({ type: "tick" });
  }
  crash(t) {
    if (this.#L) return;
    this.#L = !0;
    try {
      this.stop();
    } catch {
    }
    const e = t instanceof Error ? t.message : String(t);
    this.#e.warn(`The mascot stopped after an error: ${e}`), this.#i.crashed();
  }
  /** Every callback the runtime hands out goes through here, so that one failure ends the mascot and not the page. */
  #l(t) {
    return (...e) => {
      try {
        t(...e);
      } catch (i) {
        this.crash(i);
      }
    };
  }
  #k(t, e, i, s) {
    const a = this.#l(i);
    t.addEventListener(e, a, s), this.#f.push(() => t.removeEventListener(e, a, s));
  }
  #F() {
    if (this.#s !== null) return;
    Tt();
    const t = document.createElement("admin-mascot");
    t.onAction = this.#l((e) => this.#I(e)), t.onSelect = this.#l((e) => this.#W(e)), t.onError = (e) => this.crash(e), t.hidden = !this.#E(), document.body.append(t), t.mount({
      pack: xt,
      corner: this.#a.corner,
      size: this.#a.size,
      prefs: this.#O(),
      capabilities: this.#q(),
      items: this.#T(),
      labels: {
        open: this.#n.get("menu.open"),
        pause: this.#n.get("menu.pause"),
        quiet: this.#n.get("menu.quiet"),
        dndHour: this.#n.get("menu.dnd-hour"),
        dndDay: this.#n.get("menu.dnd-day"),
        settings: this.#n.get("menu.settings"),
        hide: this.#n.get("menu.hide"),
        show: this.#n.get("menu.show")
      }
    }), this.#s = t, t.render(this.#r.state, this.#r.modifiers);
  }
  #N() {
    this.#s?.destroy(), this.#s = null;
  }
  #E() {
    return this.#a.showOnLogin || this.#e.page !== null && this.#e.page !== "login";
  }
  #p(t) {
    if (this.#S) return;
    const e = this.#r, i = H(e, t, Date.now(), this.#a.director);
    this.#r = i.state, t.type === "event" && t.name === "auth:change" && !i.state.authenticated && (this.#a = { ...this.#a, menu: { items: [], dropped: 0 }, api: null, screen: null }), this.#s !== null && (t.type === "event" && t.name === "page:enter" && (this.#s.hidden = !this.#E()), t.type === "event" && t.name === "auth:change" && (this.#s.setItems(this.#T()), this.#s.setCapabilities(this.#q())), (i.state.state !== e.state || !Qt(i.state, e)) && this.#s.render(i.state.state, i.state.modifiers)), t.type === "event" && t.name === "toast" && this.#R();
    for (const s of i.effects) this.#U(s);
    this.#o !== null && clearTimeout(this.#o), this.#o = null, i.wakeAt !== null && (this.#o = setTimeout(
      this.#l(() => this.#p({ type: "tick" })),
      Math.max(0, i.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #R() {
    if (typeof ResizeObserver > "u") return;
    const t = document.querySelector(jt);
    t === null || t === this.#c || (this.#d?.disconnect(), this.#c = t, this.#d = new ResizeObserver(this.#l(() => this.#M())), this.#d.observe(t), this.#M());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #_() {
    if (typeof MutationObserver > "u") return;
    const t = this.#l(() => {
      this.#v = null;
      const a = document.querySelector(Ht);
      a !== this.#w && (this.#b?.disconnect(), this.#b = null, this.#w = a, a !== null && typeof ResizeObserver < "u" && (this.#b = new ResizeObserver(this.#l(() => this.#M())), this.#b.observe(a))), this.#M();
    }), e = () => {
      this.#v === null && (this.#v = setTimeout(t, Yt));
    }, i = new MutationObserver(this.#l(e));
    i.observe(document.body, { childList: !0, subtree: !0 }), this.#f.push(() => i.disconnect());
    const s = () => {
      this.#w === null || this.#A !== 0 || (this.#A = requestAnimationFrame(this.#l(() => {
        this.#A = 0, this.#M();
      })));
    };
    this.#k(window, "scroll", s, { passive: !0, capture: !0 }), this.#k(window, "resize", s, { passive: !0 }), e();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #M() {
    const t = this.#s;
    if (t === null) return;
    const e = t.naturalBox(), i = [];
    for (const s of [this.#c, this.#w]) {
      if (s === null || !s.isConnected) continue;
      const a = s.getBoundingClientRect();
      i.push({ left: a.left, right: a.right, top: a.top, height: a.height });
    }
    t.setLift(e === null ? 0 : Wt(i, e, Bt));
  }
  #U(t) {
    if (t.type === "persist") {
      Pt(t.lastWelcomeAt);
      return;
    }
    if (t.type === "seen") {
      this.#t.markSeen(t.hint);
      return;
    }
    const e = (this.#e.user?.name ?? "").trim().split(/\s+/)[0] ?? "";
    this.#s?.say(this.#n.get(t.phrase, { name: e, key: Xt() }));
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #T() {
    return this.#r.authenticated ? J(this.#a.menu.items, this.#e.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #q() {
    const t = this.#r.authenticated && this.#t.remote, e = this.#a.screen, i = t && e !== null ? E(`${this.#e.base}/screens/${e}`, location.href) : null;
    return { quiet: this.#t.canQuiet, dnd: t, settingsHref: i };
  }
  #P() {
    this.#a.menu.dropped > 0 && this.#e.warn(`${this.#a.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #W(t) {
    window.dispatchEvent(new CustomEvent($, { detail: { id: t } }));
  }
  #I(t) {
    t === "pause" ? this.#t.toggle("paused") : t === "quiet" ? this.#t.toggle("quiet") : t === "hide" ? this.#t.setHidden(!0) : t === "show" ? this.#j() : this.#H(t === "dnd-hour" ? Date.now() + $t : Vt());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #j() {
    this.#u > 0 && (this.#u = 0, this.#t.suspendUntil(null), this.#C()), this.#t.view().hidden && this.#t.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #H(t) {
    this.#t.suspendUntil(t), this.#u = t, this.#C();
  }
  #C() {
    this.#x !== null && clearTimeout(this.#x), this.#x = null;
    const t = this.#u - Date.now();
    t > 0 ? this.#x = setTimeout(
      this.#l(() => {
        this.#u = 0, this.#C();
      }),
      t
    ) : this.#u = 0, this.#s?.setPrefs(this.#O());
  }
  #O(t = this.#t.view()) {
    return this.#u > 0 ? { ...t, hidden: !0 } : t;
  }
  #B(t) {
    this.#S || (this.#s?.setPrefs(this.#O(t)), this.#s?.setCapabilities(this.#q()), this.#p({ type: "quiet", on: t.quiet }), this.#D());
  }
  #D() {
    this.#p({ type: "modifier", name: "paused", on: this.#t.view().paused || document.hidden });
  }
  #z() {
    const t = Date.now();
    t - this.#g < It || (this.#g = t, this.#p({ type: "activity" }));
  }
  #Y(t) {
    this.#y = { x: t.clientX, y: t.clientY }, !(this.#h !== 0 || this.#r.modifiers.reduced) && (this.#h = requestAnimationFrame(
      this.#l(() => {
        this.#h = 0;
        const e = this.#y, i = this.#s?.center() ?? null;
        if (e === null || i === null) return;
        const s = e.x - i.x, a = e.y - i.y, r = Math.hypot(s, a);
        if (r < 1) return this.#s?.look(0, 0);
        const l = Math.min(1, r / 160);
        this.#s?.look(s / r * l, a / r * l);
      })
    ));
  }
}
function Vt() {
  const n = /* @__PURE__ */ new Date();
  return n.setHours(24, 0, 0, 0), n.getTime();
}
function Qt(n, t) {
  return Object.keys(n.modifiers).every((i) => n.modifiers[i] === t.modifiers[i]);
}
function te(n, t, e) {
  const i = new Gt(n, U(t), e);
  try {
    i.start();
  } catch (s) {
    i.crash(s);
  }
  return { stop: () => i.stop(), apply: (s, a) => i.apply(s, a) };
}
export {
  te as start
};
