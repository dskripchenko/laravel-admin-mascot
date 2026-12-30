const lt = ["plain", "calm", "lively"], $ = /* @__PURE__ */ new Set(["privacy", "danger", "offline", "error", "blocked", "lost"]), L = {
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
}, ct = {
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
}, D = {
  profile: "plain",
  character: ct,
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3,
  hintDelayMs: 6e3,
  disabled: []
};
function ht(i) {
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
function w(i, t) {
  return i.name === t ? i.payload : null;
}
function ut(i, t, e, n = D) {
  const s = {
    ...i,
    modifiers: { ...i.modifiers },
    requests: { ...i.requests },
    cooldownUntil: { ...i.cooldownUntil }
  }, a = [];
  let r = null, o = !1, u = !1, h = !1;
  s.moment !== null && e >= s.moment.until && (s.moment = null);
  const l = (c) => n.disabled.includes(c), b = (c) => {
    s.quiet || e < s.cooldownUntil.speak || (s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "speak", phrase: c }));
  }, p = (c) => s.moment !== null && L[s.moment.kind] < L[c] ? !1 : (s.moment = { kind: c, until: e + n.momentMs[c] }, !0);
  switch (t.type) {
    case "activity": {
      const c = e - s.lastActivityAt - n.sleepMs;
      c >= 0 && (r = c), s.lastActivityAt = e, s.yawned = !1;
      break;
    }
    case "hidden":
      s.hidden = t.on;
      break;
    case "poke":
      o = !0;
      break;
    case "online":
      s.browserOffline = !t.online, t.online && (s.networkDown = !1);
      break;
    case "modifier":
      s.modifiers[t.name] = t.on;
      break;
    case "quiet":
      u = t.on && !s.quiet && t.announce === !0, s.quiet = t.on;
      break;
    case "tick":
      break;
    case "event": {
      const c = w(t, "page:enter");
      c !== null && (c.kind === "forbidden" && !l("blocked") && p("blocked"), c.kind === "notFound" && !l("lost") && p("lost"), s.authenticated && c.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = e + n.hintDelayMs), s.authenticated && !s.greeted && c.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || e - s.lastWelcomeAt >= n.welcomeEveryMs) && !l("welcome") && p("welcome") && (s.lastWelcomeAt = e, a.push({ type: "persist", lastWelcomeAt: e }), b("welcome"))));
      const q = w(t, "request:start");
      q !== null && (s.requests[q.id] = { at: e, background: q.background });
      const k = w(t, "request:end");
      if (k !== null) {
        const S = s.requests[k.id];
        delete s.requests[k.id], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1), k.ok ? (s.networkDown = !1, h = S?.background !== !0) : k.error === "network" ? s.networkDown = !0 : k.error === "server" && S?.background !== !0 && x();
      }
      const M = w(t, "toast");
      M?.level === "success" && !l("success") && e >= s.cooldownUntil.success && (s.cooldownUntil.success = e + n.cooldownMs.success, p("success")), M?.level === "error" && x(), w(t, "confirm:open")?.destructive === !0 && !s.danger && !l("danger") && (s.danger = !0, b("danger")), t.name === "confirm:close" && (s.danger = !1), t.name === "reveal:open" && (s.reveal = !0), t.name === "reveal:close" && (s.reveal = !1);
      const A = w(t, "field:focus");
      A !== null && (s.field = A.sensitive), t.name === "field:blur" && (s.field = !1), t.name === "search:open" && (s.search = !0), t.name === "search:close" && (s.search = !1), w(t, "search:results")?.empty === !0 && s.search && !l("shrug") && p("shrug");
      const m = w(t, "auth:change");
      m !== null && (s.authenticated = m.authenticated, m.authenticated || (s.greeted = !1), s.modifiers.disguise = m.impersonating || m.rolePreview);
      const O = w(t, "theme:change");
      O !== null && (s.modifiers.dark = O.theme === "dark");
      break;
    }
  }
  function x() {
    l("error") || e < s.cooldownUntil.error || (s.cooldownUntil.error = e + n.cooldownMs.error, p("error") && b("error"));
  }
  const g = e - s.lastActivityAt >= n.sleepMs, v = dt(s), d = v === null ? 0 : e - v;
  let f = g ? "sleep" : "idle";
  const E = (c) => {
    L[c] < L[f] && (f = c);
  };
  return (s.field || s.reveal) && !l("privacy") && E("privacy"), s.danger && E("danger"), (s.browserOffline || s.networkDown) && !l("offline") && E("offline"), d >= n.longWaitMs && !l("long-wait") ? E("long-wait") : d >= n.thinkingMs && !l("thinking") && E("thinking"), s.search && !l("search") && E("search"), s.moment !== null && L[s.moment.kind] <= L[f] && (f = s.moment.kind), s.state = f, d >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, l("long-wait") || b("long-wait")), ot(), s.hintAt !== null && e >= s.hintAt && (s.hintAt = null, !s.quiet && !l("search") && (f === "idle" || f === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: a, wakeAt: ft(s, e, n, v) };
  function ot() {
    const c = n.character, q = $.has(f);
    (q || $.has(i.state)) && (s.silentUntil = e + c.silenceAfterMs);
    const k = !q && e >= s.silentUntil && !s.hidden, M = n.profile !== "plain" && k && !s.modifiers.paused && !s.modifiers.reduced, T = n.profile === "lively" && k;
    s.modifiers.life = M && !l("life");
    const A = (m) => {
      M && a.push({ type: "move", move: m });
    }, C = (m, O, S = !1) => {
      if (s.lines >= c.maxLines || s.quiet && !S) return !1;
      if (O) {
        if (e < s.cooldownUntil.speak) return !1;
        s.cooldownUntil.speak = e + n.cooldownMs.speak;
      }
      return s.lines += 1, a.push({ type: "speak", phrase: m }), !0;
    };
    if (M && !l("life") && !s.yawned && f === "idle") {
      const m = s.lastActivityAt + n.sleepMs;
      e >= m - c.yawnLeadMs && e < m && (s.yawned = !0, A("yawn"));
    }
    if (r !== null) {
      M && !l("life") && A("stretch");
      const m = r >= c.wakeAfterMs && e >= s.wakeNextAt;
      T && !l("grumble") && m && C("grumble.wake", !0) && (s.wakeNextAt = e + c.wakeEveryMs);
    }
    if (v === null)
      h && s.waitLines > 0 && T && !l("grumble") && C("grumble.relief", !0), s.waitLines > 0 && (s.waitCooldownUntil = e + c.waitCooldownMs), s.waitStep = 0, s.waitLines = 0;
    else if (T && !l("grumble")) {
      const m = (O, S) => {
        e >= s.waitCooldownUntil && C(O, !0) && (s.waitLines += 1, A(S));
      };
      s.waitStep < 2 && d >= c.waitStepsMs[1] ? (s.waitStep = 2, m("grumble.wait-long", "huff")) : s.waitStep < 1 && d >= c.waitStepsMs[0] && (s.waitStep = 1, m("grumble.wait", "squint"));
    }
    if (o && T && !l("poke") && e >= s.pokeQuietUntil) {
      const m = s.pokeStep > 0 && e - s.pokeAt <= c.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1;
      C(`grumble.poke.${m}`, !1) && (s.pokeAt = e, s.pokeStep = m, m === 3 && (s.pokeStep = 0, s.pokeQuietUntil = e + c.pokeQuietMs), A("huff"));
    }
    u && T && !l("grumble") && e >= s.quietLineNextAt && C("grumble.quiet", !1, !0) && (s.quietLineNextAt = e + c.quietEveryMs, A("nod"));
  }
}
function dt(i) {
  let t = null;
  for (const e of Object.values(i.requests))
    e.background || (t === null || e.at < t) && (t = e.at);
  return t;
}
function ft(i, t, e, n) {
  const s = [];
  i.moment !== null && s.push(i.moment.until), n !== null && s.push(n + e.thinkingMs, n + e.longWaitMs), s.push(i.lastActivityAt + e.sleepMs), i.hintAt !== null && s.push(i.hintAt), e.profile !== "plain" && (i.yawned || s.push(i.lastActivityAt + e.sleepMs - e.character.yawnLeadMs), s.push(i.silentUntil)), e.profile === "lively" && n !== null && s.push(n + e.character.waitStepsMs[0], n + e.character.waitStepsMs[1]);
  const a = s.filter((r) => r > t);
  return a.length === 0 ? null : Math.min(...a);
}
const mt = "admin-mascot:select", pt = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function I(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
const gt = /[\s\\\x00-\x1f\x7f]/;
function W(i, t) {
  if (i === "" || gt.test(i) || i.startsWith("//")) return null;
  try {
    const e = new URL(i, t);
    if (e.protocol !== "http:" && e.protocol !== "https:" || i.startsWith("/") && e.origin !== new URL(t).origin) return null;
  } catch {
    return null;
  }
  return i.startsWith("/") || /^https?:\/\//i.test(i) ? i : null;
}
function Y(i, t = location.href) {
  return typeof i != "string" || !i.startsWith("/") ? null : W(i, t);
}
function bt(i, t) {
  const e = I(i), n = Array.isArray(e.items) ? e.items : [], s = [], a = /* @__PURE__ */ new Set();
  for (const o of n) {
    const u = I(o), h = u.id;
    if (typeof h != "string" || !pt.test(h) || a.has(h)) continue;
    const l = {};
    for (const [b, p] of Object.entries(I(u.label)))
      typeof p == "string" && p.trim() !== "" && (l[b] = p);
    if (Object.keys(l).length !== 0) {
      if (u.kind === "link") {
        const b = typeof u.url == "string" ? W(u.url, t) : null;
        if (b === null) continue;
        s.push({ id: h, labels: l, kind: "link", url: b, newTab: u.new_tab === !0 });
      } else if (u.kind === "event")
        s.push({ id: h, labels: l, kind: "event", url: null, newTab: !1 });
      else
        continue;
      a.add(h);
    }
  }
  const r = e.dropped;
  return { items: s, dropped: typeof r == "number" && Number.isInteger(r) && r > 0 ? r : 0 };
}
function yt(i, t, e) {
  const n = t.split(/[-_]/)[0] ?? t;
  return i[t] ?? i[n] ?? i.en ?? Object.values(i)[0] ?? e;
}
function vt(i, t) {
  return i.map((e) => ({
    id: e.id,
    label: yt(e.labels, t, e.id),
    kind: e.kind,
    href: e.url,
    newTab: e.newTab
  }));
}
const kt = {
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
function nt(i) {
  const t = {};
  if (typeof i != "object" || i === null || Array.isArray(i)) return t;
  for (const [e, n] of Object.entries(i)) {
    const s = typeof n == "object" && n !== null && !Array.isArray(n) ? n : {}, a = Object.entries(s).flatMap(([r, o]) => {
      if (typeof o == "string") return o === "" ? [] : [[r, o]];
      if (!Array.isArray(o)) return [];
      const u = o.filter((h) => typeof h == "string" && h !== "");
      return u.length === 0 ? [] : [[r, u]];
    });
    t[e] = Object.fromEntries(a);
  }
  return t;
}
function wt(i) {
  return typeof i == "string" ? [i] : i;
}
class At {
  constructor(t, e, n = Math.random) {
    this.books = t, this.locale = e, this.random = n;
  }
  books;
  locale;
  random;
  #e = /* @__PURE__ */ new Map();
  /** What the pack in use says in its own voice: in each language it has, it comes before the package's own (I18-04). */
  #i = {};
  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(t) {
    this.books = t;
  }
  /** The phrases of the pack now shown; an empty set when the pack has none. */
  setPack(t) {
    this.#i = t;
  }
  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e;
    return [e, n].some((s) => this.#i[s]?.[t] !== void 0 || this.books[s]?.[t] !== void 0);
  }
  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(t, e = {}, n = !0) {
    const s = wt(this.#n(t)), a = n ? this.#a(t, s.length) : 0;
    return (s[a] ?? s[0] ?? "").replace(/:([a-z]+)/g, (o, u) => e[u] ?? o);
  }
  #n(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e, s = (a) => this.#i[a]?.[t] ?? this.books[a]?.[t];
    return s(e) ?? s(n) ?? s("en") ?? kt[t];
  }
  #a(t, e) {
    if (e <= 1) return 0;
    const n = this.#e.get(t), s = n !== void 0 && n < e, a = s ? e - 1 : e;
    let r = Math.min(a - 1, Math.max(0, Math.floor(this.random() * a)));
    return s && r >= n && (r += 1), this.#e.set(t, r), r;
  }
}
const xt = [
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
], Mt = ["search"];
function B(i, t) {
  return Array.isArray(t) ? i.filter((e) => t.includes(e)) : [];
}
const N = "ball", St = ["bottom-right", "bottom-left", "top-right", "top-left"], Et = ["s", "m", "l"], qt = /^[a-z0-9][a-z0-9_-]{0,63}$/, Tt = /^[a-z0-9][a-z0-9-]{1,31}$/;
function H(i) {
  return St.find((t) => t === i) ?? null;
}
function z(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function U(i, t) {
  return typeof i == "number" && Number.isFinite(i) && i > 0 ? i : t;
}
function it(i, t = location.href) {
  const e = z(i), n = z(e.thresholds), s = z(e.pack), a = typeof s.id == "string" && Tt.test(s.id) ? s.id : N, r = a === N ? null : Y(s.url, t), o = r === null ? { id: N, url: null } : { id: a, url: r }, u = H(e.corner) ?? "bottom-right", h = Et.find((p) => p === e.size) ?? "m", l = lt.find((p) => p === e.personality) ?? "plain", b = typeof e.screen == "string" && qt.test(e.screen) ? e.screen : null;
  return {
    corner: u,
    size: h,
    showOnLogin: e.show_on_login === !0,
    enabled: e.enabled === !0,
    quiet: e.quiet === !0,
    quietForced: e.quiet_forced === !0,
    personality: l,
    paused: e.paused === !0,
    locked: e.locked === !0,
    api: e.locked === !0 ? null : Y(e.api, t),
    screen: b,
    seen: B(Mt, e.seen),
    pack: o,
    phrases: nt(e.phrases),
    menu: bt(e.menu, t),
    director: {
      ...D,
      thinkingMs: U(n.thinking_ms, D.thinkingMs),
      longWaitMs: U(n.long_wait_ms, D.longWaitMs),
      sleepMs: U(n.sleep_ms, D.sleepMs),
      disabled: B(xt, e.disabled_reactions),
      profile: l
    }
  };
}
const Ct = `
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
  .root, .root[data-settling], .bubble { transition: none; }
}
`, Ot = `/*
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
`, Lt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
`, Pt = 1, Dt = "ball", _t = { en: "Ball", ru: "Шарик" }, It = "0.1.0", Nt = "Denis Skripchenko", zt = "MIT", Ut = "svg", Rt = { image: "ball.svg", styles: "ball.css" }, jt = { width: 96, height: 96 }, Ft = { x: 0.5, y: 0.2 }, Wt = { group: "eyes", radius: 3 }, Ht = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, $t = { yawn: { duration: 1500 }, stretch: { duration: 1400 }, squint: { duration: 900 }, huff: { duration: 900 }, nod: { duration: 900 } }, Yt = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, Bt = {
  schema: Pt,
  id: Dt,
  name: _t,
  version: It,
  author: Nt,
  license: zt,
  renderer: Ut,
  files: Rt,
  size: jt,
  anchor: Ft,
  look: Wt,
  states: Ht,
  moves: $t,
  variables: Yt
}, Xt = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  celebrate: ["success", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, R = [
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
], Kt = ["yawn", "stretch", "squint", "huff", "nod"], Qt = /^[a-z0-9][a-z0-9-]{1,31}$/, Vt = /^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/, X = 15e4, Gt = 100, Jt = 5e3, j = {
  manifest: Bt,
  svg: Lt,
  css: Ot
};
function Zt(i, t) {
  const e = (n) => t.states[n] !== void 0;
  if (e(i)) return i;
  for (const n of t.fallbacks?.[i] ?? Xt[i] ?? ["idle"])
    if (e(n)) return n;
  return null;
}
function y(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function P(i) {
  return typeof i == "string" ? i : "";
}
function K(i) {
  return typeof i == "number" && Number.isFinite(i) ? i : 0;
}
function Q(i) {
  const t = Object.entries(y(i)).filter(
    (e) => Vt.test(e[0]) && typeof e[1] == "string" && e[1].length <= Gt && !/url\(/i.test(e[1])
  );
  return t.length === 0 ? void 0 : Object.fromEntries(t);
}
function te(i) {
  return Object.fromEntries(
    Object.entries(nt(i)).map(([t, e]) => [
      t,
      Object.fromEntries(Object.entries(e).filter(([n]) => !n.startsWith("menu.")))
    ])
  );
}
function ee(i) {
  const t = new DOMParser().parseFromString(i, "image/svg+xml");
  if (t.documentElement.localName !== "svg" || t.querySelector("parsererror") !== null)
    throw new Error("the drawing is not a readable SVG");
  for (const e of Array.from(t.querySelectorAll("*"))) {
    if (e.localName === "script" || e.localName === "foreignObject") throw new Error(`the drawing holds <${e.localName}>`);
    if (Array.from(e.attributes).some((n) => /^on/i.test(n.name))) throw new Error("the drawing holds an event handler");
  }
}
function se(i) {
  const t = y(i), e = y(t.manifest), n = t.svg, s = t.css;
  if (typeof n != "string" || typeof s != "string" || n === "" || n.length > X || s.length > X)
    throw new Error("the drawing or the stylesheet is missing or too big");
  if (e.schema !== 1) throw new Error("the pack is of a schema this version does not read");
  const a = e.id;
  if (typeof a != "string" || !Qt.test(a)) throw new Error("the pack has no valid id");
  if (e.renderer !== "svg") throw new Error("the pack needs a renderer this version does not have");
  const r = {};
  for (const [g, v] of Object.entries(y(e.states))) {
    if (!R.includes(g)) continue;
    const d = y(v).duration;
    r[g] = typeof d == "number" && d > 0 ? { duration: d } : {};
  }
  if (r.idle === void 0) throw new Error("the pack does not draw the idle state");
  const o = {};
  for (const [g, v] of Object.entries(y(e.moves))) {
    const d = y(v).duration;
    Kt.includes(g) && typeof d == "number" && d > 0 && (o[g] = { duration: d });
  }
  const u = {};
  for (const [g, v] of Object.entries(y(e.fallbacks)))
    !R.includes(g) || !Array.isArray(v) || (u[g] = v.filter((d) => typeof d == "string" && R.includes(d)));
  const h = y(e.look), l = y(e.files), b = y(e.size), p = y(e.variables), x = Object.entries(y(e.name)).filter((g) => typeof g[1] == "string");
  return ee(n), {
    manifest: {
      schema: 1,
      id: a,
      name: Object.fromEntries(x),
      version: P(e.version),
      author: P(e.author),
      license: P(e.license),
      renderer: "svg",
      files: { image: P(l.image), styles: P(l.styles) },
      size: { width: K(b.width), height: K(b.height) },
      ...typeof h.group == "string" && typeof h.radius == "number" ? { look: { group: h.group, radius: h.radius } } : {},
      states: r,
      moves: o,
      fallbacks: u,
      variables: { light: Q(p.light), dark: Q(p.dark) },
      phrases: te(e.phrases)
    },
    svg: n,
    css: s
  };
}
async function ne(i, t = fetch, e = Jt) {
  const n = new AbortController(), s = setTimeout(() => n.abort(), e);
  try {
    const a = await t(i, { credentials: "omit", headers: { Accept: "application/json" }, signal: n.signal });
    if (!a.ok) throw new Error(`the server answered ${a.status}`);
    return se(y(y(await a.json()).payload));
  } finally {
    clearTimeout(s);
  }
}
function ie(i, t) {
  return (t.dark ? i.variables?.dark : i.variables?.light) ?? {};
}
const ae = 2e3, re = 150;
class oe {
  capabilities = { look: !0 };
  svg = null;
  pack = null;
  current = null;
  moveTimer = null;
  mount(t, e) {
    const n = new DOMParser().parseFromString(e.svg, "image/svg+xml"), s = n.documentElement;
    if (s.localName !== "svg" || n.querySelector("parsererror") !== null)
      throw new Error(`The pack "${e.manifest.id}" has no readable SVG`);
    const a = document.importNode(s, !0);
    a.setAttribute("aria-hidden", "true"), a.setAttribute("focusable", "false"), t.replaceChildren(a), a.addEventListener("animationend", () => this.endMove()), this.svg = a, this.pack = e, this.current = null;
  }
  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Zt(t, this.pack.manifest);
    e === null || e === this.current || (this.current = e, this.endMove(), this.svg.setAttribute("data-state", e));
  }
  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(t) {
    const e = this.pack?.manifest.moves?.[t]?.duration;
    this.svg === null || typeof e != "number" || !(e > 0) || (this.endMove(), this.svg.setAttribute("data-move", t), this.moveTimer = setTimeout(() => this.endMove(), Math.min(e, ae) + re));
  }
  endMove() {
    this.moveTimer !== null && clearTimeout(this.moveTimer), this.moveTimer = null, this.svg?.removeAttribute("data-move");
  }
  setModifiers(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Object.keys(t).filter((n) => t[n]).sort();
    this.svg.setAttribute("data-modifiers", e.join(" ")), (t.paused || t.reduced) && this.endMove();
    for (const [n, s] of Object.entries(ie(this.pack.manifest, t)))
      this.svg.style.setProperty(n, s);
  }
  /** The offsets, in seconds, that put this person's idle life out of step with everybody else's (the pack uses them as animation delays). */
  setLifeOffsets(t, e) {
    this.svg !== null && (this.svg.style.setProperty("--life-a", t.toFixed(1)), this.svg.style.setProperty("--life-b", e.toFixed(1)));
  }
  /** The direction of the gaze, -1..1 on both axes. */
  look(t, e) {
    this.svg === null || this.pack?.manifest.look === void 0 || (this.svg.style.setProperty("--look-x", t.toFixed(2)), this.svg.style.setProperty("--look-y", e.toFixed(2)));
  }
  destroy() {
    this.endMove(), this.svg?.remove(), this.svg = null, this.pack = null, this.current = null;
  }
}
const V = "admin-mascot", le = 1500, ce = 3, he = 6, ue = 200;
function G(i, t, e) {
  return Math.min(Math.max(i, t), Math.max(t, e));
}
function de(i, t) {
  const e = document.documentElement, n = t >= e.clientHeight / 2, s = i >= e.clientWidth / 2;
  return n ? s ? "bottom-right" : "bottom-left" : s ? "top-right" : "top-left";
}
function fe(i, t) {
  if ("adoptedStyleSheets" in i && typeof CSSStyleSheet < "u" && "replaceSync" in CSSStyleSheet.prototype) {
    i.adoptedStyleSheets = t.map((e) => {
      const n = new CSSStyleSheet();
      return n.replaceSync(e), n;
    });
    return;
  }
  for (const e of t) {
    const n = document.createElement("style");
    n.textContent = e, i.append(n);
  }
}
class me extends HTMLElement {
  /** Called when the person picks a menu item. */
  onAction = null;
  /** Called with the corner the person dropped the character at, when it is another than the one it stood in. */
  onMove = null;
  /** Called with the id of a project item of the "event" kind. */
  onSelect = null;
  /** Called when one of the element's own handlers throws; without it the error goes on to the page. */
  onError = null;
  /** Called once for a series of three clicks on the character; only while the series is counted (setPoke). */
  onPoke = null;
  #e = new oe();
  #i = null;
  #n = null;
  #a = "bottom-right";
  #t = !1;
  #r = null;
  /** The click that ends a drag is not a press of the button, so the menu does not open on it. */
  #s = !1;
  #c = null;
  /**
   * The character often stands over a link or an image of the page, and the browser then starts its own drag of that
   * link on the first move and cancels the pointer. A press on the character must not hand the pointer over to it.
   */
  #v = (t) => t.preventDefault();
  #f = null;
  #x = null;
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #T = null;
  #M = null;
  #b = [];
  #S = !1;
  #h = null;
  #y = null;
  #k = null;
  #w = null;
  #m = null;
  #p = null;
  #d = null;
  #A = null;
  #E = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(t) {
    const e = this.shadowRoot;
    e.replaceChildren(), fe(e, [Ct, t.pack.css]), this.setAttribute("data-testid", "mascot"), this.setCorner(t.corner), this.setAttribute("data-size", t.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("data-testid", "mascot-bubble");
    const a = document.createElement("span");
    a.setAttribute("role", "status"), a.setAttribute("aria-live", "polite"), a.setAttribute("data-testid", "mascot-bubble-notice");
    const r = document.createElement("span");
    r.setAttribute("aria-hidden", "true"), r.setAttribute("data-testid", "mascot-bubble-chatter"), s.append(a, r);
    const o = document.createElement("button");
    o.type = "button", o.className = "trigger", o.setAttribute("data-testid", "mascot-menu-button"), o.setAttribute("aria-haspopup", "menu"), o.setAttribute("aria-expanded", "false"), o.setAttribute("aria-label", t.labels.open), o.addEventListener("click", this.#u((f) => this.#_(f))), o.addEventListener("pointerdown", this.#u((f) => this.#I(f))), o.addEventListener("pointermove", this.#u((f) => this.#F(f))), o.addEventListener("pointerup", this.#u((f) => this.#g(f, !0))), o.addEventListener("pointercancel", this.#u((f) => this.#g(f, !1)));
    const u = document.createElement("div");
    u.className = "character", u.setAttribute("data-testid", "mascot-character"), o.append(u);
    const h = document.createElement("div");
    h.className = "menu", h.setAttribute("role", "menu"), h.setAttribute("data-testid", "mascot-menu"), h.hidden = !0, h.addEventListener("keydown", this.#u((f) => this.#z(f)));
    const l = this.#q(t.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), b = this.#q(t.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), p = this.#q(t.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), x = this.#q(t.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), g = document.createElement("a");
    g.className = "item", g.setAttribute("role", "menuitem"), g.setAttribute("data-testid", "mascot-menu-settings"), g.textContent = t.labels.settings, g.addEventListener("click", this.#u(() => this.closeMenu()));
    const v = this.#q(t.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    h.append(l, b, p, x, g, v);
    const d = document.createElement("button");
    d.type = "button", d.className = "restore", d.hidden = !0, d.setAttribute("data-testid", "mascot-restore"), d.setAttribute("aria-label", t.labels.show), d.addEventListener("click", this.#u(() => this.onAction?.("show"))), n.append(s, o, h, d), e.append(n), this.#i = n, this.#n = o, this.#f = u, this.#x = s, this.#T = a, this.#M = r, this.#h = h, this.#y = d, this.#k = l, this.#w = b, this.#m = p, this.#p = x, this.#d = g, this.#e.mount(u, t.pack), this.setPrefs(t.prefs), this.setCapabilities(t.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(t.items ?? []), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
  }
  render(t, e) {
    this.setAttribute("data-state", t);
    const n = Object.keys(e).filter((s) => e[s]).sort();
    this.setAttribute("data-modifiers", n.join(" ")), this.#e.play(t), this.#e.setModifiers(e);
  }
  setCorner(t) {
    this.#a = t, this.setAttribute("data-corner", t);
  }
  setSize(t) {
    this.setAttribute("data-size", t);
  }
  /** Whether the person may take the character by the pointer and drop it in another corner. */
  setDraggable(t) {
    this.#t = t, this.toggleAttribute("data-draggable", t), t || this.#N(!1);
  }
  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(t) {
    if (this.#w !== null && (this.#w.hidden = !t.quiet), this.#m !== null && (this.#m.hidden = !t.dnd), this.#p !== null && (this.#p.hidden = !t.dnd), this.#d !== null) {
      const e = t.settingsHref;
      this.#d.hidden = e === null, e === null ? this.#d.removeAttribute("href") : this.#d.href = e;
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
    const e = Number.parseFloat(getComputedStyle(this).getPropertyValue("--mascot-gap")) || 16, n = document.documentElement.clientHeight - e;
    return { left: t.left, right: t.right, top: n - t.height, bottom: n };
  }
  look(t, e) {
    this.#e.look(t, e);
  }
  /** A short pose of the character; the pack skips one it does not draw. */
  move(t) {
    this.#e.move(t);
  }
  /** Puts this person's idle life out of step with everybody else's. */
  setLifeOffsets(t, e) {
    this.#e.setLifeOffsets(t, e);
  }
  /**
   * Whether a series of three clicks is counted and told to `onPoke`. With it
   * off a click only opens and closes the menu, as in the first release.
   */
  setPoke(t) {
    this.#S = t, t || (this.#b = []);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const t = this.#f?.getBoundingClientRect();
    return t === void 0 || t.width === 0 && t.height === 0 ? null : { x: t.left + t.width / 2, y: t.top + t.height / 2 };
  }
  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(t) {
    const e = this.#h;
    if (e === null) return;
    for (const s of Array.from(e.querySelectorAll("[data-custom]"))) s.remove();
    if (t.length === 0) return;
    const n = document.createElement("div");
    n.className = "separator", n.setAttribute("role", "separator"), n.setAttribute("data-custom", ""), n.setAttribute("data-testid", "mascot-menu-separator"), e.prepend(...t.map((s) => this.#P(s)), n);
  }
  setPrefs(t) {
    this.#k?.setAttribute("aria-checked", String(t.paused)), this.#w?.setAttribute("aria-checked", String(t.quiet)), this.toggleAttribute("data-hidden", t.hidden), this.#n !== null && (this.#n.hidden = t.hidden), this.#y !== null && (this.#y.hidden = !t.hidden), t.hidden && (this.closeMenu(), this.#l());
  }
  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(t, e = 4500, n = !1) {
    this.#x === null || this.#T === null || this.#M === null || this.hasAttribute("data-hidden") || (this.#A !== null && clearTimeout(this.#A), this.#T.textContent = n ? "" : t, this.#M.textContent = n ? t : "", this.#x.toggleAttribute("data-decorative", n), this.#x.setAttribute("data-visible", ""), this.#A = setTimeout(() => this.#l(), e));
  }
  closeMenu(t = !1) {
    this.#h === null || this.#h.hidden || (this.#h.hidden = !0, this.#n?.setAttribute("aria-expanded", "false"), this.#E !== null && document.removeEventListener("pointerdown", this.#E, !0), this.#E = null, t && this.#n?.focus());
  }
  /** Whoever takes the element out of the page, the press and the glide end with it. */
  disconnectedCallback() {
    this.#L();
  }
  destroy() {
    this.#L(), this.closeMenu(), this.#l(), this.#e.destroy(), this.remove();
  }
  #u(t) {
    return (...e) => {
      try {
        t(...e);
      } catch (n) {
        if (this.onError === null) throw n;
        this.onError(n);
      }
    };
  }
  #q(t, e, n, s) {
    const a = document.createElement("button");
    return a.type = "button", a.className = "item", a.setAttribute("role", n), a.setAttribute("data-testid", e), a.textContent = t, a.addEventListener(
      "click",
      this.#u(() => {
        this.onAction?.(s), (s === "hide" || s === "dnd-hour" || s === "dnd-day") && this.closeMenu();
      })
    ), a;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #P(t) {
    const e = document.createElement(t.href !== null ? "a" : "button");
    return e.className = "item", e.setAttribute("role", "menuitem"), e.setAttribute("data-custom", ""), e.setAttribute("data-testid", `mascot-menu-item-${t.id}`), e.textContent = t.label, e instanceof HTMLAnchorElement && t.href !== null ? (e.href = t.href, t.newTab && (e.target = "_blank", e.rel = "noopener noreferrer"), e.addEventListener("click", this.#u(() => this.closeMenu(t.newTab)))) : e instanceof HTMLButtonElement && (e.type = "button", e.addEventListener(
      "click",
      this.#u(() => {
        this.closeMenu(!0), this.onSelect?.(t.id);
      })
    )), e;
  }
  #D() {
    return Array.from(this.#h?.querySelectorAll(".item") ?? []).filter((t) => !t.hidden);
  }
  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #_(t) {
    if (this.#s) {
      this.#s = !1, t.preventDefault();
      return;
    }
    if (this.#S && t.detail > 0) {
      const e = Date.now();
      if (this.#b = [...this.#b.filter((n) => e - n <= le), e], this.#b.length >= ce) {
        this.#b = [], this.closeMenu(), this.onPoke?.();
        return;
      }
    }
    this.#R();
  }
  #I(t) {
    if (!(!this.#t || !t.isPrimary || t.button !== 0 || this.#r !== null)) {
      this.#r = { pointer: t.pointerId, x: t.clientX, y: t.clientY, dragging: !1, box: null, dx: 0, dy: 0 }, document.addEventListener("dragstart", this.#v, !0);
      try {
        this.#n?.setPointerCapture(t.pointerId);
      } catch {
      }
    }
  }
  #F(t) {
    const e = this.#r;
    if (e === null || t.pointerId !== e.pointer) return;
    const n = t.clientX - e.x, s = t.clientY - e.y;
    if (!e.dragging) {
      if (Math.hypot(n, s) < he) return;
      this.#o(e);
    }
    const a = e.box, r = this.#i;
    if (a === null || r === null) return;
    const o = document.documentElement;
    e.dx = G(n, -a.left, o.clientWidth - a.right), e.dy = G(s, -a.top, o.clientHeight - a.bottom), r.style.transform = `translate(${e.dx}px, ${e.dy}px)`;
  }
  #o(t) {
    t.dragging = !0, t.box = this.getBoundingClientRect(), this.#C(), this.closeMenu(), this.#l(), this.setAttribute("data-dragging", "");
  }
  #g(t, e) {
    this.#r === null || t.pointerId !== this.#r.pointer || this.#N(e);
  }
  /** Ends a press. A drag that was dropped goes to the nearest corner, one that was cancelled goes back to where it stood. */
  #N(t) {
    const e = this.#r;
    if (e === null) return;
    this.#r = null, document.removeEventListener("dragstart", this.#v, !0);
    try {
      this.#n?.releasePointerCapture(e.pointer);
    } catch {
    }
    const n = e.box;
    if (!e.dragging || n === null) return;
    this.removeAttribute("data-dragging"), this.#s = !0, setTimeout(() => {
      this.#s = !1;
    }, 0);
    const s = n.left + e.dx, a = n.top + e.dy, r = t ? de(s + n.width / 2, a + n.height / 2) : this.#a;
    r !== this.#a && (this.setCorner(r), this.onMove?.(r));
    const o = this.getBoundingClientRect();
    this.#U(s - o.left, a - o.top);
  }
  #L() {
    this.#r = null, document.removeEventListener("dragstart", this.#v, !0), this.#C();
  }
  /** The character glides from where it was dropped to where its corner is. */
  #U(t, e) {
    const n = this.#i;
    if (n === null) return;
    this.#C();
    const s = (this.getAttribute("data-modifiers") ?? "").split(" ").includes("reduced");
    if (t === 0 && e === 0 || s) {
      n.style.transform = "";
      return;
    }
    n.style.transform = `translate(${t}px, ${e}px)`, n.getBoundingClientRect(), n.setAttribute("data-settling", ""), n.style.transform = "", this.#c = setTimeout(() => this.#C(), ue + 50);
  }
  #C() {
    this.#c !== null && clearTimeout(this.#c), this.#c = null, this.#i?.removeAttribute("data-settling");
  }
  #R() {
    if (this.#h !== null) {
      if (!this.#h.hidden) {
        this.closeMenu();
        return;
      }
      this.#l(), this.#h.hidden = !1, this.#n?.setAttribute("aria-expanded", "true"), this.#D()[0]?.focus(), this.#E = this.#u((t) => {
        t.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#E, !0);
    }
  }
  #z(t) {
    const e = this.#D(), n = this.shadowRoot?.activeElement, s = e.indexOf(n);
    t.key === "Escape" ? (t.preventDefault(), this.closeMenu(!0)) : t.key === "ArrowDown" ? (t.preventDefault(), e[(s + 1) % e.length]?.focus()) : t.key === "ArrowUp" ? (t.preventDefault(), e[(s - 1 + e.length) % e.length]?.focus()) : t.key === "Home" ? (t.preventDefault(), e[0]?.focus()) : t.key === "End" ? (t.preventDefault(), e[e.length - 1]?.focus()) : t.key === " " && n instanceof HTMLAnchorElement ? (t.preventDefault(), n.click()) : t.key === "Tab" && this.closeMenu();
  }
  #l() {
    this.#A !== null && clearTimeout(this.#A), this.#A = null, this.#x?.removeAttribute("data-visible");
  }
}
function pe() {
  customElements.get(V) === void 0 && customElements.define(V, me);
}
const at = "admin-mascot:prefs:v1", rt = "admin-mascot:welcome-at:v1", J = { quiet: null, paused: null, hidden: null, corner: null, seen: [] };
function _() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function F(i) {
  return typeof i == "boolean" ? i : null;
}
function ge() {
  try {
    const i = JSON.parse(_()?.getItem(at) ?? "null");
    if (typeof i != "object" || i === null) return { ...J };
    const t = i;
    return {
      quiet: F(t.quiet),
      paused: F(t.paused),
      hidden: F(t.hidden),
      corner: H(t.corner),
      seen: Array.isArray(t.seen) ? t.seen.filter((e) => typeof e == "string") : []
    };
  } catch {
    return { ...J };
  }
}
function be(i) {
  try {
    _()?.setItem(at, JSON.stringify(i));
  } catch {
  }
}
function ye() {
  try {
    const i = Number(_()?.getItem(rt));
    return Number.isFinite(i) && i > 0 ? i : null;
  } catch {
    return null;
  }
}
function ve(i) {
  try {
    _()?.setItem(rt, String(i));
  } catch {
  }
}
function ke(i, t = !1, e = "bottom-right") {
  return {
    enabled: i.enabled !== !1,
    quiet: typeof i.quiet == "boolean" ? i.quiet : t,
    paused: i.paused === !0,
    corner: H(i.corner) ?? e,
    seen: Array.isArray(i.seen) ? i.seen.filter((n) => typeof n == "string") : []
  };
}
class we {
  #e;
  #i;
  #n;
  #a;
  #t;
  #r;
  #s;
  #c = Promise.resolve();
  constructor(t) {
    this.#e = t.api, this.#i = t.server, this.#n = t.quietForced, this.#a = t.locked, this.#t = { ...t.local, seen: [...t.local.seen] }, this.#r = t.onChange, this.#s = t.save ?? be;
  }
  view() {
    return {
      quiet: this.#n || (this.canQuiet ? this.#t.quiet ?? this.#i.quiet : this.#i.quiet),
      paused: this.#t.paused ?? this.#i.paused,
      hidden: this.#t.hidden ?? !this.#i.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#n && !this.#a;
  }
  /** The corner in force: the person's own drag while it stands, the server's value otherwise. A locked panel has only the administrator's. */
  get corner() {
    return this.#a ? this.#i.corner : this.#t.corner ?? this.#i.corner;
  }
  /** Whether the person may move the mascot: not when the administrator has locked the personal settings. */
  get canMove() {
    return !this.#a;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#e !== null;
  }
  isSeen(t) {
    return this.#i.seen.includes(t) || this.#t.seen.includes(t);
  }
  /**
   * The settings as the server holds them now. `saved` is true right after the person saved them on the screen: a corner
   * chosen there is newer than a drop the server once refused, so the browser lets that one go.
   */
  reload(t, e = !1) {
    e && this.#t.corner !== null && t.server.corner !== this.#i.corner && (this.#t.corner = null, this.#s(this.#t)), this.#e = t.api, this.#i = t.server, this.#n = t.quietForced, this.#a = t.locked, this.#r(this.view());
  }
  toggle(t) {
    t === "quiet" && !this.canQuiet || this.#v(t, !this.view()[t]);
  }
  setHidden(t) {
    this.#v("hidden", t);
  }
  /** Where the person dropped the mascot. Like the other choices: shown at once, kept in the browser until the server has it. */
  setCorner(t) {
    if (!(!this.canMove || t === this.corner)) {
      if (this.#t.corner = t, this.#r(this.view()), this.#e === null) {
        this.#s(this.#t);
        return;
      }
      this.#f({ corner: t }, { key: "corner", value: t });
    }
  }
  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(t) {
    this.isSeen(t) || (this.#t.seen = [...this.#t.seen, t], this.#s(this.#t), this.#e !== null && this.#f({ seen: [t] }, null));
  }
  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(t) {
    return this.#e === null ? Promise.resolve() : this.#f({ dnd_until: t }, null);
  }
  /** Resolves when every write sent so far has been answered. */
  settled() {
    return this.#c;
  }
  #v(t, e) {
    if (this.#t[t] = e, this.#r(this.view()), this.#e === null) {
      this.#s(this.#t);
      return;
    }
    const n = t === "hidden" ? { enabled: !e } : { [t]: e };
    this.#f(n, { key: t, value: e });
  }
  #f(t, e) {
    const n = this.#e;
    return this.#c = this.#c.then(async () => {
      const s = n === null ? null : await n.put(t);
      if (s === null) {
        this.#s(this.#t);
        return;
      }
      this.#i = ke(s, this.#i.quiet, this.#i.corner), e !== null && this.#t[e.key] === e.value && (this.#t[e.key] = null, this.#s(this.#t));
      const a = this.#t.seen.filter((r) => !this.#i.seen.includes(r));
      a.length !== this.#t.seen.length && (this.#t.seen = a, this.#s(this.#t)), this.#r(this.view());
    }), this.#c;
  }
}
function Ae(i) {
  for (const t of document.cookie.split("; ")) {
    const e = t.indexOf("=");
    if (e > 0 && t.slice(0, e) === i) return t.slice(e + 1);
  }
  return null;
}
function xe() {
  const i = Ae("XSRF-TOKEN");
  if (i !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(i) };
    } catch {
      return {};
    }
  const t = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return t ? { "X-CSRF-TOKEN": t } : {};
}
class Me {
  constructor(t, e) {
    this.base = t, this.locale = e;
  }
  base;
  locale;
  get() {
    return this.#e("GET", "show");
  }
  put(t) {
    return this.#e("PUT", "update", t);
  }
  async #e(t, e, n) {
    try {
      const s = await fetch(`${this.base}/${e}`, {
        method: t,
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Admin-Locale": this.locale(),
          ...n === void 0 ? {} : { "Content-Type": "application/json", ...xe() }
        },
        ...n === void 0 ? {} : { body: JSON.stringify(n) }
      });
      if (!s.ok) return null;
      const a = await s.json(), r = typeof a == "object" && a !== null ? a.payload : null, o = typeof r == "object" && r !== null ? r.prefs : null;
      return typeof o == "object" && o !== null && !Array.isArray(o) ? o : null;
    } catch {
      return null;
    }
  }
}
function Se(i, t, e) {
  return i.height <= 0 || i.right <= t.left || i.left >= t.right || i.top + i.height <= t.top ? 0 : Math.max(0, Math.ceil(t.bottom - (i.top - e)));
}
function Ee(i, t, e) {
  return i.reduce((n, s) => Math.max(n, Se(s, t, e)), 0);
}
const Z = "(prefers-reduced-motion: reduce)", qe = 1e3, Te = ".uid-toast-list", Ce = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', Oe = 8, Le = 120, Pe = 3600 * 1e3, tt = 60, De = /* @__PURE__ */ new Set([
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
function et(i) {
  return { enabled: i.enabled, quiet: i.quiet, paused: i.paused, corner: i.corner, seen: i.seen };
}
function st(i, t) {
  return i.api === null ? null : new Me(i.api, () => t.locale);
}
function _e() {
  const i = navigator, t = i.userAgentData?.platform ?? i.platform ?? "";
  return /mac|iphone|ipad/i.test(t) ? "⌘K" : "Ctrl+K";
}
class Ie {
  #e;
  #i;
  #n;
  #a;
  #t;
  #r;
  #s = null;
  #c = null;
  #v = 0;
  #f = 0;
  #x = null;
  #T = null;
  #M = [];
  #b = null;
  #S = null;
  #h = null;
  #y = null;
  #k = null;
  #w = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #m = 0;
  #p = null;
  #d = !1;
  #A = !1;
  /** The pack in the element, or the one about to be: the built-in one until another has come. */
  #E = j;
  /** Whether the first pack has come and the mascot has started. */
  #u = !1;
  /** The address of the pack asked for; `undefined` before the first look at the config. A failed address is not asked again. */
  #q = void 0;
  /** Counts the choices of a pack, so that an answer that comes late for an earlier choice is dropped. */
  #P = 0;
  #D;
  #_;
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #I = !0;
  constructor(t, e, n, s = {}) {
    const a = s.random ?? Math.random;
    this.#e = t, this.#i = n, this.#n = e, this.#_ = a, this.#D = s.loadPack ?? ((o) => ne(o)), this.#a = new At(e.phrases, () => t.locale, a), this.#t = new we({
      api: st(e, t),
      server: et(e),
      quietForced: e.quietForced,
      locked: e.locked,
      local: ge(),
      onChange: (o) => this.#o(() => this.#it(o))()
    });
    const r = this.#t.view();
    this.#r = ht({
      now: Date.now(),
      authenticated: t.session.authenticated,
      lastWelcomeAt: ye(),
      quiet: r.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#t.isSeen("search"),
      hidden: document.hidden,
      modifiers: {
        dark: t.theme === "dark",
        disguise: t.session.impersonating || t.session.rolePreview,
        reduced: window.matchMedia(Z).matches,
        paused: r.paused || document.hidden
      }
    });
  }
  start() {
    this.#K(), this.#N();
  }
  /**
   * Everything after the first pack is in hand: the character is drawn, the Director is fed and the listeners are
   * on. A pack from the server makes this wait for it, so that the greeting does not go to a character that is not
   * there yet.
   */
  #F() {
    this.#U(), this.#l({ type: "tick" }), this.#T = this.#e.events.onAny(
      this.#o((s, a) => {
        De.has(s) && this.#l({ type: "event", name: s, payload: a });
      })
    ), this.#e.page !== null && this.#l({ type: "event", name: "page:enter", payload: { kind: this.#e.page } }), this.#g(window, "online", () => this.#l({ type: "online", online: !0 })), this.#g(window, "offline", () => this.#l({ type: "online", online: !1 })), this.#g(document, "visibilitychange", () => this.#Q());
    const t = window.matchMedia(Z), e = this.#o(() => this.#l({ type: "modifier", name: "reduced", on: t.matches }));
    t.addEventListener("change", e), this.#M.push(() => t.removeEventListener("change", e));
    const n = { passive: !0, capture: !0 };
    this.#g(window, "pointermove", (s) => {
      this.#B(), this.#at(s);
    }, n), this.#g(window, "pointerdown", () => this.#B(), n), this.#g(window, "keydown", () => this.#B(), n), this.#G();
  }
  stop() {
    if (!this.#d) {
      this.#d = !0, this.#T?.(), this.#T = null, this.#S?.disconnect(), this.#S = null, this.#b = null, this.#y?.disconnect(), this.#y = null, this.#h = null, this.#k !== null && clearTimeout(this.#k), this.#k = null, cancelAnimationFrame(this.#w), this.#p !== null && clearTimeout(this.#p), this.#p = null, this.#c !== null && clearTimeout(this.#c), this.#c = null, cancelAnimationFrame(this.#f);
      for (const t of this.#M.splice(0)) t();
      this.#R();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(t, e = !1) {
    if (this.#d) return;
    e && (this.#m = 0);
    const n = it(t);
    this.#n = n, this.#a.setBooks(n.phrases), this.#N(), this.#K(), this.#I = e;
    try {
      this.#t.reload({ api: st(n, this.#e), server: et(n), quietForced: n.quietForced, locked: n.locked }, e);
    } finally {
      this.#I = !0;
    }
    const s = this.#s;
    s !== null && (this.#C(s), s.setSize(n.size), s.setCapabilities(this.#j()), s.setItems(this.#H()), s.setPoke(this.#X()), s.hidden = !this.#z()), this.#l({ type: "tick" });
  }
  crash(t) {
    if (this.#A) return;
    this.#A = !0;
    try {
      this.stop();
    } catch {
    }
    const e = t instanceof Error ? t.message : String(t);
    this.#e.warn(`The mascot stopped after an error: ${e}`), this.#i.crashed();
  }
  /** Every callback the runtime hands out goes through here, so that one failure ends the mascot and not the page. */
  #o(t) {
    return (...e) => {
      try {
        t(...e);
      } catch (n) {
        this.crash(n);
      }
    };
  }
  #g(t, e, n, s) {
    const a = this.#o(n);
    t.addEventListener(e, a, s), this.#M.push(() => t.removeEventListener(e, a, s));
  }
  /**
   * Puts the pack the config names in place. The built-in character is there at once, as it always was. Any other
   * comes from the server: until it has, the character is not drawn, and when it cannot be had (the server says
   * no, the answer is not a pack) the built-in one is drawn instead and the console says why.
   */
  #N() {
    const t = this.#n.pack.url;
    if (t === this.#q) return;
    this.#q = t;
    const e = ++this.#P;
    if (t === null) {
      this.#L(j);
      return;
    }
    this.#D(t).then(
      this.#o((n) => {
        e === this.#P && this.#L(n);
      }),
      this.#o((n) => {
        e === this.#P && (this.#e.warn(`The pack ${this.#n.pack.id} was not loaded, the built-in one is shown: ${n instanceof Error ? n.message : String(n)}`), this.#L(j));
      })
    );
  }
  /** The first pack starts the mascot; a later one takes the place of the character that is drawn. */
  #L(t) {
    if (!this.#d) {
      if (this.#R(), this.#E = t, this.#a.setPack(t.manifest.phrases ?? {}), !this.#u) {
        this.#u = !0, this.#F();
        return;
      }
      this.#U(), this.#O();
    }
  }
  #U() {
    if (this.#s !== null || this.#d) return;
    pe();
    const t = document.createElement("admin-mascot");
    t.onAction = this.#o((e) => this.#et(e)), t.onSelect = this.#o((e) => this.#tt(e)), t.onError = (e) => this.crash(e), t.onPoke = this.#o(() => this.#l({ type: "poke" })), t.onMove = this.#o((e) => this.#t.setCorner(e)), t.hidden = !this.#z(), document.body.append(t), t.mount({
      pack: this.#E,
      corner: this.#t.corner,
      size: this.#n.size,
      prefs: this.#Y(),
      capabilities: this.#j(),
      items: this.#H(),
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
    }), this.#s = t, t.setLifeOffsets(this.#_() * tt, this.#_() * tt), t.setPoke(this.#X()), t.setDraggable(this.#t.canMove), t.render(this.#r.state, this.#r.modifiers);
  }
  /** Puts the character in the corner in force and lets it be taken from there only where the person may move it. */
  #C(t) {
    t.setCorner(this.#t.corner), t.setDraggable(this.#t.canMove), this.#O();
  }
  #R() {
    this.#s?.destroy(), this.#s = null;
  }
  #z() {
    return this.#n.showOnLogin || this.#e.page !== null && this.#e.page !== "login";
  }
  #l(t) {
    if (this.#d) return;
    const e = this.#r, n = ut(e, t, Date.now(), this.#Z());
    this.#r = n.state, t.type === "event" && t.name === "auth:change" && !n.state.authenticated && (this.#n = { ...this.#n, menu: { items: [], dropped: 0 }, api: null, screen: null }), this.#s !== null && (t.type === "event" && t.name === "page:enter" && (this.#s.hidden = !this.#z()), t.type === "event" && t.name === "auth:change" && (this.#s.setItems(this.#H()), this.#s.setCapabilities(this.#j())), (n.state.state !== e.state || !ze(n.state, e)) && this.#s.render(n.state.state, n.state.modifiers)), t.type === "event" && t.name === "toast" && this.#V();
    for (const s of n.effects) this.#J(s);
    this.#c !== null && clearTimeout(this.#c), this.#c = null, n.wakeAt !== null && (this.#c = setTimeout(
      this.#o(() => this.#l({ type: "tick" })),
      Math.max(0, n.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #V() {
    if (typeof ResizeObserver > "u") return;
    const t = document.querySelector(Te);
    t === null || t === this.#b || (this.#S?.disconnect(), this.#b = t, this.#S = new ResizeObserver(this.#o(() => this.#O())), this.#S.observe(t), this.#O());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #G() {
    if (typeof MutationObserver > "u") return;
    const t = this.#o(() => {
      this.#k = null;
      const a = document.querySelector(Ce);
      a !== this.#h && (this.#y?.disconnect(), this.#y = null, this.#h = a, a !== null && typeof ResizeObserver < "u" && (this.#y = new ResizeObserver(this.#o(() => this.#O())), this.#y.observe(a))), this.#O();
    }), e = () => {
      this.#k === null && (this.#k = setTimeout(t, Le));
    }, n = new MutationObserver(this.#o(e));
    n.observe(document.body, { childList: !0, subtree: !0 }), this.#M.push(() => n.disconnect());
    const s = () => {
      this.#h === null || this.#w !== 0 || (this.#w = requestAnimationFrame(this.#o(() => {
        this.#w = 0, this.#O();
      })));
    };
    this.#g(window, "scroll", s, { passive: !0, capture: !0 }), this.#g(window, "resize", s, { passive: !0 }), e();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #O() {
    const t = this.#s;
    if (t === null) return;
    const e = t.naturalBox(), n = [];
    for (const s of [this.#b, this.#h]) {
      if (s === null || !s.isConnected) continue;
      const a = s.getBoundingClientRect();
      n.push({ left: a.left, right: a.right, top: a.top, height: a.height });
    }
    t.setLift(e === null ? 0 : Ee(n, e, Oe));
  }
  #J(t) {
    if (t.type === "persist") {
      ve(t.lastWelcomeAt);
      return;
    }
    if (t.type === "seen") {
      this.#t.markSeen(t.hint);
      return;
    }
    if (t.type === "move") {
      this.#s?.move(t.move);
      return;
    }
    const e = (this.#e.user?.name ?? "").trim().split(/\s+/)[0] ?? "", n = this.#a.get(t.phrase, { name: e, key: _e() }, this.#W() !== "plain");
    this.#s?.say(n, void 0, t.phrase.startsWith("grumble."));
  }
  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #W() {
    const t = this.#n.director.profile;
    return t === "lively" && !this.#a.native("grumble.wait") ? "calm" : t;
  }
  #Z() {
    return { ...this.#n.director, profile: this.#W() };
  }
  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #X() {
    return this.#W() === "lively" && !this.#n.director.disabled.includes("poke");
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #H() {
    return this.#r.authenticated ? vt(this.#n.menu.items, this.#e.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #j() {
    const t = this.#r.authenticated && this.#t.remote, e = this.#n.screen, n = t && e !== null ? W(`${this.#e.base}/screens/${e}`, location.href) : null;
    return { quiet: this.#t.canQuiet, dnd: t, settingsHref: n };
  }
  #K() {
    this.#n.menu.dropped > 0 && this.#e.warn(`${this.#n.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #tt(t) {
    window.dispatchEvent(new CustomEvent(mt, { detail: { id: t } }));
  }
  #et(t) {
    t === "pause" ? this.#t.toggle("paused") : t === "quiet" ? this.#t.toggle("quiet") : t === "hide" ? this.#t.setHidden(!0) : t === "show" ? this.#st() : this.#nt(t === "dnd-hour" ? Date.now() + Pe : Ne());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #st() {
    this.#m > 0 && (this.#m = 0, this.#t.suspendUntil(null), this.#$()), this.#t.view().hidden && this.#t.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #nt(t) {
    this.#t.suspendUntil(t), this.#m = t, this.#$();
  }
  #$() {
    this.#p !== null && clearTimeout(this.#p), this.#p = null;
    const t = this.#m - Date.now();
    t > 0 ? this.#p = setTimeout(
      this.#o(() => {
        this.#m = 0, this.#$();
      }),
      t
    ) : this.#m = 0, this.#s?.setPrefs(this.#Y());
  }
  #Y(t = this.#t.view()) {
    return this.#m > 0 ? { ...t, hidden: !0 } : t;
  }
  #it(t) {
    this.#d || (this.#s?.setPrefs(this.#Y(t)), this.#s?.setCapabilities(this.#j()), this.#s !== null && this.#C(this.#s), this.#l({ type: "quiet", on: t.quiet, announce: this.#I && this.#t.canQuiet }), this.#Q());
  }
  #Q() {
    this.#l({ type: "hidden", on: document.hidden }), this.#l({ type: "modifier", name: "paused", on: this.#t.view().paused || document.hidden });
  }
  #B() {
    const t = Date.now();
    t - this.#v < qe || (this.#v = t, this.#l({ type: "activity" }));
  }
  #at(t) {
    this.#x = { x: t.clientX, y: t.clientY }, !(this.#f !== 0 || this.#r.modifiers.reduced) && (this.#f = requestAnimationFrame(
      this.#o(() => {
        this.#f = 0;
        const e = this.#x, n = this.#s?.center() ?? null;
        if (e === null || n === null) return;
        const s = e.x - n.x, a = e.y - n.y, r = Math.hypot(s, a);
        if (r < 1) return this.#s?.look(0, 0);
        const o = Math.min(1, r / 160);
        this.#s?.look(s / r * o, a / r * o);
      })
    ));
  }
}
function Ne() {
  const i = /* @__PURE__ */ new Date();
  return i.setHours(24, 0, 0, 0), i.getTime();
}
function ze(i, t) {
  return Object.keys(i.modifiers).every((n) => i.modifiers[n] === t.modifiers[n]);
}
function Ue(i, t, e, n = {}) {
  const s = new Ie(i, it(t), e, n);
  try {
    s.start();
  } catch (a) {
    s.crash(a);
  }
  return { stop: () => s.stop(), apply: (a, r) => s.apply(a, r) };
}
export {
  Ue as start
};
