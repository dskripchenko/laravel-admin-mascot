const V = ["plain", "calm", "lively"], z = /* @__PURE__ */ new Set(["privacy", "danger", "offline", "error", "blocked", "lost"]), O = {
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
}, G = {
  yawnLeadMs: 1500,
  silenceAfterMs: 1e4,
  waitStepsMs: [3e4, 6e4],
  waitCooldownMs: 3 * 6e4,
  wakeAfterMs: 10 * 6e4,
  wakeEveryMs: 30 * 6e4,
  pokeStepMs: 2e4,
  pokeQuietMs: 5 * 6e4,
  quietEveryMs: 6e4,
  maxLines: 8
}, L = {
  profile: "plain",
  character: G,
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3,
  hintDelayMs: 6e3,
  disabled: []
};
function J(i) {
  return {
    state: "idle",
    modifiers: { disguise: !1, dark: !1, reduced: !1, paused: !1, life: !1, ...i.modifiers },
    quiet: i.quiet ?? !1,
    authenticated: i.authenticated,
    greeted: !1,
    lastWelcomeAt: i.lastWelcomeAt,
    lastActivityAt: i.now,
    field: !1,
    reveal: !1,
    danger: !1,
    search: !1,
    browserOffline: i.browserOffline ?? !1,
    networkDown: !1,
    requests: {},
    longWaitSpoken: !1,
    hintSeen: i.hintSeen ?? !1,
    hintAt: null,
    hintPlanned: !1,
    moment: null,
    cooldownUntil: { success: 0, error: 0, speak: 0 },
    hidden: i.hidden ?? !1,
    yawned: !1,
    silentUntil: 0,
    waitStep: 0,
    waitLines: 0,
    waitCooldownUntil: 0,
    wakeNextAt: 0,
    pokeStep: 0,
    pokeAt: 0,
    pokeQuietUntil: 0,
    quietLineNextAt: 0,
    lines: 0
  };
}
function w(i, e) {
  return i.name === e ? i.payload : null;
}
function Z(i, e, t, n = L) {
  const s = {
    ...i,
    modifiers: { ...i.modifiers },
    requests: { ...i.requests },
    cooldownUntil: { ...i.cooldownUntil }
  }, a = [];
  let r = null, u = !1, d = !1, c = !1;
  s.moment !== null && t >= s.moment.until && (s.moment = null);
  const o = (l) => n.disabled.includes(l), f = (l) => {
    s.quiet || t < s.cooldownUntil.speak || (s.cooldownUntil.speak = t + n.cooldownMs.speak, a.push({ type: "speak", phrase: l }));
  }, m = (l) => s.moment !== null && O[s.moment.kind] < O[l] ? !1 : (s.moment = { kind: l, until: t + n.momentMs[l] }, !0);
  switch (e.type) {
    case "activity": {
      const l = t - s.lastActivityAt - n.sleepMs;
      l >= 0 && (r = l), s.lastActivityAt = t, s.yawned = !1;
      break;
    }
    case "hidden":
      s.hidden = e.on;
      break;
    case "poke":
      u = !0;
      break;
    case "online":
      s.browserOffline = !e.online, e.online && (s.networkDown = !1);
      break;
    case "modifier":
      s.modifiers[e.name] = e.on;
      break;
    case "quiet":
      d = e.on && !s.quiet && e.announce === !0, s.quiet = e.on;
      break;
    case "tick":
      break;
    case "event": {
      const l = w(e, "page:enter");
      l !== null && (l.kind === "forbidden" && !o("blocked") && m("blocked"), l.kind === "notFound" && !o("lost") && m("lost"), s.authenticated && l.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = t + n.hintDelayMs), s.authenticated && !s.greeted && l.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || t - s.lastWelcomeAt >= n.welcomeEveryMs) && !o("welcome") && m("welcome") && (s.lastWelcomeAt = t, a.push({ type: "persist", lastWelcomeAt: t }), f("welcome"))));
      const q = w(e, "request:start");
      q !== null && (s.requests[q.id] = { at: t, background: q.background });
      const k = w(e, "request:end");
      if (k !== null) {
        const M = s.requests[k.id];
        delete s.requests[k.id], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1), k.ok ? (s.networkDown = !1, c = M?.background !== !0) : k.error === "network" ? s.networkDown = !0 : k.error === "server" && M?.background !== !0 && y();
      }
      const x = w(e, "toast");
      x?.level === "success" && !o("success") && t >= s.cooldownUntil.success && (s.cooldownUntil.success = t + n.cooldownMs.success, m("success")), x?.level === "error" && y(), w(e, "confirm:open")?.destructive === !0 && !s.danger && !o("danger") && (s.danger = !0, f("danger")), e.name === "confirm:close" && (s.danger = !1), e.name === "reveal:open" && (s.reveal = !0), e.name === "reveal:close" && (s.reveal = !1);
      const A = w(e, "field:focus");
      A !== null && (s.field = A.sensitive), e.name === "field:blur" && (s.field = !1), e.name === "search:open" && (s.search = !0), e.name === "search:close" && (s.search = !1), w(e, "search:results")?.empty === !0 && s.search && !o("shrug") && m("shrug");
      const h = w(e, "auth:change");
      h !== null && (s.authenticated = h.authenticated, h.authenticated || (s.greeted = !1), s.modifiers.disguise = h.impersonating || h.rolePreview);
      const C = w(e, "theme:change");
      C !== null && (s.modifiers.dark = C.theme === "dark");
      break;
    }
  }
  function y() {
    o("error") || t < s.cooldownUntil.error || (s.cooldownUntil.error = t + n.cooldownMs.error, m("error") && f("error"));
  }
  const b = t - s.lastActivityAt >= n.sleepMs, v = ee(s), p = v === null ? 0 : t - v;
  let g = b ? "sleep" : "idle";
  const S = (l) => {
    O[l] < O[g] && (g = l);
  };
  return (s.field || s.reveal) && !o("privacy") && S("privacy"), s.danger && S("danger"), (s.browserOffline || s.networkDown) && !o("offline") && S("offline"), p >= n.longWaitMs && !o("long-wait") ? S("long-wait") : p >= n.thinkingMs && !o("thinking") && S("thinking"), s.search && !o("search") && S("search"), s.moment !== null && O[s.moment.kind] <= O[g] && (g = s.moment.kind), s.state = g, p >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, o("long-wait") || f("long-wait")), Q(), s.hintAt !== null && t >= s.hintAt && (s.hintAt = null, !s.quiet && !o("search") && (g === "idle" || g === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = t + n.cooldownMs.speak, a.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: a, wakeAt: te(s, t, n, v) };
  function Q() {
    const l = n.character, q = z.has(g);
    (q || z.has(i.state)) && (s.silentUntil = t + l.silenceAfterMs);
    const k = !q && t >= s.silentUntil && !s.hidden, x = n.profile !== "plain" && k && !s.modifiers.paused && !s.modifiers.reduced, E = n.profile === "lively" && k;
    s.modifiers.life = x && !o("life");
    const A = (h) => {
      x && a.push({ type: "move", move: h });
    }, T = (h, C, M = !1) => {
      if (s.lines >= l.maxLines || s.quiet && !M) return !1;
      if (C) {
        if (t < s.cooldownUntil.speak) return !1;
        s.cooldownUntil.speak = t + n.cooldownMs.speak;
      }
      return s.lines += 1, a.push({ type: "speak", phrase: h }), !0;
    };
    if (x && !o("life") && !s.yawned && g === "idle") {
      const h = s.lastActivityAt + n.sleepMs;
      t >= h - l.yawnLeadMs && t < h && (s.yawned = !0, A("yawn"));
    }
    if (r !== null) {
      x && !o("life") && A("stretch");
      const h = r >= l.wakeAfterMs && t >= s.wakeNextAt;
      E && !o("grumble") && h && T("grumble.wake", !0) && (s.wakeNextAt = t + l.wakeEveryMs);
    }
    if (v === null)
      c && s.waitLines > 0 && E && !o("grumble") && T("grumble.relief", !0), s.waitLines > 0 && (s.waitCooldownUntil = t + l.waitCooldownMs), s.waitStep = 0, s.waitLines = 0;
    else if (E && !o("grumble")) {
      const h = (C, M) => {
        t >= s.waitCooldownUntil && T(C, !0) && (s.waitLines += 1, A(M));
      };
      s.waitStep < 2 && p >= l.waitStepsMs[1] ? (s.waitStep = 2, h("grumble.wait-long", "huff")) : s.waitStep < 1 && p >= l.waitStepsMs[0] && (s.waitStep = 1, h("grumble.wait", "squint"));
    }
    if (u && E && !o("poke") && t >= s.pokeQuietUntil) {
      const h = s.pokeStep > 0 && t - s.pokeAt <= l.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1;
      T(`grumble.poke.${h}`, !1) && (s.pokeAt = t, s.pokeStep = h, h === 3 && (s.pokeStep = 0, s.pokeQuietUntil = t + l.pokeQuietMs), A("huff"));
    }
    d && E && !o("grumble") && t >= s.quietLineNextAt && T("grumble.quiet", !1, !0) && (s.quietLineNextAt = t + l.quietEveryMs, A("nod"));
  }
}
function ee(i) {
  let e = null;
  for (const t of Object.values(i.requests))
    t.background || (e === null || t.at < e) && (e = t.at);
  return e;
}
function te(i, e, t, n) {
  const s = [];
  i.moment !== null && s.push(i.moment.until), n !== null && s.push(n + t.thinkingMs, n + t.longWaitMs), s.push(i.lastActivityAt + t.sleepMs), i.hintAt !== null && s.push(i.hintAt), t.profile !== "plain" && (i.yawned || s.push(i.lastActivityAt + t.sleepMs - t.character.yawnLeadMs), s.push(i.silentUntil)), t.profile === "lively" && n !== null && s.push(n + t.character.waitStepsMs[0], n + t.character.waitStepsMs[1]);
  const a = s.filter((r) => r > e);
  return a.length === 0 ? null : Math.min(...a);
}
const se = "admin-mascot:select", ne = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function U(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
const ie = /[\s\\\x00-\x1f\x7f]/;
function N(i, e) {
  if (i === "" || ie.test(i) || i.startsWith("//")) return null;
  try {
    const t = new URL(i, e);
    if (t.protocol !== "http:" && t.protocol !== "https:" || i.startsWith("/") && t.origin !== new URL(e).origin) return null;
  } catch {
    return null;
  }
  return i.startsWith("/") || /^https?:\/\//i.test(i) ? i : null;
}
function ae(i, e = location.href) {
  return typeof i != "string" || !i.startsWith("/") ? null : N(i, e);
}
function re(i, e) {
  const t = U(i), n = Array.isArray(t.items) ? t.items : [], s = [], a = /* @__PURE__ */ new Set();
  for (const u of n) {
    const d = U(u), c = d.id;
    if (typeof c != "string" || !ne.test(c) || a.has(c)) continue;
    const o = {};
    for (const [f, m] of Object.entries(U(d.label)))
      typeof m == "string" && m.trim() !== "" && (o[f] = m);
    if (Object.keys(o).length !== 0) {
      if (d.kind === "link") {
        const f = typeof d.url == "string" ? N(d.url, e) : null;
        if (f === null) continue;
        s.push({ id: c, labels: o, kind: "link", url: f, newTab: d.new_tab === !0 });
      } else if (d.kind === "event")
        s.push({ id: c, labels: o, kind: "event", url: null, newTab: !1 });
      else
        continue;
      a.add(c);
    }
  }
  const r = t.dropped;
  return { items: s, dropped: typeof r == "number" && Number.isInteger(r) && r > 0 ? r : 0 };
}
function oe(i, e, t) {
  const n = e.split(/[-_]/)[0] ?? e;
  return i[e] ?? i[n] ?? i.en ?? Object.values(i)[0] ?? t;
}
function le(i, e) {
  return i.map((t) => ({
    id: t.id,
    label: oe(t.labels, e, t.id),
    kind: t.kind,
    href: t.url,
    newTab: t.newTab
  }));
}
const ce = [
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
  "offline",
  "life",
  "grumble",
  "poke"
], ue = ["search"];
function F(i, e) {
  return Array.isArray(e) ? i.filter((t) => e.includes(t)) : [];
}
const he = ["bottom-right", "bottom-left", "top-right", "top-left"], de = ["s", "m", "l"], me = /^[a-z0-9][a-z0-9_-]{0,63}$/;
function P(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function _(i, e) {
  return typeof i == "number" && Number.isFinite(i) && i > 0 ? i : e;
}
function K(i, e = location.href) {
  const t = P(i), n = P(t.thresholds), s = {};
  for (const [c, o] of Object.entries(P(t.phrases))) {
    const f = Object.entries(P(o)).flatMap(([m, y]) => {
      if (typeof y == "string") return y === "" ? [] : [[m, y]];
      if (!Array.isArray(y)) return [];
      const b = y.filter((v) => typeof v == "string" && v !== "");
      return b.length === 0 ? [] : [[m, b]];
    });
    s[c] = Object.fromEntries(f);
  }
  const a = he.find((c) => c === t.corner) ?? "bottom-right", r = de.find((c) => c === t.size) ?? "m", u = V.find((c) => c === t.personality) ?? "plain", d = typeof t.screen == "string" && me.test(t.screen) ? t.screen : null;
  return {
    corner: a,
    size: r,
    showOnLogin: t.show_on_login === !0,
    enabled: t.enabled === !0,
    quiet: t.quiet === !0,
    quietForced: t.quiet_forced === !0,
    personality: u,
    paused: t.paused === !0,
    locked: t.locked === !0,
    api: t.locked === !0 ? null : ae(t.api, e),
    screen: d,
    seen: F(ue, t.seen),
    phrases: s,
    menu: re(t.menu, e),
    director: {
      ...L,
      thinkingMs: _(n.thinking_ms, L.thinkingMs),
      longWaitMs: _(n.long_wait_ms, L.longWaitMs),
      sleepMs: _(n.sleep_ms, L.sleepMs),
      disabled: F(ce, t.disabled_reactions),
      profile: u
    }
  };
}
const fe = `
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
`, pe = `/*
 * Ball: the built-in character of laravel-admin-mascot.
 *
 * The pack only dresses the states. What the runtime sets on the root <svg>:
 * data-state, data-modifiers, --look-x and --look-y (-1..1) and the --mascot-*
 * variables of the manifest. The runtime also switches animations off for
 * reduced motion and pauses them, so every state is told apart by properties
 * (opacity, transform, colour) and not by motion alone.
 *
 * Since 1.1 the runtime also sets the modifier "life" (the character may live
 * in its idle time), the delays --life-a and --life-b (seconds) and, for a
 * short pose, data-move="yawn|stretch|squint|huff|nod" (see mascot.json, "moves").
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
/* Each move of the idle life and of the poses has a group of its own, so that they do not fight for one transform. */
.sway,
.wiggle,
.stretch {
  transform-box: view-box;
  transform-origin: 48px 84px;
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
.grump path,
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
.grump,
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

/*
 * Idle life: four slow moves, each in its own group, each a few percent of a
 * long period (primes, so that they seldom coincide). It runs only in idle,
 * while the runtime keeps "life" on, and never during a pose, a pause or
 * reduced motion.
 */
svg[data-state="idle"][data-modifiers~="life"]:not([data-modifiers~="paused"]):not([data-modifiers~="reduced"]):not([data-move]) .glance {
  animation: ball-glance 29s ease-in-out calc(var(--life-a, 0) * 1s) infinite;
}
svg[data-state="idle"][data-modifiers~="life"]:not([data-modifiers~="paused"]):not([data-modifiers~="reduced"]):not([data-move]) .sway {
  animation: ball-sway 43s ease-in-out calc(var(--life-b, 0) * 1s) infinite;
}
svg[data-state="idle"][data-modifiers~="life"]:not([data-modifiers~="paused"]):not([data-modifiers~="reduced"]):not([data-move]) .stretch {
  animation: ball-stretch-life 67s ease-in-out calc((var(--life-a, 0) + 17) * 1s) infinite;
}
svg[data-state="idle"][data-modifiers~="life"]:not([data-modifiers~="paused"]):not([data-modifiers~="reduced"]):not([data-move]) .wiggle {
  animation: ball-wiggle 97s ease-in-out calc((var(--life-b, 0) + 31) * 1s) infinite;
}

/* Poses: short, one run, back to the starting place. */
svg[data-move="yawn"] .eye { animation: ball-yawn-eyes 1.5s ease-in-out 1; }
svg[data-move="yawn"] .stretch { animation: ball-yawn-body 1.5s ease-in-out 1; }
svg[data-move="stretch"] .stretch { animation: ball-stretch-pose 1.4s ease-in-out 1; }
svg[data-move="squint"] .eye { animation: ball-squint-eyes 0.9s ease-in-out 1; }
svg[data-move="squint"] .grump { animation: ball-grump 0.9s ease-in-out 1; }
svg[data-move="huff"] .squash { animation: ball-huff 0.9s ease-out 1; }
svg[data-move="huff"] .grump { animation: ball-grump 0.9s ease-in-out 1; }
svg[data-move="nod"] .wiggle { animation: ball-nod 0.9s ease-in-out 1; }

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
@keyframes ball-glance {
  0%, 95%, 100% { transform: translateX(0); }
  96.5% { transform: translateX(-3.5px); }
  98.5% { transform: translateX(3.5px); }
}
@keyframes ball-sway {
  0%, 95%, 100% { transform: rotate(0); }
  96.7% { transform: rotate(-2.2deg); }
  98.3% { transform: rotate(2.2deg); }
}
@keyframes ball-stretch-life {
  0%, 96%, 100% { transform: scale(1, 1); }
  98% { transform: scale(0.96, 1.1); }
}
@keyframes ball-wiggle {
  0%, 98%, 100% { transform: rotate(0); }
  98.4% { transform: rotate(-3deg); }
  98.8% { transform: rotate(3deg); }
  99.2% { transform: rotate(-2deg); }
  99.6% { transform: rotate(1deg); }
}
@keyframes ball-yawn-eyes {
  0%, 100% { transform: scaleY(1); }
  25%, 75% { transform: scaleY(0.3); }
}
@keyframes ball-yawn-body {
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(0.97, 1.07); }
}
@keyframes ball-stretch-pose {
  0%, 100% { transform: scale(1, 1); }
  40%, 60% { transform: scale(0.94, 1.14); }
}
@keyframes ball-squint-eyes {
  0%, 100% { transform: scaleY(1); }
  25%, 75% { transform: scaleY(0.5); }
}
@keyframes ball-grump {
  0%, 100% { opacity: 0; }
  25%, 75% { opacity: 1; }
}
@keyframes ball-huff {
  0%, 100% { transform: scale(1, 1); }
  35% { transform: scale(1.05, 0.93); }
}
@keyframes ball-nod {
  0%, 50%, 100% { transform: translateY(0); }
  25% { transform: translateY(4px); }
  75% { transform: translateY(3px); }
}
`, ge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <defs>
    <clipPath id="ball-clip">
      <circle cx="48" cy="50" r="34"/>
    </clipPath>
  </defs>
  <ellipse class="ground" cx="48" cy="89" rx="24" ry="4"/>
  <circle class="halo" cx="48" cy="48" r="45"/>
  <g class="mover">
    <g class="sway">
      <g class="wiggle">
        <g class="stretch">
          <g class="squash">
            <circle class="body" cx="48" cy="50" r="34"/>
            <circle class="sheen" cx="36" cy="37" r="27" clip-path="url(#ball-clip)"/>
            <path class="shine" d="M24 42a25 25 0 0 1 12-15"/>
            <g class="glance">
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
            <g class="grump">
              <path d="M29 36l15 4"/>
              <path d="M67 36l-15 4"/>
            </g>
            <g class="glasses">
              <circle cx="37" cy="51" r="11.5"/>
              <circle cx="59" cy="51" r="11.5"/>
              <path d="M48.5 50.5h-1"/>
            </g>
          </g>
        </g>
      </g>
    </g>
  </g>
  <path class="mark mark-z" d="M70 16h10l-10 12h10"/>
  <path class="mark mark-q" d="M72 20c0-7 12-7 12 0c0 5-6 5-6 11M78 38v.1"/>
  <path class="mark mark-drop" d="M80 14c-5 7-6 10-6 12a6 6 0 0 0 12 0c0-2-1-5-6-12z"/>
  <path class="mark mark-check" d="M68 24l7 7l13-15"/>
  <path class="mark mark-bang" d="M80 12v15M80 35v.1"/>
</svg>
`, be = 1, ye = "ball", ve = { en: "Ball", ru: "Шарик" }, ke = "0.1.0", we = "Denis Skripchenko", Ae = "MIT", xe = "svg", Me = { image: "ball.svg", styles: "ball.css" }, Se = { width: 96, height: 96 }, qe = { x: 0.5, y: 0.2 }, Ee = { group: "eyes", radius: 3 }, Te = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, Ce = { yawn: { duration: 1500 }, stretch: { duration: 1400 }, squint: { duration: 900 }, huff: { duration: 900 }, nod: { duration: 900 } }, Oe = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, Le = {
  schema: be,
  id: ye,
  name: ve,
  version: ke,
  author: we,
  license: Ae,
  renderer: xe,
  files: Me,
  size: Se,
  anchor: qe,
  look: Ee,
  states: Te,
  moves: Ce,
  variables: Oe
}, Pe = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, Ie = {
  manifest: Le,
  svg: ge,
  css: pe
};
function Ue(i, e) {
  if (e.states[i] !== void 0) return i;
  for (const t of Pe[i] ?? ["idle"])
    if (e.states[t] !== void 0) return t;
  return null;
}
function _e(i, e) {
  return (e.dark ? i.variables?.dark : i.variables?.light) ?? {};
}
const De = 2e3, Ne = 150;
class ze {
  capabilities = { look: !0 };
  svg = null;
  pack = null;
  current = null;
  moveTimer = null;
  mount(e, t) {
    const n = new DOMParser().parseFromString(t.svg, "image/svg+xml"), s = n.documentElement;
    if (s.localName !== "svg" || n.querySelector("parsererror") !== null)
      throw new Error(`The pack "${t.manifest.id}" has no readable SVG`);
    const a = document.importNode(s, !0);
    a.setAttribute("aria-hidden", "true"), a.setAttribute("focusable", "false"), e.replaceChildren(a), a.addEventListener("animationend", () => this.endMove()), this.svg = a, this.pack = t, this.current = null;
  }
  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(e) {
    if (this.svg === null || this.pack === null) return;
    const t = Ue(e, this.pack.manifest);
    t === null || t === this.current || (this.current = t, this.endMove(), this.svg.setAttribute("data-state", t));
  }
  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(e) {
    const t = this.pack?.manifest.moves?.[e]?.duration;
    this.svg === null || typeof t != "number" || !(t > 0) || (this.endMove(), this.svg.setAttribute("data-move", e), this.moveTimer = setTimeout(() => this.endMove(), Math.min(t, De) + Ne));
  }
  endMove() {
    this.moveTimer !== null && clearTimeout(this.moveTimer), this.moveTimer = null, this.svg?.removeAttribute("data-move");
  }
  setModifiers(e) {
    if (this.svg === null || this.pack === null) return;
    const t = Object.keys(e).filter((n) => e[n]).sort();
    this.svg.setAttribute("data-modifiers", t.join(" ")), (e.paused || e.reduced) && this.endMove();
    for (const [n, s] of Object.entries(_e(this.pack.manifest, e)))
      this.svg.style.setProperty(n, s);
  }
  /** The offsets, in seconds, that put this person's idle life out of step with everybody else's (the pack uses them as animation delays). */
  setLifeOffsets(e, t) {
    this.svg !== null && (this.svg.style.setProperty("--life-a", e.toFixed(1)), this.svg.style.setProperty("--life-b", t.toFixed(1)));
  }
  /** The direction of the gaze, -1..1 on both axes. */
  look(e, t) {
    this.svg === null || this.pack?.manifest.look === void 0 || (this.svg.style.setProperty("--look-x", e.toFixed(2)), this.svg.style.setProperty("--look-y", t.toFixed(2)));
  }
  destroy() {
    this.endMove(), this.svg?.remove(), this.svg = null, this.pack = null, this.current = null;
  }
}
const R = "admin-mascot", Fe = 1500, Re = 3;
function We(i, e) {
  if ("adoptedStyleSheets" in i && typeof CSSStyleSheet < "u" && "replaceSync" in CSSStyleSheet.prototype) {
    i.adoptedStyleSheets = e.map((t) => {
      const n = new CSSStyleSheet();
      return n.replaceSync(t), n;
    });
    return;
  }
  for (const t of e) {
    const n = document.createElement("style");
    n.textContent = t, i.append(n);
  }
}
class je extends HTMLElement {
  /** Called when the person picks a menu item. */
  onAction = null;
  /** Called with the id of a project item of the "event" kind. */
  onSelect = null;
  /** Called when one of the element's own handlers throws; without it the error goes on to the page. */
  onError = null;
  /** Called once for a series of three clicks on the character; only while the series is counted (setPoke). */
  onPoke = null;
  #t = new ze();
  #i = null;
  #n = null;
  #a = null;
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #e = null;
  #r = null;
  #s = [];
  #o = !1;
  #l = null;
  #d = null;
  #S = null;
  #v = null;
  #k = null;
  #w = null;
  #p = null;
  #m = null;
  #f = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(e) {
    const t = this.shadowRoot;
    t.replaceChildren(), We(t, [fe, e.pack.css]), this.setAttribute("data-testid", "mascot"), this.setAttribute("data-corner", e.corner), this.setAttribute("data-size", e.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("data-testid", "mascot-bubble");
    const a = document.createElement("span");
    a.setAttribute("role", "status"), a.setAttribute("aria-live", "polite"), a.setAttribute("data-testid", "mascot-bubble-notice");
    const r = document.createElement("span");
    r.setAttribute("aria-hidden", "true"), r.setAttribute("data-testid", "mascot-bubble-chatter"), s.append(a, r);
    const u = document.createElement("button");
    u.type = "button", u.className = "trigger", u.setAttribute("data-testid", "mascot-menu-button"), u.setAttribute("aria-haspopup", "menu"), u.setAttribute("aria-expanded", "false"), u.setAttribute("aria-label", e.labels.open), u.addEventListener("click", this.#c((g) => this.#M(g)));
    const d = document.createElement("div");
    d.className = "character", d.setAttribute("data-testid", "mascot-character"), u.append(d);
    const c = document.createElement("div");
    c.className = "menu", c.setAttribute("role", "menu"), c.setAttribute("data-testid", "mascot-menu"), c.hidden = !0, c.addEventListener("keydown", this.#c((g) => this.#q(g)));
    const o = this.#g(e.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), f = this.#g(e.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), m = this.#g(e.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), y = this.#g(e.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), b = document.createElement("a");
    b.className = "item", b.setAttribute("role", "menuitem"), b.setAttribute("data-testid", "mascot-menu-settings"), b.textContent = e.labels.settings, b.addEventListener("click", this.#c(() => this.closeMenu()));
    const v = this.#g(e.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    c.append(o, f, m, y, b, v);
    const p = document.createElement("button");
    p.type = "button", p.className = "restore", p.hidden = !0, p.setAttribute("data-testid", "mascot-restore"), p.setAttribute("aria-label", e.labels.show), p.addEventListener("click", this.#c(() => this.onAction?.("show"))), n.append(s, u, c, p), t.append(n), this.#i = u, this.#n = d, this.#a = s, this.#e = a, this.#r = r, this.#l = c, this.#d = p, this.#S = o, this.#v = f, this.#k = m, this.#w = y, this.#p = b, this.#t.mount(d, e.pack), this.setPrefs(e.prefs), this.setCapabilities(e.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(e.items ?? []), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
  }
  render(e, t) {
    this.setAttribute("data-state", e);
    const n = Object.keys(t).filter((s) => t[s]).sort();
    this.setAttribute("data-modifiers", n.join(" ")), this.#t.play(e), this.#t.setModifiers(t);
  }
  setCorner(e) {
    this.setAttribute("data-corner", e);
  }
  setSize(e) {
    this.setAttribute("data-size", e);
  }
  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(e) {
    if (this.#v !== null && (this.#v.hidden = !e.quiet), this.#k !== null && (this.#k.hidden = !e.dnd), this.#w !== null && (this.#w.hidden = !e.dnd), this.#p !== null) {
      const t = e.settingsHref;
      this.#p.hidden = t === null, t === null ? this.#p.removeAttribute("href") : this.#p.href = t;
    }
  }
  /** Moves the character up by this many pixels, away from what stands over its place (toasts, the bar of unsaved changes). */
  setLift(e) {
    this.style.setProperty("--mascot-lift", `${e}px`);
  }
  /** The place the character takes with no lift, or null while it is not drawn. */
  naturalBox() {
    if (!(this.getAttribute("data-corner") ?? "").startsWith("bottom")) return null;
    const e = this.getBoundingClientRect();
    if (e.width === 0 && e.height === 0) return null;
    const t = Number.parseFloat(getComputedStyle(this).getPropertyValue("--mascot-gap")) || 16, n = document.documentElement.clientHeight - t;
    return { left: e.left, right: e.right, top: n - e.height, bottom: n };
  }
  look(e, t) {
    this.#t.look(e, t);
  }
  /** A short pose of the character; the pack skips one it does not draw. */
  move(e) {
    this.#t.move(e);
  }
  /** Puts this person's idle life out of step with everybody else's. */
  setLifeOffsets(e, t) {
    this.#t.setLifeOffsets(e, t);
  }
  /**
   * Whether a series of three clicks is counted and told to `onPoke`. With it
   * off a click only opens and closes the menu, as in the first release.
   */
  setPoke(e) {
    this.#o = e, e || (this.#s = []);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const e = this.#n?.getBoundingClientRect();
    return e === void 0 || e.width === 0 && e.height === 0 ? null : { x: e.left + e.width / 2, y: e.top + e.height / 2 };
  }
  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(e) {
    const t = this.#l;
    if (t === null) return;
    for (const s of Array.from(t.querySelectorAll("[data-custom]"))) s.remove();
    if (e.length === 0) return;
    const n = document.createElement("div");
    n.className = "separator", n.setAttribute("role", "separator"), n.setAttribute("data-custom", ""), n.setAttribute("data-testid", "mascot-menu-separator"), t.prepend(...e.map((s) => this.#b(s)), n);
  }
  setPrefs(e) {
    this.#S?.setAttribute("aria-checked", String(e.paused)), this.#v?.setAttribute("aria-checked", String(e.quiet)), this.toggleAttribute("data-hidden", e.hidden), this.#i !== null && (this.#i.hidden = e.hidden), this.#d !== null && (this.#d.hidden = !e.hidden), e.hidden && (this.closeMenu(), this.#A());
  }
  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(e, t = 4500, n = !1) {
    this.#a === null || this.#e === null || this.#r === null || this.hasAttribute("data-hidden") || (this.#m !== null && clearTimeout(this.#m), this.#e.textContent = n ? "" : e, this.#r.textContent = n ? e : "", this.#a.toggleAttribute("data-decorative", n), this.#a.setAttribute("data-visible", ""), this.#m = setTimeout(() => this.#A(), t));
  }
  closeMenu(e = !1) {
    this.#l === null || this.#l.hidden || (this.#l.hidden = !0, this.#i?.setAttribute("aria-expanded", "false"), this.#f !== null && document.removeEventListener("pointerdown", this.#f, !0), this.#f = null, e && this.#i?.focus());
  }
  destroy() {
    this.closeMenu(), this.#A(), this.#t.destroy(), this.remove();
  }
  #c(e) {
    return (...t) => {
      try {
        e(...t);
      } catch (n) {
        if (this.onError === null) throw n;
        this.onError(n);
      }
    };
  }
  #g(e, t, n, s) {
    const a = document.createElement("button");
    return a.type = "button", a.className = "item", a.setAttribute("role", n), a.setAttribute("data-testid", t), a.textContent = e, a.addEventListener(
      "click",
      this.#c(() => {
        this.onAction?.(s), (s === "hide" || s === "dnd-hour" || s === "dnd-day") && this.closeMenu();
      })
    ), a;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #b(e) {
    const t = document.createElement(e.href !== null ? "a" : "button");
    return t.className = "item", t.setAttribute("role", "menuitem"), t.setAttribute("data-custom", ""), t.setAttribute("data-testid", `mascot-menu-item-${e.id}`), t.textContent = e.label, t instanceof HTMLAnchorElement && e.href !== null ? (t.href = e.href, e.newTab && (t.target = "_blank", t.rel = "noopener noreferrer"), t.addEventListener("click", this.#c(() => this.closeMenu(e.newTab)))) : t instanceof HTMLButtonElement && (t.type = "button", t.addEventListener(
      "click",
      this.#c(() => {
        this.closeMenu(!0), this.onSelect?.(e.id);
      })
    )), t;
  }
  #y() {
    return Array.from(this.#l?.querySelectorAll(".item") ?? []).filter((e) => !e.hidden);
  }
  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #M(e) {
    if (this.#o && e.detail > 0) {
      const t = Date.now();
      if (this.#s = [...this.#s.filter((n) => t - n <= Fe), t], this.#s.length >= Re) {
        this.#s = [], this.closeMenu(), this.onPoke?.();
        return;
      }
    }
    this.#T();
  }
  #T() {
    if (this.#l !== null) {
      if (!this.#l.hidden) {
        this.closeMenu();
        return;
      }
      this.#A(), this.#l.hidden = !1, this.#i?.setAttribute("aria-expanded", "true"), this.#y()[0]?.focus(), this.#f = this.#c((e) => {
        e.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#f, !0);
    }
  }
  #q(e) {
    const t = this.#y(), n = this.shadowRoot?.activeElement, s = t.indexOf(n);
    e.key === "Escape" ? (e.preventDefault(), this.closeMenu(!0)) : e.key === "ArrowDown" ? (e.preventDefault(), t[(s + 1) % t.length]?.focus()) : e.key === "ArrowUp" ? (e.preventDefault(), t[(s - 1 + t.length) % t.length]?.focus()) : e.key === "Home" ? (e.preventDefault(), t[0]?.focus()) : e.key === "End" ? (e.preventDefault(), t[t.length - 1]?.focus()) : e.key === " " && n instanceof HTMLAnchorElement ? (e.preventDefault(), n.click()) : e.key === "Tab" && this.closeMenu();
  }
  #A() {
    this.#m !== null && clearTimeout(this.#m), this.#m = null, this.#a?.removeAttribute("data-visible");
  }
}
function He() {
  customElements.get(R) === void 0 && customElements.define(R, je);
}
const Ye = {
  welcome: ["Hello, :name", "Welcome back, :name", "Good to see you, :name"],
  "long-wait": ["Still working on it", "One moment more", "Hang on, it is still running"],
  error: "Something went wrong",
  danger: "Check once more before you confirm",
  "hint.search": "Press :key to search. Click me for the menu",
  "grumble.wait": ["The server is thinking. So am I.", "This one is slow.", "I will wait with you.", "Waiting is not my best skill."],
  "grumble.wait-long": ["This is a long one.", "Still here. Not going anywhere.", "I would make tea, but I am a ball."],
  "grumble.relief": ["There it is.", "Worth the wait. Probably.", "Done. I can breathe again."],
  "grumble.wake": ["Five more minutes...", "I was not asleep. Resting my eyes.", "Oh, you are back.", "Morning. Or whatever time it is."],
  "grumble.poke.1": ["Hey, that tickles.", "Yes? I am here."],
  "grumble.poke.2": ["Okay, okay, I am awake.", "I felt that."],
  "grumble.poke.3": ["There is a menu for that.", "Try the menu. It is nicer."],
  "grumble.quiet": ["Quiet mode. Not a word.", "Understood. Silence."],
  "menu.open": "Mascot menu",
  "menu.pause": "Pause animation",
  "menu.quiet": "Quiet mode",
  "menu.dnd-hour": "Do not disturb for an hour",
  "menu.dnd-day": "Do not disturb until the end of the day",
  "menu.settings": "Settings",
  "menu.hide": "Hide",
  "menu.show": "Show the mascot"
};
function Be(i) {
  return typeof i == "string" ? [i] : i;
}
class Ke {
  constructor(e, t, n = Math.random) {
    this.books = e, this.locale = t, this.random = n;
  }
  books;
  locale;
  random;
  #t = /* @__PURE__ */ new Map();
  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(e) {
    this.books = e;
  }
  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(e) {
    const t = this.locale(), n = t.split(/[-_]/)[0] ?? t;
    return this.books[t]?.[e] !== void 0 || this.books[n]?.[e] !== void 0;
  }
  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(e, t = {}, n = !0) {
    const s = Be(this.#i(e)), a = n ? this.#n(e, s.length) : 0;
    return (s[a] ?? s[0] ?? "").replace(/:([a-z]+)/g, (u, d) => t[d] ?? u);
  }
  #i(e) {
    const t = this.locale(), n = t.split(/[-_]/)[0] ?? t;
    return this.books[t]?.[e] ?? this.books[n]?.[e] ?? this.books.en?.[e] ?? Ye[e];
  }
  #n(e, t) {
    if (t <= 1) return 0;
    const n = this.#t.get(e), s = n !== void 0 && n < t, a = s ? t - 1 : t;
    let r = Math.min(a - 1, Math.max(0, Math.floor(this.random() * a)));
    return s && r >= n && (r += 1), this.#t.set(e, r), r;
  }
}
const X = "admin-mascot:prefs:v1", $ = "admin-mascot:welcome-at:v1", W = { quiet: null, paused: null, hidden: null, seen: [] };
function I() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function D(i) {
  return typeof i == "boolean" ? i : null;
}
function Xe() {
  try {
    const i = JSON.parse(I()?.getItem(X) ?? "null");
    if (typeof i != "object" || i === null) return { ...W };
    const e = i;
    return {
      quiet: D(e.quiet),
      paused: D(e.paused),
      hidden: D(e.hidden),
      seen: Array.isArray(e.seen) ? e.seen.filter((t) => typeof t == "string") : []
    };
  } catch {
    return { ...W };
  }
}
function $e(i) {
  try {
    I()?.setItem(X, JSON.stringify(i));
  } catch {
  }
}
function Qe() {
  try {
    const i = Number(I()?.getItem($));
    return Number.isFinite(i) && i > 0 ? i : null;
  } catch {
    return null;
  }
}
function Ve(i) {
  try {
    I()?.setItem($, String(i));
  } catch {
  }
}
function Ge(i, e = !1) {
  return {
    enabled: i.enabled !== !1,
    quiet: typeof i.quiet == "boolean" ? i.quiet : e,
    paused: i.paused === !0,
    seen: Array.isArray(i.seen) ? i.seen.filter((t) => typeof t == "string") : []
  };
}
class Je {
  #t;
  #i;
  #n;
  #a;
  #e;
  #r;
  #s;
  #o = Promise.resolve();
  constructor(e) {
    this.#t = e.api, this.#i = e.server, this.#n = e.quietForced, this.#a = e.locked, this.#e = { ...e.local, seen: [...e.local.seen] }, this.#r = e.onChange, this.#s = e.save ?? $e;
  }
  view() {
    return {
      quiet: this.#n || (this.canQuiet ? this.#e.quiet ?? this.#i.quiet : this.#i.quiet),
      paused: this.#e.paused ?? this.#i.paused,
      hidden: this.#e.hidden ?? !this.#i.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#n && !this.#a;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#t !== null;
  }
  isSeen(e) {
    return this.#i.seen.includes(e) || this.#e.seen.includes(e);
  }
  /** The settings as the server holds them now, after the person saved them on the screen. */
  reload(e) {
    this.#t = e.api, this.#i = e.server, this.#n = e.quietForced, this.#a = e.locked, this.#r(this.view());
  }
  toggle(e) {
    e === "quiet" && !this.canQuiet || this.#l(e, !this.view()[e]);
  }
  setHidden(e) {
    this.#l("hidden", e);
  }
  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(e) {
    this.isSeen(e) || (this.#e.seen = [...this.#e.seen, e], this.#s(this.#e), this.#t !== null && this.#d({ seen: [e] }, null));
  }
  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(e) {
    return this.#t === null ? Promise.resolve() : this.#d({ dnd_until: e }, null);
  }
  /** Resolves when every write sent so far has been answered. */
  settled() {
    return this.#o;
  }
  #l(e, t) {
    if (this.#e[e] = t, this.#r(this.view()), this.#t === null) {
      this.#s(this.#e);
      return;
    }
    const n = e === "hidden" ? { enabled: !t } : { [e]: t };
    this.#d(n, { key: e, value: t });
  }
  #d(e, t) {
    const n = this.#t;
    return this.#o = this.#o.then(async () => {
      const s = n === null ? null : await n.put(e);
      if (s === null) {
        this.#s(this.#e);
        return;
      }
      this.#i = Ge(s, this.#i.quiet), t !== null && this.#e[t.key] === t.value && (this.#e[t.key] = null, this.#s(this.#e));
      const a = this.#e.seen.filter((r) => !this.#i.seen.includes(r));
      a.length !== this.#e.seen.length && (this.#e.seen = a, this.#s(this.#e)), this.#r(this.view());
    }), this.#o;
  }
}
function Ze(i) {
  for (const e of document.cookie.split("; ")) {
    const t = e.indexOf("=");
    if (t > 0 && e.slice(0, t) === i) return e.slice(t + 1);
  }
  return null;
}
function et() {
  const i = Ze("XSRF-TOKEN");
  if (i !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(i) };
    } catch {
      return {};
    }
  const e = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return e ? { "X-CSRF-TOKEN": e } : {};
}
class tt {
  constructor(e, t) {
    this.url = e, this.locale = t;
  }
  url;
  locale;
  get() {
    return this.#t("GET");
  }
  put(e) {
    return this.#t("PUT", e);
  }
  async #t(e, t) {
    try {
      const n = await fetch(this.url, {
        method: e,
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Admin-Locale": this.locale(),
          ...t === void 0 ? {} : { "Content-Type": "application/json", ...et() }
        },
        ...t === void 0 ? {} : { body: JSON.stringify(t) }
      });
      if (!n.ok) return null;
      const s = await n.json(), a = typeof s == "object" && s !== null ? s.payload : null, r = typeof a == "object" && a !== null ? a.prefs : null;
      return typeof r == "object" && r !== null && !Array.isArray(r) ? r : null;
    } catch {
      return null;
    }
  }
}
function st(i, e, t) {
  return i.height <= 0 || i.right <= e.left || i.left >= e.right || i.top + i.height <= e.top ? 0 : Math.max(0, Math.ceil(e.bottom - (i.top - t)));
}
function nt(i, e, t) {
  return i.reduce((n, s) => Math.max(n, st(s, e, t)), 0);
}
const j = "(prefers-reduced-motion: reduce)", it = 1e3, at = ".uid-toast-list", rt = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', ot = 8, lt = 120, ct = 3600 * 1e3, H = 60, ut = /* @__PURE__ */ new Set([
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
function Y(i) {
  return { enabled: i.enabled, quiet: i.quiet, paused: i.paused, seen: i.seen };
}
function B(i, e) {
  return i.api === null ? null : new tt(i.api, () => e.locale);
}
function ht() {
  const i = navigator, e = i.userAgentData?.platform ?? i.platform ?? "";
  return /mac|iphone|ipad/i.test(e) ? "⌘K" : "Ctrl+K";
}
class dt {
  #t;
  #i;
  #n;
  #a;
  #e;
  #r;
  #s = null;
  #o = null;
  #l = 0;
  #d = 0;
  #S = null;
  #v = null;
  #k = [];
  #w = null;
  #p = null;
  #m = null;
  #f = null;
  #c = null;
  #g = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #b = 0;
  #y = null;
  #M = !1;
  #T = !1;
  #q;
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #A = !0;
  constructor(e, t, n, s = Math.random) {
    this.#t = e, this.#i = n, this.#n = t, this.#q = s, this.#a = new Ke(t.phrases, () => e.locale, s), this.#e = new Je({
      api: B(t, e),
      server: Y(t),
      quietForced: t.quietForced,
      locked: t.locked,
      local: Xe(),
      onChange: (r) => this.#u(() => this.#Q(r))()
    });
    const a = this.#e.view();
    this.#r = J({
      now: Date.now(),
      authenticated: e.session.authenticated,
      lastWelcomeAt: Qe(),
      quiet: a.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#e.isSeen("search"),
      hidden: document.hidden,
      modifiers: {
        dark: e.theme === "dark",
        disguise: e.session.impersonating || e.session.rolePreview,
        reduced: window.matchMedia(j).matches,
        paused: a.paused || document.hidden
      }
    });
  }
  start() {
    this.#N(), this.#F(), this.#h({ type: "tick" }), this.#v = this.#t.events.onAny(
      this.#u((s, a) => {
        ut.has(s) && this.#h({ type: "event", name: s, payload: a });
      })
    ), this.#t.page !== null && this.#h({ type: "event", name: "page:enter", payload: { kind: this.#t.page } }), this.#x(window, "online", () => this.#h({ type: "online", online: !0 })), this.#x(window, "offline", () => this.#h({ type: "online", online: !1 })), this.#x(document, "visibilitychange", () => this.#z());
    const e = window.matchMedia(j), t = this.#u(() => this.#h({ type: "modifier", name: "reduced", on: e.matches }));
    e.addEventListener("change", t), this.#k.push(() => e.removeEventListener("change", t));
    const n = { passive: !0, capture: !0 };
    this.#x(window, "pointermove", (s) => {
      this.#_(), this.#V(s);
    }, n), this.#x(window, "pointerdown", () => this.#_(), n), this.#x(window, "keydown", () => this.#_(), n), this.#j();
  }
  stop() {
    if (!this.#M) {
      this.#M = !0, this.#v?.(), this.#v = null, this.#p?.disconnect(), this.#p = null, this.#w = null, this.#f?.disconnect(), this.#f = null, this.#m = null, this.#c !== null && clearTimeout(this.#c), this.#c = null, cancelAnimationFrame(this.#g), this.#y !== null && clearTimeout(this.#y), this.#y = null, this.#o !== null && clearTimeout(this.#o), this.#o = null, cancelAnimationFrame(this.#d);
      for (const e of this.#k.splice(0)) e();
      this.#R();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(e, t = !1) {
    if (this.#M) return;
    t && (this.#b = 0);
    const n = K(e);
    this.#n = n, this.#a.setBooks(n.phrases), this.#N(), this.#A = t;
    try {
      this.#e.reload({ api: B(n, this.#t), server: Y(n), quietForced: n.quietForced, locked: n.locked });
    } finally {
      this.#A = !0;
    }
    const s = this.#s;
    s !== null && (s.setCorner(n.corner), s.setSize(n.size), s.setCapabilities(this.#C()), s.setItems(this.#P()), s.setPoke(this.#D()), s.hidden = !this.#O()), this.#h({ type: "tick" });
  }
  crash(e) {
    if (this.#T) return;
    this.#T = !0;
    try {
      this.stop();
    } catch {
    }
    const t = e instanceof Error ? e.message : String(e);
    this.#t.warn(`The mascot stopped after an error: ${t}`), this.#i.crashed();
  }
  /** Every callback the runtime hands out goes through here, so that one failure ends the mascot and not the page. */
  #u(e) {
    return (...t) => {
      try {
        e(...t);
      } catch (n) {
        this.crash(n);
      }
    };
  }
  #x(e, t, n, s) {
    const a = this.#u(n);
    e.addEventListener(t, a, s), this.#k.push(() => e.removeEventListener(t, a, s));
  }
  #F() {
    if (this.#s !== null) return;
    He();
    const e = document.createElement("admin-mascot");
    e.onAction = this.#u((t) => this.#K(t)), e.onSelect = this.#u((t) => this.#B(t)), e.onError = (t) => this.crash(t), e.onPoke = this.#u(() => this.#h({ type: "poke" })), e.hidden = !this.#O(), document.body.append(e), e.mount({
      pack: Ie,
      corner: this.#n.corner,
      size: this.#n.size,
      prefs: this.#U(),
      capabilities: this.#C(),
      items: this.#P(),
      labels: {
        open: this.#a.get("menu.open"),
        pause: this.#a.get("menu.pause"),
        quiet: this.#a.get("menu.quiet"),
        dndHour: this.#a.get("menu.dnd-hour"),
        dndDay: this.#a.get("menu.dnd-day"),
        settings: this.#a.get("menu.settings"),
        hide: this.#a.get("menu.hide"),
        show: this.#a.get("menu.show")
      }
    }), this.#s = e, e.setLifeOffsets(this.#q() * H, this.#q() * H), e.setPoke(this.#D()), e.render(this.#r.state, this.#r.modifiers);
  }
  #R() {
    this.#s?.destroy(), this.#s = null;
  }
  #O() {
    return this.#n.showOnLogin || this.#t.page !== null && this.#t.page !== "login";
  }
  #h(e) {
    if (this.#M) return;
    const t = this.#r, n = Z(t, e, Date.now(), this.#Y());
    this.#r = n.state, e.type === "event" && e.name === "auth:change" && !n.state.authenticated && (this.#n = { ...this.#n, menu: { items: [], dropped: 0 }, api: null, screen: null }), this.#s !== null && (e.type === "event" && e.name === "page:enter" && (this.#s.hidden = !this.#O()), e.type === "event" && e.name === "auth:change" && (this.#s.setItems(this.#P()), this.#s.setCapabilities(this.#C())), (n.state.state !== t.state || !ft(n.state, t)) && this.#s.render(n.state.state, n.state.modifiers)), e.type === "event" && e.name === "toast" && this.#W();
    for (const s of n.effects) this.#H(s);
    this.#o !== null && clearTimeout(this.#o), this.#o = null, n.wakeAt !== null && (this.#o = setTimeout(
      this.#u(() => this.#h({ type: "tick" })),
      Math.max(0, n.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #W() {
    if (typeof ResizeObserver > "u") return;
    const e = document.querySelector(at);
    e === null || e === this.#w || (this.#p?.disconnect(), this.#w = e, this.#p = new ResizeObserver(this.#u(() => this.#E())), this.#p.observe(e), this.#E());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #j() {
    if (typeof MutationObserver > "u") return;
    const e = this.#u(() => {
      this.#c = null;
      const a = document.querySelector(rt);
      a !== this.#m && (this.#f?.disconnect(), this.#f = null, this.#m = a, a !== null && typeof ResizeObserver < "u" && (this.#f = new ResizeObserver(this.#u(() => this.#E())), this.#f.observe(a))), this.#E();
    }), t = () => {
      this.#c === null && (this.#c = setTimeout(e, lt));
    }, n = new MutationObserver(this.#u(t));
    n.observe(document.body, { childList: !0, subtree: !0 }), this.#k.push(() => n.disconnect());
    const s = () => {
      this.#m === null || this.#g !== 0 || (this.#g = requestAnimationFrame(this.#u(() => {
        this.#g = 0, this.#E();
      })));
    };
    this.#x(window, "scroll", s, { passive: !0, capture: !0 }), this.#x(window, "resize", s, { passive: !0 }), t();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #E() {
    const e = this.#s;
    if (e === null) return;
    const t = e.naturalBox(), n = [];
    for (const s of [this.#w, this.#m]) {
      if (s === null || !s.isConnected) continue;
      const a = s.getBoundingClientRect();
      n.push({ left: a.left, right: a.right, top: a.top, height: a.height });
    }
    e.setLift(t === null ? 0 : nt(n, t, ot));
  }
  #H(e) {
    if (e.type === "persist") {
      Ve(e.lastWelcomeAt);
      return;
    }
    if (e.type === "seen") {
      this.#e.markSeen(e.hint);
      return;
    }
    if (e.type === "move") {
      this.#s?.move(e.move);
      return;
    }
    const t = (this.#t.user?.name ?? "").trim().split(/\s+/)[0] ?? "", n = this.#a.get(e.phrase, { name: t, key: ht() }, this.#L() !== "plain");
    this.#s?.say(n, void 0, e.phrase.startsWith("grumble."));
  }
  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #L() {
    const e = this.#n.director.profile;
    return e === "lively" && !this.#a.native("grumble.wait") ? "calm" : e;
  }
  #Y() {
    return { ...this.#n.director, profile: this.#L() };
  }
  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #D() {
    return this.#L() === "lively" && !this.#n.director.disabled.includes("poke");
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #P() {
    return this.#r.authenticated ? le(this.#n.menu.items, this.#t.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #C() {
    const e = this.#r.authenticated && this.#e.remote, t = this.#n.screen, n = e && t !== null ? N(`${this.#t.base}/screens/${t}`, location.href) : null;
    return { quiet: this.#e.canQuiet, dnd: e, settingsHref: n };
  }
  #N() {
    this.#n.menu.dropped > 0 && this.#t.warn(`${this.#n.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #B(e) {
    window.dispatchEvent(new CustomEvent(se, { detail: { id: e } }));
  }
  #K(e) {
    e === "pause" ? this.#e.toggle("paused") : e === "quiet" ? this.#e.toggle("quiet") : e === "hide" ? this.#e.setHidden(!0) : e === "show" ? this.#X() : this.#$(e === "dnd-hour" ? Date.now() + ct : mt());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #X() {
    this.#b > 0 && (this.#b = 0, this.#e.suspendUntil(null), this.#I()), this.#e.view().hidden && this.#e.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #$(e) {
    this.#e.suspendUntil(e), this.#b = e, this.#I();
  }
  #I() {
    this.#y !== null && clearTimeout(this.#y), this.#y = null;
    const e = this.#b - Date.now();
    e > 0 ? this.#y = setTimeout(
      this.#u(() => {
        this.#b = 0, this.#I();
      }),
      e
    ) : this.#b = 0, this.#s?.setPrefs(this.#U());
  }
  #U(e = this.#e.view()) {
    return this.#b > 0 ? { ...e, hidden: !0 } : e;
  }
  #Q(e) {
    this.#M || (this.#s?.setPrefs(this.#U(e)), this.#s?.setCapabilities(this.#C()), this.#h({ type: "quiet", on: e.quiet, announce: this.#A && this.#e.canQuiet }), this.#z());
  }
  #z() {
    this.#h({ type: "hidden", on: document.hidden }), this.#h({ type: "modifier", name: "paused", on: this.#e.view().paused || document.hidden });
  }
  #_() {
    const e = Date.now();
    e - this.#l < it || (this.#l = e, this.#h({ type: "activity" }));
  }
  #V(e) {
    this.#S = { x: e.clientX, y: e.clientY }, !(this.#d !== 0 || this.#r.modifiers.reduced) && (this.#d = requestAnimationFrame(
      this.#u(() => {
        this.#d = 0;
        const t = this.#S, n = this.#s?.center() ?? null;
        if (t === null || n === null) return;
        const s = t.x - n.x, a = t.y - n.y, r = Math.hypot(s, a);
        if (r < 1) return this.#s?.look(0, 0);
        const u = Math.min(1, r / 160);
        this.#s?.look(s / r * u, a / r * u);
      })
    ));
  }
}
function mt() {
  const i = /* @__PURE__ */ new Date();
  return i.setHours(24, 0, 0, 0), i.getTime();
}
function ft(i, e) {
  return Object.keys(i.modifiers).every((n) => i.modifiers[n] === e.modifiers[n]);
}
function pt(i, e, t) {
  const n = new dt(i, K(e), t);
  try {
    n.start();
  } catch (s) {
    n.crash(s);
  }
  return { stop: () => n.stop(), apply: (s, a) => n.apply(s, a) };
}
export {
  pt as start
};
