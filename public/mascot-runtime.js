const re = ["plain", "calm", "lively"], H = /* @__PURE__ */ new Set(["privacy", "danger", "offline", "error", "blocked", "lost"]), L = {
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
}, oe = {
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
}, _ = {
  profile: "plain",
  character: oe,
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3,
  hintDelayMs: 6e3,
  disabled: []
};
function le(i) {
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
function ce(i, e, t, n = _) {
  const s = {
    ...i,
    modifiers: { ...i.modifiers },
    requests: { ...i.requests },
    cooldownUntil: { ...i.cooldownUntil }
  }, a = [];
  let r = null, l = !1, u = !1, h = !1;
  s.moment !== null && t >= s.moment.until && (s.moment = null);
  const o = (c) => n.disabled.includes(c), g = (c) => {
    s.quiet || t < s.cooldownUntil.speak || (s.cooldownUntil.speak = t + n.cooldownMs.speak, a.push({ type: "speak", phrase: c }));
  }, f = (c) => s.moment !== null && L[s.moment.kind] < L[c] ? !1 : (s.moment = { kind: c, until: t + n.momentMs[c] }, !0);
  switch (e.type) {
    case "activity": {
      const c = t - s.lastActivityAt - n.sleepMs;
      c >= 0 && (r = c), s.lastActivityAt = t, s.yawned = !1;
      break;
    }
    case "hidden":
      s.hidden = e.on;
      break;
    case "poke":
      l = !0;
      break;
    case "online":
      s.browserOffline = !e.online, e.online && (s.networkDown = !1);
      break;
    case "modifier":
      s.modifiers[e.name] = e.on;
      break;
    case "quiet":
      u = e.on && !s.quiet && e.announce === !0, s.quiet = e.on;
      break;
    case "tick":
      break;
    case "event": {
      const c = w(e, "page:enter");
      c !== null && (c.kind === "forbidden" && !o("blocked") && f("blocked"), c.kind === "notFound" && !o("lost") && f("lost"), s.authenticated && c.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = t + n.hintDelayMs), s.authenticated && !s.greeted && c.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || t - s.lastWelcomeAt >= n.welcomeEveryMs) && !o("welcome") && f("welcome") && (s.lastWelcomeAt = t, a.push({ type: "persist", lastWelcomeAt: t }), g("welcome"))));
      const q = w(e, "request:start");
      q !== null && (s.requests[q.id] = { at: t, background: q.background });
      const k = w(e, "request:end");
      if (k !== null) {
        const S = s.requests[k.id];
        delete s.requests[k.id], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1), k.ok ? (s.networkDown = !1, h = S?.background !== !0) : k.error === "network" ? s.networkDown = !0 : k.error === "server" && S?.background !== !0 && x();
      }
      const M = w(e, "toast");
      M?.level === "success" && !o("success") && t >= s.cooldownUntil.success && (s.cooldownUntil.success = t + n.cooldownMs.success, f("success")), M?.level === "error" && x(), w(e, "confirm:open")?.destructive === !0 && !s.danger && !o("danger") && (s.danger = !0, g("danger")), e.name === "confirm:close" && (s.danger = !1), e.name === "reveal:open" && (s.reveal = !0), e.name === "reveal:close" && (s.reveal = !1);
      const A = w(e, "field:focus");
      A !== null && (s.field = A.sensitive), e.name === "field:blur" && (s.field = !1), e.name === "search:open" && (s.search = !0), e.name === "search:close" && (s.search = !1), w(e, "search:results")?.empty === !0 && s.search && !o("shrug") && f("shrug");
      const m = w(e, "auth:change");
      m !== null && (s.authenticated = m.authenticated, m.authenticated || (s.greeted = !1), s.modifiers.disguise = m.impersonating || m.rolePreview);
      const C = w(e, "theme:change");
      C !== null && (s.modifiers.dark = C.theme === "dark");
      break;
    }
  }
  function x() {
    o("error") || t < s.cooldownUntil.error || (s.cooldownUntil.error = t + n.cooldownMs.error, f("error") && g("error"));
  }
  const p = t - s.lastActivityAt >= n.sleepMs, y = he(s), d = y === null ? 0 : t - y;
  let v = p ? "sleep" : "idle";
  const E = (c) => {
    L[c] < L[v] && (v = c);
  };
  return (s.field || s.reveal) && !o("privacy") && E("privacy"), s.danger && E("danger"), (s.browserOffline || s.networkDown) && !o("offline") && E("offline"), d >= n.longWaitMs && !o("long-wait") ? E("long-wait") : d >= n.thinkingMs && !o("thinking") && E("thinking"), s.search && !o("search") && E("search"), s.moment !== null && L[s.moment.kind] <= L[v] && (v = s.moment.kind), s.state = v, d >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, o("long-wait") || g("long-wait")), ae(), s.hintAt !== null && t >= s.hintAt && (s.hintAt = null, !s.quiet && !o("search") && (v === "idle" || v === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = t + n.cooldownMs.speak, a.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: a, wakeAt: ue(s, t, n, y) };
  function ae() {
    const c = n.character, q = H.has(v);
    (q || H.has(i.state)) && (s.silentUntil = t + c.silenceAfterMs);
    const k = !q && t >= s.silentUntil && !s.hidden, M = n.profile !== "plain" && k && !s.modifiers.paused && !s.modifiers.reduced, T = n.profile === "lively" && k;
    s.modifiers.life = M && !o("life");
    const A = (m) => {
      M && a.push({ type: "move", move: m });
    }, O = (m, C, S = !1) => {
      if (s.lines >= c.maxLines || s.quiet && !S) return !1;
      if (C) {
        if (t < s.cooldownUntil.speak) return !1;
        s.cooldownUntil.speak = t + n.cooldownMs.speak;
      }
      return s.lines += 1, a.push({ type: "speak", phrase: m }), !0;
    };
    if (M && !o("life") && !s.yawned && v === "idle") {
      const m = s.lastActivityAt + n.sleepMs;
      t >= m - c.yawnLeadMs && t < m && (s.yawned = !0, A("yawn"));
    }
    if (r !== null) {
      M && !o("life") && A("stretch");
      const m = r >= c.wakeAfterMs && t >= s.wakeNextAt;
      T && !o("grumble") && m && O("grumble.wake", !0) && (s.wakeNextAt = t + c.wakeEveryMs);
    }
    if (y === null)
      h && s.waitLines > 0 && T && !o("grumble") && O("grumble.relief", !0), s.waitLines > 0 && (s.waitCooldownUntil = t + c.waitCooldownMs), s.waitStep = 0, s.waitLines = 0;
    else if (T && !o("grumble")) {
      const m = (C, S) => {
        t >= s.waitCooldownUntil && O(C, !0) && (s.waitLines += 1, A(S));
      };
      s.waitStep < 2 && d >= c.waitStepsMs[1] ? (s.waitStep = 2, m("grumble.wait-long", "huff")) : s.waitStep < 1 && d >= c.waitStepsMs[0] && (s.waitStep = 1, m("grumble.wait", "squint"));
    }
    if (l && T && !o("poke") && t >= s.pokeQuietUntil) {
      const m = s.pokeStep > 0 && t - s.pokeAt <= c.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1;
      O(`grumble.poke.${m}`, !1) && (s.pokeAt = t, s.pokeStep = m, m === 3 && (s.pokeStep = 0, s.pokeQuietUntil = t + c.pokeQuietMs), A("huff"));
    }
    u && T && !o("grumble") && t >= s.quietLineNextAt && O("grumble.quiet", !1, !0) && (s.quietLineNextAt = t + c.quietEveryMs, A("nod"));
  }
}
function he(i) {
  let e = null;
  for (const t of Object.values(i.requests))
    t.background || (e === null || t.at < e) && (e = t.at);
  return e;
}
function ue(i, e, t, n) {
  const s = [];
  i.moment !== null && s.push(i.moment.until), n !== null && s.push(n + t.thinkingMs, n + t.longWaitMs), s.push(i.lastActivityAt + t.sleepMs), i.hintAt !== null && s.push(i.hintAt), t.profile !== "plain" && (i.yawned || s.push(i.lastActivityAt + t.sleepMs - t.character.yawnLeadMs), s.push(i.silentUntil)), t.profile === "lively" && n !== null && s.push(n + t.character.waitStepsMs[0], n + t.character.waitStepsMs[1]);
  const a = s.filter((r) => r > e);
  return a.length === 0 ? null : Math.min(...a);
}
const de = "admin-mascot:select", fe = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function N(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
const me = /[\s\\\x00-\x1f\x7f]/;
function W(i, e) {
  if (i === "" || me.test(i) || i.startsWith("//")) return null;
  try {
    const t = new URL(i, e);
    if (t.protocol !== "http:" && t.protocol !== "https:" || i.startsWith("/") && t.origin !== new URL(e).origin) return null;
  } catch {
    return null;
  }
  return i.startsWith("/") || /^https?:\/\//i.test(i) ? i : null;
}
function $(i, e = location.href) {
  return typeof i != "string" || !i.startsWith("/") ? null : W(i, e);
}
function pe(i, e) {
  const t = N(i), n = Array.isArray(t.items) ? t.items : [], s = [], a = /* @__PURE__ */ new Set();
  for (const l of n) {
    const u = N(l), h = u.id;
    if (typeof h != "string" || !fe.test(h) || a.has(h)) continue;
    const o = {};
    for (const [g, f] of Object.entries(N(u.label)))
      typeof f == "string" && f.trim() !== "" && (o[g] = f);
    if (Object.keys(o).length !== 0) {
      if (u.kind === "link") {
        const g = typeof u.url == "string" ? W(u.url, e) : null;
        if (g === null) continue;
        s.push({ id: h, labels: o, kind: "link", url: g, newTab: u.new_tab === !0 });
      } else if (u.kind === "event")
        s.push({ id: h, labels: o, kind: "event", url: null, newTab: !1 });
      else
        continue;
      a.add(h);
    }
  }
  const r = t.dropped;
  return { items: s, dropped: typeof r == "number" && Number.isInteger(r) && r > 0 ? r : 0 };
}
function ge(i, e, t) {
  const n = e.split(/[-_]/)[0] ?? e;
  return i[e] ?? i[n] ?? i.en ?? Object.values(i)[0] ?? t;
}
function be(i, e) {
  return i.map((t) => ({
    id: t.id,
    label: ge(t.labels, e, t.id),
    kind: t.kind,
    href: t.url,
    newTab: t.newTab
  }));
}
const ye = {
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
function te(i) {
  const e = {};
  if (typeof i != "object" || i === null || Array.isArray(i)) return e;
  for (const [t, n] of Object.entries(i)) {
    const s = typeof n == "object" && n !== null && !Array.isArray(n) ? n : {}, a = Object.entries(s).flatMap(([r, l]) => {
      if (typeof l == "string") return l === "" ? [] : [[r, l]];
      if (!Array.isArray(l)) return [];
      const u = l.filter((h) => typeof h == "string" && h !== "");
      return u.length === 0 ? [] : [[r, u]];
    });
    e[t] = Object.fromEntries(a);
  }
  return e;
}
function ve(i) {
  return typeof i == "string" ? [i] : i;
}
class ke {
  constructor(e, t, n = Math.random) {
    this.books = e, this.locale = t, this.random = n;
  }
  books;
  locale;
  random;
  #t = /* @__PURE__ */ new Map();
  /** What the pack in use says in its own voice: in each language it has, it comes before the package's own (I18-04). */
  #a = {};
  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(e) {
    this.books = e;
  }
  /** The phrases of the pack now shown; an empty set when the pack has none. */
  setPack(e) {
    this.#a = e;
  }
  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(e) {
    const t = this.locale(), n = t.split(/[-_]/)[0] ?? t;
    return [t, n].some((s) => this.#a[s]?.[e] !== void 0 || this.books[s]?.[e] !== void 0);
  }
  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(e, t = {}, n = !0) {
    const s = ve(this.#n(e)), a = n ? this.#i(e, s.length) : 0;
    return (s[a] ?? s[0] ?? "").replace(/:([a-z]+)/g, (l, u) => t[u] ?? l);
  }
  #n(e) {
    const t = this.locale(), n = t.split(/[-_]/)[0] ?? t, s = (a) => this.#a[a]?.[e] ?? this.books[a]?.[e];
    return s(t) ?? s(n) ?? s("en") ?? ye[e];
  }
  #i(e, t) {
    if (t <= 1) return 0;
    const n = this.#t.get(e), s = n !== void 0 && n < t, a = s ? t - 1 : t;
    let r = Math.min(a - 1, Math.max(0, Math.floor(this.random() * a)));
    return s && r >= n && (r += 1), this.#t.set(e, r), r;
  }
}
const we = [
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
], Ae = ["search"];
function Y(i, e) {
  return Array.isArray(e) ? i.filter((t) => e.includes(t)) : [];
}
const z = "ball", xe = ["bottom-right", "bottom-left", "top-right", "top-left"], Me = ["s", "m", "l"], Se = /^[a-z0-9][a-z0-9_-]{0,63}$/, Ee = /^[a-z0-9][a-z0-9-]{1,31}$/;
function U(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function D(i, e) {
  return typeof i == "number" && Number.isFinite(i) && i > 0 ? i : e;
}
function se(i, e = location.href) {
  const t = U(i), n = U(t.thresholds), s = U(t.pack), a = typeof s.id == "string" && Ee.test(s.id) ? s.id : z, r = a === z ? null : $(s.url, e), l = r === null ? { id: z, url: null } : { id: a, url: r }, u = xe.find((f) => f === t.corner) ?? "bottom-right", h = Me.find((f) => f === t.size) ?? "m", o = re.find((f) => f === t.personality) ?? "plain", g = typeof t.screen == "string" && Se.test(t.screen) ? t.screen : null;
  return {
    corner: u,
    size: h,
    showOnLogin: t.show_on_login === !0,
    enabled: t.enabled === !0,
    quiet: t.quiet === !0,
    quietForced: t.quiet_forced === !0,
    personality: o,
    paused: t.paused === !0,
    locked: t.locked === !0,
    api: t.locked === !0 ? null : $(t.api, e),
    screen: g,
    seen: Y(Ae, t.seen),
    pack: l,
    phrases: te(t.phrases),
    menu: pe(t.menu, e),
    director: {
      ..._,
      thinkingMs: D(n.thinking_ms, _.thinkingMs),
      longWaitMs: D(n.long_wait_ms, _.longWaitMs),
      sleepMs: D(n.sleep_ms, _.sleepMs),
      disabled: Y(we, t.disabled_reactions),
      profile: o
    }
  };
}
const qe = `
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
`, Te = `/*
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

/*
 * Three breaths when the ball settles, then it keeps still. A movement that never
 * stops makes the browser draw every frame: the endless breathing took about 4
 * points of one core at rest (7% against 3%).
 */
.squash {
  transform-box: view-box;
  transform-origin: 48px 84px;
  animation: ball-breathe 4.4s ease-in-out 3;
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
svg[data-state="sleep"] .squash { animation-duration: 7s; animation-iteration-count: infinite; }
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
`, Oe = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
`, Ce = 1, Le = "ball", Pe = { en: "Ball", ru: "Шарик" }, _e = "0.1.0", Ie = "Denis Skripchenko", Ne = "MIT", ze = "svg", Ue = { image: "ball.svg", styles: "ball.css" }, De = { width: 96, height: 96 }, je = { x: 0.5, y: 0.2 }, Fe = { group: "eyes", radius: 3 }, Re = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, We = { yawn: { duration: 1500 }, stretch: { duration: 1400 }, squint: { duration: 900 }, huff: { duration: 900 }, nod: { duration: 900 } }, He = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, $e = {
  schema: Ce,
  id: Le,
  name: Pe,
  version: _e,
  author: Ie,
  license: Ne,
  renderer: ze,
  files: Ue,
  size: De,
  anchor: je,
  look: Fe,
  states: Re,
  moves: We,
  variables: He
}, Ye = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  celebrate: ["success", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, j = [
  "idle",
  "sleep",
  "welcome",
  "thinking",
  "long-wait",
  "search",
  "shrug",
  "success",
  "celebrate",
  "error",
  "danger",
  "privacy",
  "blocked",
  "lost",
  "offline",
  "point-at"
], Be = ["yawn", "stretch", "squint", "huff", "nod"], Ke = /^[a-z0-9][a-z0-9-]{1,31}$/, Xe = /^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/, B = 15e4, Qe = 100, Ve = 5e3, F = {
  manifest: $e,
  svg: Oe,
  css: Te
};
function Ge(i, e) {
  const t = (n) => e.states[n] !== void 0;
  if (t(i)) return i;
  for (const n of e.fallbacks?.[i] ?? Ye[i] ?? ["idle"])
    if (t(n)) return n;
  return null;
}
function b(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function P(i) {
  return typeof i == "string" ? i : "";
}
function K(i) {
  return typeof i == "number" && Number.isFinite(i) ? i : 0;
}
function X(i) {
  const e = Object.entries(b(i)).filter(
    (t) => Xe.test(t[0]) && typeof t[1] == "string" && t[1].length <= Qe && !/url\(/i.test(t[1])
  );
  return e.length === 0 ? void 0 : Object.fromEntries(e);
}
function Je(i) {
  return Object.fromEntries(
    Object.entries(te(i)).map(([e, t]) => [
      e,
      Object.fromEntries(Object.entries(t).filter(([n]) => !n.startsWith("menu.")))
    ])
  );
}
function Ze(i) {
  const e = new DOMParser().parseFromString(i, "image/svg+xml");
  if (e.documentElement.localName !== "svg" || e.querySelector("parsererror") !== null)
    throw new Error("the drawing is not a readable SVG");
  for (const t of Array.from(e.querySelectorAll("*"))) {
    if (t.localName === "script" || t.localName === "foreignObject") throw new Error(`the drawing holds <${t.localName}>`);
    if (Array.from(t.attributes).some((n) => /^on/i.test(n.name))) throw new Error("the drawing holds an event handler");
  }
}
function et(i) {
  const e = b(i), t = b(e.manifest), n = e.svg, s = e.css;
  if (typeof n != "string" || typeof s != "string" || n === "" || n.length > B || s.length > B)
    throw new Error("the drawing or the stylesheet is missing or too big");
  if (t.schema !== 1) throw new Error("the pack is of a schema this version does not read");
  const a = t.id;
  if (typeof a != "string" || !Ke.test(a)) throw new Error("the pack has no valid id");
  if (t.renderer !== "svg") throw new Error("the pack needs a renderer this version does not have");
  const r = {};
  for (const [p, y] of Object.entries(b(t.states))) {
    if (!j.includes(p)) continue;
    const d = b(y).duration;
    r[p] = typeof d == "number" && d > 0 ? { duration: d } : {};
  }
  if (r.idle === void 0) throw new Error("the pack does not draw the idle state");
  const l = {};
  for (const [p, y] of Object.entries(b(t.moves))) {
    const d = b(y).duration;
    Be.includes(p) && typeof d == "number" && d > 0 && (l[p] = { duration: d });
  }
  const u = {};
  for (const [p, y] of Object.entries(b(t.fallbacks)))
    !j.includes(p) || !Array.isArray(y) || (u[p] = y.filter((d) => typeof d == "string" && j.includes(d)));
  const h = b(t.look), o = b(t.files), g = b(t.size), f = b(t.variables), x = Object.entries(b(t.name)).filter((p) => typeof p[1] == "string");
  return Ze(n), {
    manifest: {
      schema: 1,
      id: a,
      name: Object.fromEntries(x),
      version: P(t.version),
      author: P(t.author),
      license: P(t.license),
      renderer: "svg",
      files: { image: P(o.image), styles: P(o.styles) },
      size: { width: K(g.width), height: K(g.height) },
      ...typeof h.group == "string" && typeof h.radius == "number" ? { look: { group: h.group, radius: h.radius } } : {},
      states: r,
      moves: l,
      fallbacks: u,
      variables: { light: X(f.light), dark: X(f.dark) },
      phrases: Je(t.phrases)
    },
    svg: n,
    css: s
  };
}
async function tt(i, e = fetch, t = Ve) {
  const n = new AbortController(), s = setTimeout(() => n.abort(), t);
  try {
    const a = await e(i, { credentials: "omit", headers: { Accept: "application/json" }, signal: n.signal });
    if (!a.ok) throw new Error(`the server answered ${a.status}`);
    return et(b(b(await a.json()).payload));
  } finally {
    clearTimeout(s);
  }
}
function st(i, e) {
  return (e.dark ? i.variables?.dark : i.variables?.light) ?? {};
}
const nt = 2e3, it = 150;
class at {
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
    const t = Ge(e, this.pack.manifest);
    t === null || t === this.current || (this.current = t, this.endMove(), this.svg.setAttribute("data-state", t));
  }
  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(e) {
    const t = this.pack?.manifest.moves?.[e]?.duration;
    this.svg === null || typeof t != "number" || !(t > 0) || (this.endMove(), this.svg.setAttribute("data-move", e), this.moveTimer = setTimeout(() => this.endMove(), Math.min(t, nt) + it));
  }
  endMove() {
    this.moveTimer !== null && clearTimeout(this.moveTimer), this.moveTimer = null, this.svg?.removeAttribute("data-move");
  }
  setModifiers(e) {
    if (this.svg === null || this.pack === null) return;
    const t = Object.keys(e).filter((n) => e[n]).sort();
    this.svg.setAttribute("data-modifiers", t.join(" ")), (e.paused || e.reduced) && this.endMove();
    for (const [n, s] of Object.entries(st(this.pack.manifest, e)))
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
const Q = "admin-mascot", rt = 1500, ot = 3;
function lt(i, e) {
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
class ct extends HTMLElement {
  /** Called when the person picks a menu item. */
  onAction = null;
  /** Called with the id of a project item of the "event" kind. */
  onSelect = null;
  /** Called when one of the element's own handlers throws; without it the error goes on to the page. */
  onError = null;
  /** Called once for a series of three clicks on the character; only while the series is counted (setPoke). */
  onPoke = null;
  #t = new at();
  #a = null;
  #n = null;
  #i = null;
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #e = null;
  #r = null;
  #s = [];
  #l = !1;
  #c = null;
  #d = null;
  #E = null;
  #k = null;
  #w = null;
  #A = null;
  #p = null;
  #f = null;
  #m = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(e) {
    const t = this.shadowRoot;
    t.replaceChildren(), lt(t, [qe, e.pack.css]), this.setAttribute("data-testid", "mascot"), this.setAttribute("data-corner", e.corner), this.setAttribute("data-size", e.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("data-testid", "mascot-bubble");
    const a = document.createElement("span");
    a.setAttribute("role", "status"), a.setAttribute("aria-live", "polite"), a.setAttribute("data-testid", "mascot-bubble-notice");
    const r = document.createElement("span");
    r.setAttribute("aria-hidden", "true"), r.setAttribute("data-testid", "mascot-bubble-chatter"), s.append(a, r);
    const l = document.createElement("button");
    l.type = "button", l.className = "trigger", l.setAttribute("data-testid", "mascot-menu-button"), l.setAttribute("aria-haspopup", "menu"), l.setAttribute("aria-expanded", "false"), l.setAttribute("aria-label", e.labels.open), l.addEventListener("click", this.#h((v) => this.#v(v)));
    const u = document.createElement("div");
    u.className = "character", u.setAttribute("data-testid", "mascot-character"), l.append(u);
    const h = document.createElement("div");
    h.className = "menu", h.setAttribute("role", "menu"), h.setAttribute("data-testid", "mascot-menu"), h.hidden = !0, h.addEventListener("keydown", this.#h((v) => this.#T(v)));
    const o = this.#g(e.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), g = this.#g(e.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), f = this.#g(e.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), x = this.#g(e.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), p = document.createElement("a");
    p.className = "item", p.setAttribute("role", "menuitem"), p.setAttribute("data-testid", "mascot-menu-settings"), p.textContent = e.labels.settings, p.addEventListener("click", this.#h(() => this.closeMenu()));
    const y = this.#g(e.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    h.append(o, g, f, x, p, y);
    const d = document.createElement("button");
    d.type = "button", d.className = "restore", d.hidden = !0, d.setAttribute("data-testid", "mascot-restore"), d.setAttribute("aria-label", e.labels.show), d.addEventListener("click", this.#h(() => this.onAction?.("show"))), n.append(s, l, h, d), t.append(n), this.#a = l, this.#n = u, this.#i = s, this.#e = a, this.#r = r, this.#c = h, this.#d = d, this.#E = o, this.#k = g, this.#w = f, this.#A = x, this.#p = p, this.#t.mount(u, e.pack), this.setPrefs(e.prefs), this.setCapabilities(e.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(e.items ?? []), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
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
    if (this.#k !== null && (this.#k.hidden = !e.quiet), this.#w !== null && (this.#w.hidden = !e.dnd), this.#A !== null && (this.#A.hidden = !e.dnd), this.#p !== null) {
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
    this.#l = e, e || (this.#s = []);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const e = this.#n?.getBoundingClientRect();
    return e === void 0 || e.width === 0 && e.height === 0 ? null : { x: e.left + e.width / 2, y: e.top + e.height / 2 };
  }
  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(e) {
    const t = this.#c;
    if (t === null) return;
    for (const s of Array.from(t.querySelectorAll("[data-custom]"))) s.remove();
    if (e.length === 0) return;
    const n = document.createElement("div");
    n.className = "separator", n.setAttribute("role", "separator"), n.setAttribute("data-custom", ""), n.setAttribute("data-testid", "mascot-menu-separator"), t.prepend(...e.map((s) => this.#b(s)), n);
  }
  setPrefs(e) {
    this.#E?.setAttribute("aria-checked", String(e.paused)), this.#k?.setAttribute("aria-checked", String(e.quiet)), this.toggleAttribute("data-hidden", e.hidden), this.#a !== null && (this.#a.hidden = e.hidden), this.#d !== null && (this.#d.hidden = !e.hidden), e.hidden && (this.closeMenu(), this.#M());
  }
  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(e, t = 4500, n = !1) {
    this.#i === null || this.#e === null || this.#r === null || this.hasAttribute("data-hidden") || (this.#f !== null && clearTimeout(this.#f), this.#e.textContent = n ? "" : e, this.#r.textContent = n ? e : "", this.#i.toggleAttribute("data-decorative", n), this.#i.setAttribute("data-visible", ""), this.#f = setTimeout(() => this.#M(), t));
  }
  closeMenu(e = !1) {
    this.#c === null || this.#c.hidden || (this.#c.hidden = !0, this.#a?.setAttribute("aria-expanded", "false"), this.#m !== null && document.removeEventListener("pointerdown", this.#m, !0), this.#m = null, e && this.#a?.focus());
  }
  destroy() {
    this.closeMenu(), this.#M(), this.#t.destroy(), this.remove();
  }
  #h(e) {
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
      this.#h(() => {
        this.onAction?.(s), (s === "hide" || s === "dnd-hour" || s === "dnd-day") && this.closeMenu();
      })
    ), a;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #b(e) {
    const t = document.createElement(e.href !== null ? "a" : "button");
    return t.className = "item", t.setAttribute("role", "menuitem"), t.setAttribute("data-custom", ""), t.setAttribute("data-testid", `mascot-menu-item-${e.id}`), t.textContent = e.label, t instanceof HTMLAnchorElement && e.href !== null ? (t.href = e.href, e.newTab && (t.target = "_blank", t.rel = "noopener noreferrer"), t.addEventListener("click", this.#h(() => this.closeMenu(e.newTab)))) : t instanceof HTMLButtonElement && (t.type = "button", t.addEventListener(
      "click",
      this.#h(() => {
        this.closeMenu(!0), this.onSelect?.(e.id);
      })
    )), t;
  }
  #y() {
    return Array.from(this.#c?.querySelectorAll(".item") ?? []).filter((e) => !e.hidden);
  }
  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #v(e) {
    if (this.#l && e.detail > 0) {
      const t = Date.now();
      if (this.#s = [...this.#s.filter((n) => t - n <= rt), t], this.#s.length >= ot) {
        this.#s = [], this.closeMenu(), this.onPoke?.();
        return;
      }
    }
    this.#q();
  }
  #q() {
    if (this.#c !== null) {
      if (!this.#c.hidden) {
        this.closeMenu();
        return;
      }
      this.#M(), this.#c.hidden = !1, this.#a?.setAttribute("aria-expanded", "true"), this.#y()[0]?.focus(), this.#m = this.#h((e) => {
        e.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#m, !0);
    }
  }
  #T(e) {
    const t = this.#y(), n = this.shadowRoot?.activeElement, s = t.indexOf(n);
    e.key === "Escape" ? (e.preventDefault(), this.closeMenu(!0)) : e.key === "ArrowDown" ? (e.preventDefault(), t[(s + 1) % t.length]?.focus()) : e.key === "ArrowUp" ? (e.preventDefault(), t[(s - 1 + t.length) % t.length]?.focus()) : e.key === "Home" ? (e.preventDefault(), t[0]?.focus()) : e.key === "End" ? (e.preventDefault(), t[t.length - 1]?.focus()) : e.key === " " && n instanceof HTMLAnchorElement ? (e.preventDefault(), n.click()) : e.key === "Tab" && this.closeMenu();
  }
  #M() {
    this.#f !== null && clearTimeout(this.#f), this.#f = null, this.#i?.removeAttribute("data-visible");
  }
}
function ht() {
  customElements.get(Q) === void 0 && customElements.define(Q, ct);
}
const ne = "admin-mascot:prefs:v1", ie = "admin-mascot:welcome-at:v1", V = { quiet: null, paused: null, hidden: null, seen: [] };
function I() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function R(i) {
  return typeof i == "boolean" ? i : null;
}
function ut() {
  try {
    const i = JSON.parse(I()?.getItem(ne) ?? "null");
    if (typeof i != "object" || i === null) return { ...V };
    const e = i;
    return {
      quiet: R(e.quiet),
      paused: R(e.paused),
      hidden: R(e.hidden),
      seen: Array.isArray(e.seen) ? e.seen.filter((t) => typeof t == "string") : []
    };
  } catch {
    return { ...V };
  }
}
function dt(i) {
  try {
    I()?.setItem(ne, JSON.stringify(i));
  } catch {
  }
}
function ft() {
  try {
    const i = Number(I()?.getItem(ie));
    return Number.isFinite(i) && i > 0 ? i : null;
  } catch {
    return null;
  }
}
function mt(i) {
  try {
    I()?.setItem(ie, String(i));
  } catch {
  }
}
function pt(i, e = !1) {
  return {
    enabled: i.enabled !== !1,
    quiet: typeof i.quiet == "boolean" ? i.quiet : e,
    paused: i.paused === !0,
    seen: Array.isArray(i.seen) ? i.seen.filter((t) => typeof t == "string") : []
  };
}
class gt {
  #t;
  #a;
  #n;
  #i;
  #e;
  #r;
  #s;
  #l = Promise.resolve();
  constructor(e) {
    this.#t = e.api, this.#a = e.server, this.#n = e.quietForced, this.#i = e.locked, this.#e = { ...e.local, seen: [...e.local.seen] }, this.#r = e.onChange, this.#s = e.save ?? dt;
  }
  view() {
    return {
      quiet: this.#n || (this.canQuiet ? this.#e.quiet ?? this.#a.quiet : this.#a.quiet),
      paused: this.#e.paused ?? this.#a.paused,
      hidden: this.#e.hidden ?? !this.#a.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#n && !this.#i;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#t !== null;
  }
  isSeen(e) {
    return this.#a.seen.includes(e) || this.#e.seen.includes(e);
  }
  /** The settings as the server holds them now, after the person saved them on the screen. */
  reload(e) {
    this.#t = e.api, this.#a = e.server, this.#n = e.quietForced, this.#i = e.locked, this.#r(this.view());
  }
  toggle(e) {
    e === "quiet" && !this.canQuiet || this.#c(e, !this.view()[e]);
  }
  setHidden(e) {
    this.#c("hidden", e);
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
    return this.#l;
  }
  #c(e, t) {
    if (this.#e[e] = t, this.#r(this.view()), this.#t === null) {
      this.#s(this.#e);
      return;
    }
    const n = e === "hidden" ? { enabled: !t } : { [e]: t };
    this.#d(n, { key: e, value: t });
  }
  #d(e, t) {
    const n = this.#t;
    return this.#l = this.#l.then(async () => {
      const s = n === null ? null : await n.put(e);
      if (s === null) {
        this.#s(this.#e);
        return;
      }
      this.#a = pt(s, this.#a.quiet), t !== null && this.#e[t.key] === t.value && (this.#e[t.key] = null, this.#s(this.#e));
      const a = this.#e.seen.filter((r) => !this.#a.seen.includes(r));
      a.length !== this.#e.seen.length && (this.#e.seen = a, this.#s(this.#e)), this.#r(this.view());
    }), this.#l;
  }
}
function bt(i) {
  for (const e of document.cookie.split("; ")) {
    const t = e.indexOf("=");
    if (t > 0 && e.slice(0, t) === i) return e.slice(t + 1);
  }
  return null;
}
function yt() {
  const i = bt("XSRF-TOKEN");
  if (i !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(i) };
    } catch {
      return {};
    }
  const e = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return e ? { "X-CSRF-TOKEN": e } : {};
}
class vt {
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
          ...t === void 0 ? {} : { "Content-Type": "application/json", ...yt() }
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
function kt(i, e, t) {
  return i.height <= 0 || i.right <= e.left || i.left >= e.right || i.top + i.height <= e.top ? 0 : Math.max(0, Math.ceil(e.bottom - (i.top - t)));
}
function wt(i, e, t) {
  return i.reduce((n, s) => Math.max(n, kt(s, e, t)), 0);
}
const G = "(prefers-reduced-motion: reduce)", At = 1e3, xt = ".uid-toast-list", Mt = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', St = 8, Et = 120, qt = 3600 * 1e3, J = 60, Tt = /* @__PURE__ */ new Set([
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
function Z(i) {
  return { enabled: i.enabled, quiet: i.quiet, paused: i.paused, seen: i.seen };
}
function ee(i, e) {
  return i.api === null ? null : new vt(i.api, () => e.locale);
}
function Ot() {
  const i = navigator, e = i.userAgentData?.platform ?? i.platform ?? "";
  return /mac|iphone|ipad/i.test(e) ? "⌘K" : "Ctrl+K";
}
class Ct {
  #t;
  #a;
  #n;
  #i;
  #e;
  #r;
  #s = null;
  #l = null;
  #c = 0;
  #d = 0;
  #E = null;
  #k = null;
  #w = [];
  #A = null;
  #p = null;
  #f = null;
  #m = null;
  #h = null;
  #g = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #b = 0;
  #y = null;
  #v = !1;
  #q = !1;
  /** The pack in the element, or the one about to be: the built-in one until another has come. */
  #T = F;
  /** Whether the first pack has come and the mascot has started. */
  #M = !1;
  /** The address of the pack asked for; `undefined` before the first look at the config. A failed address is not asked again. */
  #F = void 0;
  /** Counts the choices of a pack, so that an answer that comes late for an earlier choice is dropped. */
  #C = 0;
  #R;
  #L;
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #P = !0;
  constructor(e, t, n, s = {}) {
    const a = s.random ?? Math.random;
    this.#t = e, this.#a = n, this.#n = t, this.#L = a, this.#R = s.loadPack ?? ((l) => tt(l)), this.#i = new ke(t.phrases, () => e.locale, a), this.#e = new gt({
      api: ee(t, e),
      server: Z(t),
      quietForced: t.quietForced,
      locked: t.locked,
      local: ut(),
      onChange: (l) => this.#o(() => this.#ne(l))()
    });
    const r = this.#e.view();
    this.#r = le({
      now: Date.now(),
      authenticated: e.session.authenticated,
      lastWelcomeAt: ft(),
      quiet: r.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#e.isSeen("search"),
      hidden: document.hidden,
      modifiers: {
        dark: e.theme === "dark",
        disguise: e.session.impersonating || e.session.rolePreview,
        reduced: window.matchMedia(G).matches,
        paused: r.paused || document.hidden
      }
    });
  }
  start() {
    this.#B(), this.#W();
  }
  /**
   * Everything after the first pack is in hand: the character is drawn, the Director is fed and the listeners are
   * on. A pack from the server makes this wait for it, so that the greeting does not go to a character that is not
   * there yet.
   */
  #X() {
    this.#H(), this.#u({ type: "tick" }), this.#k = this.#t.events.onAny(
      this.#o((s, a) => {
        Tt.has(s) && this.#u({ type: "event", name: s, payload: a });
      })
    ), this.#t.page !== null && this.#u({ type: "event", name: "page:enter", payload: { kind: this.#t.page } }), this.#x(window, "online", () => this.#u({ type: "online", online: !0 })), this.#x(window, "offline", () => this.#u({ type: "online", online: !1 })), this.#x(document, "visibilitychange", () => this.#K());
    const e = window.matchMedia(G), t = this.#o(() => this.#u({ type: "modifier", name: "reduced", on: e.matches }));
    e.addEventListener("change", t), this.#w.push(() => e.removeEventListener("change", t));
    const n = { passive: !0, capture: !0 };
    this.#x(window, "pointermove", (s) => {
      this.#j(), this.#ie(s);
    }, n), this.#x(window, "pointerdown", () => this.#j(), n), this.#x(window, "keydown", () => this.#j(), n), this.#V();
  }
  stop() {
    if (!this.#v) {
      this.#v = !0, this.#k?.(), this.#k = null, this.#p?.disconnect(), this.#p = null, this.#A = null, this.#m?.disconnect(), this.#m = null, this.#f = null, this.#h !== null && clearTimeout(this.#h), this.#h = null, cancelAnimationFrame(this.#g), this.#y !== null && clearTimeout(this.#y), this.#y = null, this.#l !== null && clearTimeout(this.#l), this.#l = null, cancelAnimationFrame(this.#d);
      for (const e of this.#w.splice(0)) e();
      this.#$();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(e, t = !1) {
    if (this.#v) return;
    t && (this.#b = 0);
    const n = se(e);
    this.#n = n, this.#i.setBooks(n.phrases), this.#W(), this.#B(), this.#P = t;
    try {
      this.#e.reload({ api: ee(n, this.#t), server: Z(n), quietForced: n.quietForced, locked: n.locked });
    } finally {
      this.#P = !0;
    }
    const s = this.#s;
    s !== null && (s.setCorner(n.corner), s.setSize(n.size), s.setCapabilities(this.#O()), s.setItems(this.#z()), s.setPoke(this.#Y()), s.hidden = !this.#I()), this.#u({ type: "tick" });
  }
  crash(e) {
    if (this.#q) return;
    this.#q = !0;
    try {
      this.stop();
    } catch {
    }
    const t = e instanceof Error ? e.message : String(e);
    this.#t.warn(`The mascot stopped after an error: ${t}`), this.#a.crashed();
  }
  /** Every callback the runtime hands out goes through here, so that one failure ends the mascot and not the page. */
  #o(e) {
    return (...t) => {
      try {
        e(...t);
      } catch (n) {
        this.crash(n);
      }
    };
  }
  #x(e, t, n, s) {
    const a = this.#o(n);
    e.addEventListener(t, a, s), this.#w.push(() => e.removeEventListener(t, a, s));
  }
  /**
   * Puts the pack the config names in place. The built-in character is there at once, as it always was. Any other
   * comes from the server: until it has, the character is not drawn, and when it cannot be had (the server says
   * no, the answer is not a pack) the built-in one is drawn instead and the console says why.
   */
  #W() {
    const e = this.#n.pack.url;
    if (e === this.#F) return;
    this.#F = e;
    const t = ++this.#C;
    if (e === null) {
      this.#_(F);
      return;
    }
    this.#R(e).then(
      this.#o((n) => {
        t === this.#C && this.#_(n);
      }),
      this.#o((n) => {
        t === this.#C && (this.#t.warn(`The pack ${this.#n.pack.id} was not loaded, the built-in one is shown: ${n instanceof Error ? n.message : String(n)}`), this.#_(F));
      })
    );
  }
  /** The first pack starts the mascot; a later one takes the place of the character that is drawn. */
  #_(e) {
    if (!this.#v) {
      if (this.#$(), this.#T = e, this.#i.setPack(e.manifest.phrases ?? {}), !this.#M) {
        this.#M = !0, this.#X();
        return;
      }
      this.#H(), this.#S();
    }
  }
  #H() {
    if (this.#s !== null || this.#v) return;
    ht();
    const e = document.createElement("admin-mascot");
    e.onAction = this.#o((t) => this.#ee(t)), e.onSelect = this.#o((t) => this.#Z(t)), e.onError = (t) => this.crash(t), e.onPoke = this.#o(() => this.#u({ type: "poke" })), e.hidden = !this.#I(), document.body.append(e), e.mount({
      pack: this.#T,
      corner: this.#n.corner,
      size: this.#n.size,
      prefs: this.#D(),
      capabilities: this.#O(),
      items: this.#z(),
      labels: {
        open: this.#i.get("menu.open"),
        pause: this.#i.get("menu.pause"),
        quiet: this.#i.get("menu.quiet"),
        dndHour: this.#i.get("menu.dnd-hour"),
        dndDay: this.#i.get("menu.dnd-day"),
        settings: this.#i.get("menu.settings"),
        hide: this.#i.get("menu.hide"),
        show: this.#i.get("menu.show")
      }
    }), this.#s = e, e.setLifeOffsets(this.#L() * J, this.#L() * J), e.setPoke(this.#Y()), e.render(this.#r.state, this.#r.modifiers);
  }
  #$() {
    this.#s?.destroy(), this.#s = null;
  }
  #I() {
    return this.#n.showOnLogin || this.#t.page !== null && this.#t.page !== "login";
  }
  #u(e) {
    if (this.#v) return;
    const t = this.#r, n = ce(t, e, Date.now(), this.#J());
    this.#r = n.state, e.type === "event" && e.name === "auth:change" && !n.state.authenticated && (this.#n = { ...this.#n, menu: { items: [], dropped: 0 }, api: null, screen: null }), this.#s !== null && (e.type === "event" && e.name === "page:enter" && (this.#s.hidden = !this.#I()), e.type === "event" && e.name === "auth:change" && (this.#s.setItems(this.#z()), this.#s.setCapabilities(this.#O())), (n.state.state !== t.state || !Pt(n.state, t)) && this.#s.render(n.state.state, n.state.modifiers)), e.type === "event" && e.name === "toast" && this.#Q();
    for (const s of n.effects) this.#G(s);
    this.#l !== null && clearTimeout(this.#l), this.#l = null, n.wakeAt !== null && (this.#l = setTimeout(
      this.#o(() => this.#u({ type: "tick" })),
      Math.max(0, n.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #Q() {
    if (typeof ResizeObserver > "u") return;
    const e = document.querySelector(xt);
    e === null || e === this.#A || (this.#p?.disconnect(), this.#A = e, this.#p = new ResizeObserver(this.#o(() => this.#S())), this.#p.observe(e), this.#S());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #V() {
    if (typeof MutationObserver > "u") return;
    const e = this.#o(() => {
      this.#h = null;
      const a = document.querySelector(Mt);
      a !== this.#f && (this.#m?.disconnect(), this.#m = null, this.#f = a, a !== null && typeof ResizeObserver < "u" && (this.#m = new ResizeObserver(this.#o(() => this.#S())), this.#m.observe(a))), this.#S();
    }), t = () => {
      this.#h === null && (this.#h = setTimeout(e, Et));
    }, n = new MutationObserver(this.#o(t));
    n.observe(document.body, { childList: !0, subtree: !0 }), this.#w.push(() => n.disconnect());
    const s = () => {
      this.#f === null || this.#g !== 0 || (this.#g = requestAnimationFrame(this.#o(() => {
        this.#g = 0, this.#S();
      })));
    };
    this.#x(window, "scroll", s, { passive: !0, capture: !0 }), this.#x(window, "resize", s, { passive: !0 }), t();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #S() {
    const e = this.#s;
    if (e === null) return;
    const t = e.naturalBox(), n = [];
    for (const s of [this.#A, this.#f]) {
      if (s === null || !s.isConnected) continue;
      const a = s.getBoundingClientRect();
      n.push({ left: a.left, right: a.right, top: a.top, height: a.height });
    }
    e.setLift(t === null ? 0 : wt(n, t, St));
  }
  #G(e) {
    if (e.type === "persist") {
      mt(e.lastWelcomeAt);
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
    const t = (this.#t.user?.name ?? "").trim().split(/\s+/)[0] ?? "", n = this.#i.get(e.phrase, { name: t, key: Ot() }, this.#N() !== "plain");
    this.#s?.say(n, void 0, e.phrase.startsWith("grumble."));
  }
  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #N() {
    const e = this.#n.director.profile;
    return e === "lively" && !this.#i.native("grumble.wait") ? "calm" : e;
  }
  #J() {
    return { ...this.#n.director, profile: this.#N() };
  }
  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #Y() {
    return this.#N() === "lively" && !this.#n.director.disabled.includes("poke");
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #z() {
    return this.#r.authenticated ? be(this.#n.menu.items, this.#t.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #O() {
    const e = this.#r.authenticated && this.#e.remote, t = this.#n.screen, n = e && t !== null ? W(`${this.#t.base}/screens/${t}`, location.href) : null;
    return { quiet: this.#e.canQuiet, dnd: e, settingsHref: n };
  }
  #B() {
    this.#n.menu.dropped > 0 && this.#t.warn(`${this.#n.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #Z(e) {
    window.dispatchEvent(new CustomEvent(de, { detail: { id: e } }));
  }
  #ee(e) {
    e === "pause" ? this.#e.toggle("paused") : e === "quiet" ? this.#e.toggle("quiet") : e === "hide" ? this.#e.setHidden(!0) : e === "show" ? this.#te() : this.#se(e === "dnd-hour" ? Date.now() + qt : Lt());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #te() {
    this.#b > 0 && (this.#b = 0, this.#e.suspendUntil(null), this.#U()), this.#e.view().hidden && this.#e.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #se(e) {
    this.#e.suspendUntil(e), this.#b = e, this.#U();
  }
  #U() {
    this.#y !== null && clearTimeout(this.#y), this.#y = null;
    const e = this.#b - Date.now();
    e > 0 ? this.#y = setTimeout(
      this.#o(() => {
        this.#b = 0, this.#U();
      }),
      e
    ) : this.#b = 0, this.#s?.setPrefs(this.#D());
  }
  #D(e = this.#e.view()) {
    return this.#b > 0 ? { ...e, hidden: !0 } : e;
  }
  #ne(e) {
    this.#v || (this.#s?.setPrefs(this.#D(e)), this.#s?.setCapabilities(this.#O()), this.#u({ type: "quiet", on: e.quiet, announce: this.#P && this.#e.canQuiet }), this.#K());
  }
  #K() {
    this.#u({ type: "hidden", on: document.hidden }), this.#u({ type: "modifier", name: "paused", on: this.#e.view().paused || document.hidden });
  }
  #j() {
    const e = Date.now();
    e - this.#c < At || (this.#c = e, this.#u({ type: "activity" }));
  }
  #ie(e) {
    this.#E = { x: e.clientX, y: e.clientY }, !(this.#d !== 0 || this.#r.modifiers.reduced) && (this.#d = requestAnimationFrame(
      this.#o(() => {
        this.#d = 0;
        const t = this.#E, n = this.#s?.center() ?? null;
        if (t === null || n === null) return;
        const s = t.x - n.x, a = t.y - n.y, r = Math.hypot(s, a);
        if (r < 1) return this.#s?.look(0, 0);
        const l = Math.min(1, r / 160);
        this.#s?.look(s / r * l, a / r * l);
      })
    ));
  }
}
function Lt() {
  const i = /* @__PURE__ */ new Date();
  return i.setHours(24, 0, 0, 0), i.getTime();
}
function Pt(i, e) {
  return Object.keys(i.modifiers).every((n) => i.modifiers[n] === e.modifiers[n]);
}
function _t(i, e, t, n = {}) {
  const s = new Ct(i, se(e), t, n);
  try {
    s.start();
  } catch (a) {
    s.crash(a);
  }
  return { stop: () => s.stop(), apply: (a, r) => s.apply(a, r) };
}
export {
  _t as start
};
