const At = ["plain", "calm", "lively"], W = /* @__PURE__ */ new Set(["privacy", "danger", "offline", "error", "blocked", "lost"]), O = {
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
}, Mt = {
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
}, z = {
  profile: "plain",
  character: Mt,
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3,
  hintDelayMs: 6e3,
  disabled: [],
  signalPhrases: !1,
  concernEveryMs: 30 * 6e4
};
function Et(i) {
  return {
    state: "idle",
    modifiers: { disguise: !1, dark: !1, reduced: !1, paused: !1, life: !1, concern: !1, ...i.modifiers },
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
    lines: 0,
    concern: /* @__PURE__ */ new Map(),
    concernLineNextAt: 0
  };
}
function St(i) {
  let t = null;
  for (const e of i.concern.values()) {
    if (e === "error") return "error";
    t = "warning";
  }
  return t;
}
function S(i, t) {
  return i.name === t ? i.payload : null;
}
function Ct(i, t, e, n = z) {
  const s = {
    ...i,
    modifiers: { ...i.modifiers },
    requests: { ...i.requests },
    cooldownUntil: { ...i.cooldownUntil },
    concern: new Map(i.concern)
  }, r = [];
  let a = null, o = !1, l = !1, h = !1, f = !1, b = !1;
  s.moment !== null && e >= s.moment.until && (s.moment = null);
  const c = (u) => n.disabled.includes(u), k = (u) => s.quiet || e < s.cooldownUntil.speak ? !1 : (s.cooldownUntil.speak = e + n.cooldownMs.speak, r.push({ type: "speak", phrase: u }), !0), d = (u) => s.moment !== null && O[s.moment.kind] < O[u] ? !1 : (s.moment = { kind: u, until: e + n.momentMs[u] }, !0);
  switch (t.type) {
    case "activity": {
      const u = e - s.lastActivityAt - n.sleepMs;
      u >= 0 && (a = u), s.lastActivityAt = e, s.yawned = !1;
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
      l = t.on && !s.quiet && t.announce === !0, s.quiet = t.on;
      break;
    case "tick":
      break;
    case "event": {
      const u = S(t, "page:enter");
      u !== null && (u.kind === "forbidden" && !c("blocked") && d("blocked"), u.kind === "notFound" && !c("lost") && d("lost"), s.authenticated && u.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = e + n.hintDelayMs), s.authenticated && !s.greeted && u.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || e - s.lastWelcomeAt >= n.welcomeEveryMs) && !c("welcome") && d("welcome") && (s.lastWelcomeAt = e, r.push({ type: "persist", lastWelcomeAt: e }), k("welcome"))));
      const _ = S(t, "request:start");
      _ !== null && (s.requests[_.id] = { at: e, background: _.background });
      const C = S(t, "request:end");
      if (C !== null) {
        const I = s.requests[C.id];
        delete s.requests[C.id], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1), C.ok ? (s.networkDown = !1, h = I?.background !== !0) : C.error === "network" ? s.networkDown = !0 : C.error === "server" && I?.background !== !0 && w();
      }
      const L = S(t, "toast");
      L?.level === "success" && g(), L?.level === "error" && w();
      const E = S(t, "notifications:change");
      E !== null && E.added > 0 && !s.hidden && !c("notifications") && (E.level === "success" && g(), E.level === "error" && w(!1), E.level === "warning" && (f = !0));
      const y = S(t, "status:change");
      if (y !== null && typeof y.key == "string") {
        const I = s.concern.get(y.key);
        y.status === "warning" || y.status === "error" ? (s.concern.set(y.key, y.status), y.status === "error" && I !== "error" && (b = !0)) : s.concern.delete(y.key);
      }
      S(t, "confirm:open")?.destructive === !0 && !s.danger && !c("danger") && (s.danger = !0, k("danger")), t.name === "confirm:close" && (s.danger = !1), t.name === "reveal:open" && (s.reveal = !0), t.name === "reveal:close" && (s.reveal = !1);
      const p = S(t, "field:focus");
      p !== null && (s.field = p.sensitive), t.name === "field:blur" && (s.field = !1), t.name === "search:open" && (s.search = !0), t.name === "search:close" && (s.search = !1), S(t, "search:results")?.empty === !0 && s.search && !c("shrug") && d("shrug");
      const q = S(t, "auth:change");
      q !== null && (s.authenticated = q.authenticated, q.authenticated || (s.greeted = !1, s.concern.clear()), s.modifiers.disguise = q.impersonating || q.rolePreview);
      const tt = S(t, "theme:change");
      tt !== null && (s.modifiers.dark = tt.theme === "dark");
      break;
    }
  }
  function w(u = !0) {
    c("error") || e < s.cooldownUntil.error || (s.cooldownUntil.error = e + n.cooldownMs.error, d("error") && u && k("error"));
  }
  function g() {
    c("success") || e < s.cooldownUntil.success || (s.cooldownUntil.success = e + n.cooldownMs.success, d("success"));
  }
  s.modifiers.concern = s.concern.size > 0 && !c("concern");
  const $ = e - s.lastActivityAt >= n.sleepMs, A = qt(s), T = A === null ? 0 : e - A;
  let m = $ ? "sleep" : "idle";
  const M = (u) => {
    O[u] < O[m] && (m = u);
  };
  return (s.field || s.reveal) && !c("privacy") && M("privacy"), s.danger && M("danger"), (s.browserOffline || s.networkDown) && !c("offline") && M("offline"), T >= n.longWaitMs && !c("long-wait") ? M("long-wait") : T >= n.thinkingMs && !c("thinking") && M("thinking"), s.search && !c("search") && M("search"), s.moment !== null && O[s.moment.kind] <= O[m] && (m = s.moment.kind), s.state = m, T >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, c("long-wait") || k("long-wait")), xt(), x(), s.hintAt !== null && e >= s.hintAt && (s.hintAt = null, !s.quiet && !c("search") && (m === "idle" || m === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = e + n.cooldownMs.speak, r.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: r, wakeAt: Tt(s, e, n, A) };
  function x() {
    !n.signalPhrases || s.hidden || W.has(m) || e < s.silentUntil || (f && k("notification"), b && !c("concern") && e >= s.concernLineNextAt && k("concern") && (s.concernLineNextAt = e + n.concernEveryMs));
  }
  function xt() {
    const u = n.character, _ = W.has(m);
    (_ || W.has(i.state)) && (s.silentUntil = e + u.silenceAfterMs);
    const C = !_ && e >= s.silentUntil && !s.hidden, L = n.profile !== "plain" && C && !s.modifiers.paused && !s.modifiers.reduced, E = n.profile === "lively" && C;
    s.modifiers.life = L && !c("life");
    const y = (p) => {
      L && r.push({ type: "move", move: p });
    }, N = (p, j, q = !1) => {
      if (s.lines >= u.maxLines || s.quiet && !q) return !1;
      if (j) {
        if (e < s.cooldownUntil.speak) return !1;
        s.cooldownUntil.speak = e + n.cooldownMs.speak;
      }
      return s.lines += 1, r.push({ type: "speak", phrase: p }), !0;
    };
    if (L && !c("life") && !s.yawned && m === "idle") {
      const p = s.lastActivityAt + n.sleepMs;
      e >= p - u.yawnLeadMs && e < p && (s.yawned = !0, y("yawn"));
    }
    if (a !== null) {
      L && !c("life") && y("stretch");
      const p = a >= u.wakeAfterMs && e >= s.wakeNextAt;
      E && !c("grumble") && p && N("grumble.wake", !0) && (s.wakeNextAt = e + u.wakeEveryMs);
    }
    if (A === null)
      h && s.waitLines > 0 && E && !c("grumble") && N("grumble.relief", !0), s.waitLines > 0 && (s.waitCooldownUntil = e + u.waitCooldownMs), s.waitStep = 0, s.waitLines = 0;
    else if (E && !c("grumble")) {
      const p = (j, q) => {
        e >= s.waitCooldownUntil && N(j, !0) && (s.waitLines += 1, y(q));
      };
      s.waitStep < 2 && T >= u.waitStepsMs[1] ? (s.waitStep = 2, p("grumble.wait-long", "huff")) : s.waitStep < 1 && T >= u.waitStepsMs[0] && (s.waitStep = 1, p("grumble.wait", "squint"));
    }
    if (o && E && !c("poke") && e >= s.pokeQuietUntil) {
      const p = s.pokeStep > 0 && e - s.pokeAt <= u.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1;
      N(`grumble.poke.${p}`, !1) && (s.pokeAt = e, s.pokeStep = p, p === 3 && (s.pokeStep = 0, s.pokeQuietUntil = e + u.pokeQuietMs), y("huff"));
    }
    l && E && !c("grumble") && e >= s.quietLineNextAt && N("grumble.quiet", !1, !0) && (s.quietLineNextAt = e + u.quietEveryMs, y("nod"));
  }
}
function qt(i) {
  let t = null;
  for (const e of Object.values(i.requests))
    e.background || (t === null || e.at < t) && (t = e.at);
  return t;
}
function Tt(i, t, e, n) {
  const s = [];
  i.moment !== null && s.push(i.moment.until), n !== null && s.push(n + e.thinkingMs, n + e.longWaitMs), s.push(i.lastActivityAt + e.sleepMs), i.hintAt !== null && s.push(i.hintAt), e.profile !== "plain" && (i.yawned || s.push(i.lastActivityAt + e.sleepMs - e.character.yawnLeadMs), s.push(i.silentUntil)), e.profile === "lively" && n !== null && s.push(n + e.character.waitStepsMs[0], n + e.character.waitStepsMs[1]);
  const r = s.filter((a) => a > t);
  return r.length === 0 ? null : Math.min(...r);
}
const Lt = "admin-mascot:select", Ot = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function H(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
const Pt = /[\s\\\x00-\x1f\x7f]/;
function P(i, t) {
  if (i === "" || Pt.test(i) || i.startsWith("//")) return null;
  try {
    const e = new URL(i, t);
    if (e.protocol !== "http:" && e.protocol !== "https:" || i.startsWith("/") && e.origin !== new URL(t).origin) return null;
  } catch {
    return null;
  }
  return i.startsWith("/") || /^https?:\/\//i.test(i) ? i : null;
}
function Z(i, t = location.href) {
  return typeof i != "string" || !i.startsWith("/") ? null : P(i, t);
}
function _t(i, t) {
  const e = H(i), n = Array.isArray(e.items) ? e.items : [], s = [], r = /* @__PURE__ */ new Set();
  for (const o of n) {
    const l = H(o), h = l.id;
    if (typeof h != "string" || !Ot.test(h) || r.has(h)) continue;
    const f = {};
    for (const [b, c] of Object.entries(H(l.label)))
      typeof c == "string" && c.trim() !== "" && (f[b] = c);
    if (Object.keys(f).length !== 0) {
      if (l.kind === "link") {
        const b = typeof l.url == "string" ? P(l.url, t) : null;
        if (b === null) continue;
        s.push({ id: h, labels: f, kind: "link", url: b, newTab: l.new_tab === !0 });
      } else if (l.kind === "event")
        s.push({ id: h, labels: f, kind: "event", url: null, newTab: !1 });
      else
        continue;
      r.add(h);
    }
  }
  const a = e.dropped;
  return { items: s, dropped: typeof a == "number" && Number.isInteger(a) && a > 0 ? a : 0 };
}
function mt(i, t, e) {
  const n = t.split(/[-_]/)[0] ?? t;
  return i[t] ?? i[n] ?? i.en ?? Object.values(i)[0] ?? e;
}
function Nt(i, t) {
  return i.map((e) => ({
    id: e.id,
    label: mt(e.labels, t, e.id),
    kind: e.kind,
    href: e.url,
    newTab: e.newTab
  }));
}
const pt = /^(?:dashboard|(?:r|screens|settings)\/[A-Za-z0-9][A-Za-z0-9_.-]{0,62})$/, gt = /^[a-z0-9][a-z0-9_.:-]{0,63}$/, It = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,}$/, Rt = /^[A-Za-z0-9._+-]{1,40}$/, zt = 200, Dt = 80, $t = 280, jt = 80, Ut = /\{(screen|locale|version)\}/g, Ft = { api: null, keys: [], search: !1, support: null, version: null };
function D(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function Wt(i, t) {
  const e = D(i), n = e.target;
  if (typeof n != "string") return null;
  if (e.type === "link") {
    if (!/^https?:\/\//i.test(n) || P(n, t) === null) return null;
  } else if (e.type !== "mail" || !It.test(n))
    return null;
  const s = {};
  for (const [r, a] of Object.entries(D(e.label)))
    typeof a == "string" && a.trim() !== "" && (s[r] = a.trim().slice(0, jt));
  return { type: e.type, target: n, labels: s };
}
function Ht(i, t) {
  const e = D(i), n = Array.isArray(e.keys) ? [...new Set(e.keys.filter((r) => typeof r == "string" && pt.test(r)))].slice(0, zt) : [], s = e.version;
  return {
    api: Z(e.api, t),
    keys: n,
    search: e.search === !0,
    support: Wt(e.support, t),
    version: typeof s == "string" && Rt.test(s) ? s : null
  };
}
function Xt(i, t) {
  const e = t.replace(/\/+$/, "");
  let n = i;
  if (e !== "") {
    if (n !== e && !n.startsWith(`${e}/`)) return null;
    n = n.slice(e.length);
  }
  if (n = n.replace(/\/+$/, ""), n === "") return "dashboard";
  const [, s, r, ...a] = n.split("/");
  if (r === void 0) return null;
  const o = s === "r" ? 2 : s === "screens" || s === "settings" ? 0 : -1;
  if (a.length > o) return null;
  const l = `${s}/${r}`;
  return pt.test(l) ? l : null;
}
function et(i, t) {
  return i.length > t ? `${i.slice(0, t - 1).trimEnd()}…` : i;
}
async function Yt(i, t, e) {
  try {
    const n = await fetch(`${i}/hint?key=${encodeURIComponent(t)}`, {
      credentials: "same-origin",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", "X-Admin-Locale": e }
    });
    if (!n.ok) return null;
    const s = D(D(await n.json()).payload), r = typeof s.title == "string" ? s.title.trim() : "";
    if (r === "") return null;
    const a = typeof s.text == "string" ? s.text.trim() : "", o = typeof s.url == "string" ? P(s.url, location.href) : null, l = typeof s.point == "string" && gt.test(s.point) ? s.point : null;
    return { title: et(r, Dt), text: et(a, $t), url: o, point: l };
  } catch {
    return null;
  }
}
function Bt(i) {
  try {
    return new URL(i, location.href).origin !== location.origin;
  } catch {
    return !0;
  }
}
function st(i) {
  if (!gt.test(i)) return null;
  for (const t of Array.from(document.querySelectorAll(`[data-testid="${i}"]`))) {
    const e = t.getBoundingClientRect();
    if (!(e.width <= 0 || e.height <= 0) && getComputedStyle(t).visibility !== "hidden" && !(e.bottom <= 0 || e.right <= 0 || e.top >= window.innerHeight || e.left >= window.innerWidth))
      return { left: e.left, top: e.top, width: e.width, height: e.height };
  }
  return null;
}
function bt(i, t) {
  const e = [];
  return i.screen !== null && e.push({ label: t.screen, value: i.screen }), e.push({ label: t.language, value: i.locale }), i.version !== null && e.push({ label: t.version, value: i.version }), e;
}
function Kt(i, t, e, n = location.href) {
  if (i.type === "mail") {
    const o = `mailto:${i.target}?subject=${encodeURIComponent(e.subject)}`, l = bt(t, e).map((h) => `${h.label}: ${h.value}`).join(`\r
`);
    return { attach: `${o}&body=${encodeURIComponent(l)}`, plain: o, external: !1 };
  }
  const s = (o) => i.target.replace(Ut, (l, h) => encodeURIComponent(o[h] ?? "")), r = s({ screen: t.screen ?? "", locale: t.locale, version: t.version ?? "" }), a = s({});
  return P(r, n) === null || P(a, n) === null ? null : { attach: r, plain: a, external: !0 };
}
function Qt(i, t, e) {
  return mt(i.labels, t, e);
}
const Vt = {
  welcome: ["Hello, :name", "Welcome back, :name", "Good to see you, :name"],
  "long-wait": ["Still working on it", "One moment more", "Hang on, it is still running"],
  error: "Something went wrong",
  danger: "Check once more before you confirm",
  "hint.search": "Press :key to search. Click me for the menu",
  notification: "New notification",
  concern: "There is a warning in the top bar",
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
  "menu.show": "Show the mascot",
  "menu.hint": "Hint for this screen",
  "menu.search": "Search",
  "menu.support": "Contact support",
  "help.more": "More",
  "help.close": "Close",
  "help.none": "There is no hint for this screen",
  "help.support-title": "Contact support",
  "help.support-text": "These details can go with your message:",
  "help.screen": "Screen",
  "help.language": "Language",
  "help.version": "Panel version",
  "help.attach": "Attach and continue",
  "help.plain": "Without details",
  "help.subject": "Question about the admin panel"
};
function yt(i) {
  const t = {};
  if (typeof i != "object" || i === null || Array.isArray(i)) return t;
  for (const [e, n] of Object.entries(i)) {
    const s = typeof n == "object" && n !== null && !Array.isArray(n) ? n : {}, r = Object.entries(s).flatMap(([a, o]) => {
      if (typeof o == "string") return o === "" ? [] : [[a, o]];
      if (!Array.isArray(o)) return [];
      const l = o.filter((h) => typeof h == "string" && h !== "");
      return l.length === 0 ? [] : [[a, l]];
    });
    t[e] = Object.fromEntries(r);
  }
  return t;
}
function Gt(i) {
  return typeof i == "string" ? [i] : i;
}
class Zt {
  constructor(t, e, n = Math.random) {
    this.books = t, this.locale = e, this.random = n;
  }
  books;
  locale;
  random;
  #e = /* @__PURE__ */ new Map();
  /** What the pack in use says in its own voice: in each language it has, it comes before the package's own (I18-04). */
  #a = {};
  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(t) {
    this.books = t;
  }
  /** The phrases of the pack now shown; an empty set when the pack has none. */
  setPack(t) {
    this.#a = t;
  }
  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e;
    return [e, n].some((s) => this.#a[s]?.[t] !== void 0 || this.books[s]?.[t] !== void 0);
  }
  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(t, e = {}, n = !0) {
    const s = Gt(this.#i(t)), r = n ? this.#s(t, s.length) : 0;
    return (s[r] ?? s[0] ?? "").replace(/:([a-z]+)/g, (o, l) => e[l] ?? o);
  }
  #i(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e, s = (r) => this.#a[r]?.[t] ?? this.books[r]?.[t];
    return s(e) ?? s(n) ?? s("en") ?? Vt[t];
  }
  #s(t, e) {
    if (e <= 1) return 0;
    const n = this.#e.get(t), s = n !== void 0 && n < e, r = s ? e - 1 : e;
    let a = Math.min(r - 1, Math.max(0, Math.floor(this.random() * r)));
    return s && a >= n && (a += 1), this.#e.set(t, a), a;
  }
}
const Jt = [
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
  "notifications",
  "concern",
  "life",
  "grumble",
  "poke"
], te = ["search"];
function nt(i, t) {
  return Array.isArray(t) ? i.filter((e) => t.includes(e)) : [];
}
const X = "ball", ee = ["bottom-right", "bottom-left", "top-right", "top-left"], se = ["s", "m", "l"], ne = /^[a-z0-9][a-z0-9_-]{0,63}$/, ie = /^[a-z0-9][a-z0-9-]{1,31}$/;
function J(i) {
  return ee.find((t) => t === i) ?? null;
}
function Y(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function B(i, t) {
  return typeof i == "number" && Number.isFinite(i) && i > 0 ? i : t;
}
function vt(i, t = location.href) {
  const e = Y(i), n = Y(e.thresholds), s = Y(e.pack), r = typeof s.id == "string" && ie.test(s.id) ? s.id : X, a = r === X ? null : Z(s.url, t), o = a === null ? { id: X, url: null } : { id: r, url: a }, l = J(e.corner) ?? "bottom-right", h = se.find((c) => c === e.size) ?? "m", f = At.find((c) => c === e.personality) ?? "plain", b = typeof e.screen == "string" && ne.test(e.screen) ? e.screen : null;
  return {
    corner: l,
    size: h,
    showOnLogin: e.show_on_login === !0,
    enabled: e.enabled === !0,
    quiet: e.quiet === !0,
    quietForced: e.quiet_forced === !0,
    personality: f,
    paused: e.paused === !0,
    locked: e.locked === !0,
    api: e.locked === !0 ? null : Z(e.api, t),
    screen: b,
    seen: nt(te, e.seen),
    pack: o,
    phrases: yt(e.phrases),
    menu: _t(e.menu, t),
    help: Ht(e.help, t),
    director: {
      ...z,
      thinkingMs: B(n.thinking_ms, z.thinkingMs),
      longWaitMs: B(n.long_wait_ms, z.longWaitMs),
      sleepMs: B(n.sleep_ms, z.sleepMs),
      disabled: nt(Jt, e.disabled_reactions),
      signalPhrases: e.signal_phrases === !0,
      profile: f
    }
  };
}
const re = `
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
.card-link:focus-visible,
.card-close:focus-visible,
.restore:focus-visible {
  outline: 2px solid var(--uid-color-focus-ring, var(--uid-color-primary, #0d9488));
  outline-offset: 2px;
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
.card-close {
  all: unset;
  box-sizing: border-box;
  display: inline-block;
  padding: 5px 10px;
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-md, 6px);
  cursor: pointer;
}
.card-link:hover,
.card-close:hover { background: var(--uid-color-surface-hover, rgb(0 0 0 / 0.05)); }
.card-link[data-primary] {
  border-color: transparent;
  background: var(--uid-color-primary, #0d9488);
  color: var(--uid-color-primary-contrast, #fff);
}
.card-link[data-primary]:hover { background: var(--uid-color-primary, #0d9488); opacity: 0.9; }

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
`, ae = `/*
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
`, oe = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
`, le = 1, ce = "ball", he = { en: "Ball", ru: "Шарик" }, ue = "0.1.0", de = "Denis Skripchenko", fe = "MIT", me = "svg", pe = { image: "ball.svg", styles: "ball.css" }, ge = { width: 96, height: 96 }, be = { x: 0.5, y: 0.2 }, ye = { group: "eyes", radius: 3 }, ve = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, ke = { yawn: { duration: 1500 }, stretch: { duration: 1400 }, squint: { duration: 900 }, huff: { duration: 900 }, nod: { duration: 900 } }, we = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, xe = {
  schema: le,
  id: ce,
  name: he,
  version: ue,
  author: de,
  license: fe,
  renderer: me,
  files: pe,
  size: ge,
  anchor: be,
  look: ye,
  states: ve,
  moves: ke,
  variables: we
}, Ae = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  celebrate: ["success", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, K = [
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
], Me = ["yawn", "stretch", "squint", "huff", "nod"], Ee = /^[a-z0-9][a-z0-9-]{1,31}$/, Se = /^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/, it = 15e4, Ce = 100, qe = 5e3, Q = {
  manifest: xe,
  svg: oe,
  css: ae
};
function Te(i, t) {
  const e = (n) => t.states[n] !== void 0;
  if (e(i)) return i;
  for (const n of t.fallbacks?.[i] ?? Ae[i] ?? ["idle"])
    if (e(n)) return n;
  return null;
}
function v(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function R(i) {
  return typeof i == "string" ? i : "";
}
function rt(i) {
  return typeof i == "number" && Number.isFinite(i) ? i : 0;
}
function at(i) {
  const t = Object.entries(v(i)).filter(
    (e) => Se.test(e[0]) && typeof e[1] == "string" && e[1].length <= Ce && !/url\(/i.test(e[1])
  );
  return t.length === 0 ? void 0 : Object.fromEntries(t);
}
function Le(i) {
  return Object.fromEntries(
    Object.entries(yt(i)).map(([t, e]) => [
      t,
      Object.fromEntries(Object.entries(e).filter(([n]) => !n.startsWith("menu.") && !n.startsWith("help.")))
    ])
  );
}
function Oe(i) {
  const t = new DOMParser().parseFromString(i, "image/svg+xml");
  if (t.documentElement.localName !== "svg" || t.querySelector("parsererror") !== null)
    throw new Error("the drawing is not a readable SVG");
  for (const e of Array.from(t.querySelectorAll("*"))) {
    if (e.localName === "script" || e.localName === "foreignObject") throw new Error(`the drawing holds <${e.localName}>`);
    if (Array.from(e.attributes).some((n) => /^on/i.test(n.name))) throw new Error("the drawing holds an event handler");
  }
}
function Pe(i) {
  const t = v(i), e = v(t.manifest), n = t.svg, s = t.css;
  if (typeof n != "string" || typeof s != "string" || n === "" || n.length > it || s.length > it)
    throw new Error("the drawing or the stylesheet is missing or too big");
  if (e.schema !== 1) throw new Error("the pack is of a schema this version does not read");
  const r = e.id;
  if (typeof r != "string" || !Ee.test(r)) throw new Error("the pack has no valid id");
  if (e.renderer !== "svg") throw new Error("the pack needs a renderer this version does not have");
  const a = {};
  for (const [d, w] of Object.entries(v(e.states))) {
    if (!K.includes(d)) continue;
    const g = v(w).duration;
    a[d] = typeof g == "number" && g > 0 ? { duration: g } : {};
  }
  if (a.idle === void 0) throw new Error("the pack does not draw the idle state");
  const o = {};
  for (const [d, w] of Object.entries(v(e.moves))) {
    const g = v(w).duration;
    Me.includes(d) && typeof g == "number" && g > 0 && (o[d] = { duration: g });
  }
  const l = {};
  for (const [d, w] of Object.entries(v(e.fallbacks)))
    !K.includes(d) || !Array.isArray(w) || (l[d] = w.filter((g) => typeof g == "string" && K.includes(g)));
  const h = v(e.look), f = v(e.files), b = v(e.size), c = v(e.variables), k = Object.entries(v(e.name)).filter((d) => typeof d[1] == "string");
  return Oe(n), {
    manifest: {
      schema: 1,
      id: r,
      name: Object.fromEntries(k),
      version: R(e.version),
      author: R(e.author),
      license: R(e.license),
      renderer: "svg",
      files: { image: R(f.image), styles: R(f.styles) },
      size: { width: rt(b.width), height: rt(b.height) },
      ...typeof h.group == "string" && typeof h.radius == "number" ? { look: { group: h.group, radius: h.radius } } : {},
      states: a,
      moves: o,
      fallbacks: l,
      variables: { light: at(c.light), dark: at(c.dark) },
      phrases: Le(e.phrases)
    },
    svg: n,
    css: s
  };
}
async function _e(i, t = fetch, e = qe) {
  const n = new AbortController(), s = setTimeout(() => n.abort(), e);
  try {
    const r = await t(i, { credentials: "omit", headers: { Accept: "application/json" }, signal: n.signal });
    if (!r.ok) throw new Error(`the server answered ${r.status}`);
    return Pe(v(v(await r.json()).payload));
  } finally {
    clearTimeout(s);
  }
}
function Ne(i, t) {
  return (t.dark ? i.variables?.dark : i.variables?.light) ?? {};
}
const Ie = 2e3, Re = 150;
class ze {
  capabilities = { look: !0 };
  svg = null;
  pack = null;
  current = null;
  moveTimer = null;
  mount(t, e) {
    const n = new DOMParser().parseFromString(e.svg, "image/svg+xml"), s = n.documentElement;
    if (s.localName !== "svg" || n.querySelector("parsererror") !== null)
      throw new Error(`The pack "${e.manifest.id}" has no readable SVG`);
    const r = document.importNode(s, !0);
    r.setAttribute("aria-hidden", "true"), r.setAttribute("focusable", "false"), t.replaceChildren(r), r.addEventListener("animationend", () => this.endMove()), this.svg = r, this.pack = e, this.current = null;
  }
  /** Draws a state; one the pack cannot draw is replaced along its chain. */
  play(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Te(t, this.pack.manifest);
    e === null || e === this.current || (this.current = e, this.endMove(), this.svg.setAttribute("data-state", e));
  }
  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(t) {
    const e = this.pack?.manifest.moves?.[t]?.duration;
    this.svg === null || typeof e != "number" || !(e > 0) || (this.endMove(), this.svg.setAttribute("data-move", t), this.moveTimer = setTimeout(() => this.endMove(), Math.min(e, Ie) + Re));
  }
  endMove() {
    this.moveTimer !== null && clearTimeout(this.moveTimer), this.moveTimer = null, this.svg?.removeAttribute("data-move");
  }
  setModifiers(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Object.keys(t).filter((n) => t[n]).sort();
    this.svg.setAttribute("data-modifiers", e.join(" ")), (t.paused || t.reduced) && this.endMove();
    for (const [n, s] of Object.entries(Ne(this.pack.manifest, t)))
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
const ot = "admin-mascot", De = 1500, $e = 3, je = 6, Ue = 200, U = 4, Fe = 8, We = /* @__PURE__ */ new Set(["hide", "dnd-hour", "dnd-day", "hint", "search", "support"]);
function lt(i, t, e) {
  return Math.min(Math.max(i, t), Math.max(t, e));
}
function He(i, t) {
  const e = document.documentElement, n = t >= e.clientHeight / 2, s = i >= e.clientWidth / 2;
  return n ? s ? "bottom-right" : "bottom-left" : s ? "top-right" : "top-left";
}
function Xe(i, t) {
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
class Ye extends HTMLElement {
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
  /** Called when the card of the help is gone, whatever closed it. */
  onCardClose = null;
  #e = new ze();
  #a = null;
  #i = null;
  #s = "bottom-right";
  #t = !1;
  #r = null;
  /** The click that ends a drag is not a press of the button, so the menu does not open on it. */
  #n = !1;
  #c = null;
  /**
   * The character often stands over a link or an image of the page, and the browser then starts its own drag of that
   * link on the first move and cancels the pointer. A press on the character must not hand the pointer over to it.
   */
  #A = (t) => t.preventDefault();
  #f = null;
  #q = null;
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #P = null;
  #T = null;
  #k = [];
  #L = !1;
  #h = null;
  #w = null;
  #M = null;
  #E = null;
  #m = null;
  #y = null;
  #d = null;
  #z = null;
  #D = null;
  #_ = null;
  #$ = null;
  #S = null;
  #N = null;
  #I = "idle";
  #R = !1;
  #v = null;
  #C = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(t) {
    const e = this.shadowRoot;
    e.replaceChildren(), Xe(e, [re, t.pack.css]), this.setAttribute("data-testid", "mascot"), this.setCorner(t.corner), this.setAttribute("data-size", t.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("data-testid", "mascot-bubble");
    const r = document.createElement("span");
    r.setAttribute("role", "status"), r.setAttribute("aria-live", "polite"), r.setAttribute("data-testid", "mascot-bubble-notice");
    const a = document.createElement("span");
    a.setAttribute("aria-hidden", "true"), a.setAttribute("data-testid", "mascot-bubble-chatter"), s.append(r, a);
    const o = document.createElement("button");
    o.type = "button", o.className = "trigger", o.setAttribute("data-testid", "mascot-menu-button"), o.setAttribute("aria-haspopup", "menu"), o.setAttribute("aria-expanded", "false"), o.setAttribute("aria-label", t.labels.open), o.addEventListener("click", this.#l((x) => this.#B(x))), o.addEventListener("pointerdown", this.#l((x) => this.#F(x))), o.addEventListener("pointermove", this.#l((x) => this.#u(x))), o.addEventListener("pointerup", this.#l((x) => this.#K(x, !0))), o.addEventListener("pointercancel", this.#l((x) => this.#K(x, !1)));
    const l = document.createElement("div");
    l.className = "character", l.setAttribute("data-testid", "mascot-character"), o.append(l);
    const h = document.createElement("div");
    h.className = "menu", h.setAttribute("role", "menu"), h.setAttribute("data-testid", "mascot-menu"), h.hidden = !0, h.addEventListener("keydown", this.#l((x) => this.#H(x)));
    const f = this.#g(t.labels.hint, "mascot-menu-hint", "menuitem", "hint"), b = this.#g(t.labels.search, "mascot-menu-search", "menuitem", "search"), c = this.#g(t.labels.support, "mascot-menu-support", "menuitem", "support"), k = document.createElement("div");
    k.className = "separator", k.setAttribute("role", "separator"), k.setAttribute("data-testid", "mascot-menu-separator-help");
    const d = this.#g(t.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), w = this.#g(t.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), g = this.#g(t.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), $ = this.#g(t.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), A = document.createElement("a");
    A.className = "item", A.setAttribute("role", "menuitem"), A.setAttribute("data-testid", "mascot-menu-settings"), A.textContent = t.labels.settings, A.addEventListener("click", this.#l(() => this.closeMenu()));
    const T = this.#g(t.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    h.append(f, b, c, k, d, w, g, $, A, T);
    const m = document.createElement("button");
    m.type = "button", m.className = "restore", m.hidden = !0, m.setAttribute("data-testid", "mascot-restore"), m.setAttribute("aria-label", t.labels.show), m.addEventListener("click", this.#l(() => this.onAction?.("show")));
    const M = document.createElement("span");
    M.className = "badge", M.setAttribute("aria-hidden", "true"), M.setAttribute("data-testid", "mascot-concern"), n.append(s, o, M, h, m), e.append(n), this.#a = n, this.#i = o, this.#f = l, this.#q = s, this.#P = r, this.#T = a, this.#h = h, this.#w = m, this.#M = d, this.#E = w, this.#m = g, this.#y = $, this.#d = A, this.#z = f, this.#D = b, this.#_ = c, this.#$ = k, this.#e.mount(l, t.pack), this.setPrefs(t.prefs), this.setCapabilities(t.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(t.items ?? []), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
  }
  render(t, e) {
    this.#I = t;
    const n = Object.keys(e).filter((s) => e[s]).sort();
    this.setAttribute("data-modifiers", n.join(" ")), this.#O(), this.#e.setModifiers(e);
  }
  /** What is drawn: the Director's state, or the pointing while a ring stands and nothing more urgent is going on. */
  #O() {
    const t = this.#R && O[this.#I] >= Fe ? "point-at" : this.#I;
    this.setAttribute("data-state", t), this.#e.play(t);
  }
  /** The worst status behind the `concern` modifier, for the colour of the badge; null takes it away. */
  setConcern(t) {
    t === null ? this.removeAttribute("data-concern") : this.setAttribute("data-concern", t);
  }
  setCorner(t) {
    this.#s = t, this.setAttribute("data-corner", t);
  }
  setSize(t) {
    this.setAttribute("data-size", t);
  }
  /** Whether the person may take the character by the pointer and drop it in another corner. */
  setDraggable(t) {
    this.#t = t, this.toggleAttribute("data-draggable", t), t || this.#x(!1);
  }
  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(t) {
    if (this.#E !== null && (this.#E.hidden = !t.quiet), this.#m !== null && (this.#m.hidden = !t.dnd), this.#y !== null && (this.#y.hidden = !t.dnd), this.#d !== null) {
      const n = t.settingsHref;
      this.#d.hidden = n === null, n === null ? this.#d.removeAttribute("href") : this.#d.href = n;
    }
    this.#z !== null && (this.#z.hidden = t.hint !== !0), this.#D !== null && (this.#D.hidden = t.search !== !0);
    const e = t.support ?? null;
    this.#_ !== null && (this.#_.hidden = e === null, e !== null && (this.#_.textContent = e)), this.#$ !== null && (this.#$.hidden = t.hint !== !0 && t.search !== !0 && e === null);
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
    this.#L = t, t || (this.#k = []);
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
    n.className = "separator", n.setAttribute("role", "separator"), n.setAttribute("data-custom", ""), n.setAttribute("data-testid", "mascot-menu-separator"), e.prepend(...t.map((s) => this.#Y(s)), n);
  }
  setPrefs(t) {
    this.#M?.setAttribute("aria-checked", String(t.paused)), this.#E?.setAttribute("aria-checked", String(t.quiet)), this.toggleAttribute("data-hidden", t.hidden), this.#i !== null && (this.#i.hidden = t.hidden), this.#w !== null && (this.#w.hidden = !t.hidden), t.hidden && (this.closeMenu(), this.closeCard(), this.#b());
  }
  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(t, e = 4500, n = !1) {
    this.#q === null || this.#P === null || this.#T === null || this.hasAttribute("data-hidden") || this.#S === null && (this.#v !== null && clearTimeout(this.#v), this.#P.textContent = n ? "" : t, this.#T.textContent = n ? t : "", this.#q.toggleAttribute("data-decorative", n), this.#q.setAttribute("data-visible", ""), this.#v = setTimeout(() => this.#b(), e));
  }
  closeMenu(t = !1) {
    this.#h === null || this.#h.hidden || (this.#h.hidden = !0, this.#i?.setAttribute("aria-expanded", "false"), this.#C !== null && document.removeEventListener("pointerdown", this.#C, !0), this.#C = null, t && this.#i?.focus());
  }
  /**
   * Shows a card over the character's corner and takes the focus into it. Not a modal window: the page behind keeps
   * working, Esc closes the card and gives the focus back to the character's button.
   */
  showCard(t) {
    const e = this.#a;
    if (e === null || this.hasAttribute("data-hidden")) return;
    this.closeCard(), this.closeMenu(), this.#b();
    const n = document.createElement("div");
    n.className = "card", n.tabIndex = -1, n.setAttribute("role", "dialog"), n.setAttribute("aria-modal", "false"), n.setAttribute("aria-labelledby", "mascot-card-title"), n.setAttribute("data-testid", "mascot-card"), n.addEventListener(
      "keydown",
      this.#l((o) => {
        o.key === "Escape" && (o.preventDefault(), this.closeCard(!0));
      })
    );
    const s = document.createElement("div");
    s.id = "mascot-card-title", s.className = "card-title", s.setAttribute("data-testid", "mascot-card-title"), s.textContent = t.title, n.append(s), t.text !== void 0 && t.text !== "" && n.append(this.#o(t.text, "mascot-card-text"));
    const r = document.createElement("div");
    if (r.className = "card-actions", t.link !== void 0 && r.append(this.#p(t.link.href, t.link.label, "mascot-card-link", t.link.external, !1)), t.consent !== void 0) {
      const o = t.consent;
      n.append(this.#o(o.text, "mascot-support-text"));
      const l = document.createElement("ul");
      l.className = "card-details", l.setAttribute("data-testid", "mascot-support-details");
      for (const h of o.details) {
        const f = document.createElement("li");
        f.textContent = `${h.label}: ${h.value}`, l.append(f);
      }
      n.append(l), r.append(
        this.#p(o.attach.href, o.attach.label, "mascot-support-attach", o.external, !0),
        this.#p(o.plain.href, o.plain.label, "mascot-support-plain", o.external, !1)
      );
    }
    const a = document.createElement("button");
    a.type = "button", a.className = "card-close", a.setAttribute("data-testid", "mascot-card-close"), a.textContent = t.closeLabel, a.addEventListener("click", this.#l(() => this.closeCard(!0))), r.append(a), n.append(r), e.append(n), this.#S = n, n.focus();
  }
  /** Takes the card and its ring away; `restoreFocus` gives the focus back to the character's button. */
  closeCard(t = !1) {
    const e = this.#S;
    e !== null && (this.#S = null, e.remove(), this.setRing(null), t && this.#i?.focus(), this.onCardClose?.());
  }
  /**
   * A ring around a place of the page, drawn in a layer of its own that takes no clicks, and the character points
   * while it stands. It belongs to the card: with no card there is no ring. The box is the element's, in the window's
   * coordinates; null takes the ring away.
   */
  setRing(t) {
    if (t === null || this.#S === null) {
      this.#N?.remove(), this.#N = null, this.#X(!1);
      return;
    }
    let e = this.#N;
    e === null && (e = document.createElement("div"), e.className = "point-ring", e.setAttribute("aria-hidden", "true"), e.setAttribute("data-testid", "mascot-point-ring"), this.shadowRoot?.append(e), this.#N = e), e.style.setProperty("left", `${t.left - U}px`), e.style.setProperty("top", `${t.top - U}px`), e.style.setProperty("width", `${t.width + U * 2}px`), e.style.setProperty("height", `${t.height + U * 2}px`), this.#X(!0);
  }
  #X(t) {
    this.#R !== t && (this.#R = t, this.#O());
  }
  #o(t, e) {
    const n = document.createElement("p");
    return n.className = "card-text", n.setAttribute("data-testid", e), n.textContent = t, n;
  }
  /** A link that looks like a button; the address was checked by whoever built the card. */
  #p(t, e, n, s, r) {
    const a = document.createElement("a");
    a.className = "card-link", a.href = t, a.textContent = e, a.setAttribute("data-testid", n), r && a.setAttribute("data-primary", ""), s && (a.target = "_blank", a.rel = "noopener noreferrer");
    const o = s || t.startsWith("mailto:");
    return a.addEventListener("click", this.#l(() => setTimeout(() => this.closeCard(o), 0))), a;
  }
  /** Whoever takes the element out of the page, the press and the glide end with it. */
  disconnectedCallback() {
    this.#Q();
  }
  destroy() {
    this.#Q(), this.closeMenu(), this.closeCard(), this.#b(), this.#e.destroy(), this.remove();
  }
  #l(t) {
    return (...e) => {
      try {
        t(...e);
      } catch (n) {
        if (this.onError === null) throw n;
        this.onError(n);
      }
    };
  }
  #g(t, e, n, s) {
    const r = document.createElement("button");
    return r.type = "button", r.className = "item", r.setAttribute("role", n), r.setAttribute("data-testid", e), r.textContent = t, r.addEventListener(
      "click",
      this.#l(() => {
        this.onAction?.(s), We.has(s) && this.closeMenu();
      })
    ), r;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #Y(t) {
    const e = document.createElement(t.href !== null ? "a" : "button");
    return e.className = "item", e.setAttribute("role", "menuitem"), e.setAttribute("data-custom", ""), e.setAttribute("data-testid", `mascot-menu-item-${t.id}`), e.textContent = t.label, e instanceof HTMLAnchorElement && t.href !== null ? (e.href = t.href, t.newTab && (e.target = "_blank", e.rel = "noopener noreferrer"), e.addEventListener("click", this.#l(() => this.closeMenu(t.newTab)))) : e instanceof HTMLButtonElement && (e.type = "button", e.addEventListener(
      "click",
      this.#l(() => {
        this.closeMenu(!0), this.onSelect?.(t.id);
      })
    )), e;
  }
  #U() {
    return Array.from(this.#h?.querySelectorAll(".item") ?? []).filter((t) => !t.hidden);
  }
  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #B(t) {
    if (this.#n) {
      this.#n = !1, t.preventDefault();
      return;
    }
    if (this.#L && t.detail > 0) {
      const e = Date.now();
      if (this.#k = [...this.#k.filter((n) => e - n <= De), e], this.#k.length >= $e) {
        this.#k = [], this.closeMenu(), this.onPoke?.();
        return;
      }
    }
    this.#V();
  }
  #F(t) {
    if (!(!this.#t || !t.isPrimary || t.button !== 0 || this.#r !== null)) {
      this.#r = { pointer: t.pointerId, x: t.clientX, y: t.clientY, dragging: !1, box: null, dx: 0, dy: 0 }, document.addEventListener("dragstart", this.#A, !0);
      try {
        this.#i?.setPointerCapture(t.pointerId);
      } catch {
      }
    }
  }
  #u(t) {
    const e = this.#r;
    if (e === null || t.pointerId !== e.pointer) return;
    const n = t.clientX - e.x, s = t.clientY - e.y;
    if (!e.dragging) {
      if (Math.hypot(n, s) < je) return;
      this.#G(e);
    }
    const r = e.box, a = this.#a;
    if (r === null || a === null) return;
    const o = document.documentElement;
    e.dx = lt(n, -r.left, o.clientWidth - r.right), e.dy = lt(s, -r.top, o.clientHeight - r.bottom), a.style.transform = `translate(${e.dx}px, ${e.dy}px)`;
  }
  #G(t) {
    t.dragging = !0, t.box = this.getBoundingClientRect(), this.#j(), this.closeMenu(), this.#b(), this.setAttribute("data-dragging", "");
  }
  #K(t, e) {
    this.#r === null || t.pointerId !== this.#r.pointer || this.#x(e);
  }
  /** Ends a press. A drag that was dropped goes to the nearest corner, one that was cancelled goes back to where it stood. */
  #x(t) {
    const e = this.#r;
    if (e === null) return;
    this.#r = null, document.removeEventListener("dragstart", this.#A, !0);
    try {
      this.#i?.releasePointerCapture(e.pointer);
    } catch {
    }
    const n = e.box;
    if (!e.dragging || n === null) return;
    this.removeAttribute("data-dragging"), this.#n = !0, setTimeout(() => {
      this.#n = !1;
    }, 0);
    const s = n.left + e.dx, r = n.top + e.dy, a = t ? He(s + n.width / 2, r + n.height / 2) : this.#s;
    a !== this.#s && (this.setCorner(a), this.onMove?.(a));
    const o = this.getBoundingClientRect();
    this.#W(s - o.left, r - o.top);
  }
  #Q() {
    this.#r = null, document.removeEventListener("dragstart", this.#A, !0), this.#j();
  }
  /** The character glides from where it was dropped to where its corner is. */
  #W(t, e) {
    const n = this.#a;
    if (n === null) return;
    this.#j();
    const s = (this.getAttribute("data-modifiers") ?? "").split(" ").includes("reduced");
    if (t === 0 && e === 0 || s) {
      n.style.transform = "";
      return;
    }
    n.style.transform = `translate(${t}px, ${e}px)`, n.getBoundingClientRect(), n.setAttribute("data-settling", ""), n.style.transform = "", this.#c = setTimeout(() => this.#j(), Ue + 50);
  }
  #j() {
    this.#c !== null && clearTimeout(this.#c), this.#c = null, this.#a?.removeAttribute("data-settling");
  }
  #V() {
    if (this.#h !== null) {
      if (!this.#h.hidden) {
        this.closeMenu();
        return;
      }
      this.#b(), this.#h.hidden = !1, this.#i?.setAttribute("aria-expanded", "true"), this.#U()[0]?.focus(), this.#C = this.#l((t) => {
        t.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#C, !0);
    }
  }
  #H(t) {
    const e = this.#U(), n = this.shadowRoot?.activeElement, s = e.indexOf(n);
    t.key === "Escape" ? (t.preventDefault(), this.closeMenu(!0)) : t.key === "ArrowDown" ? (t.preventDefault(), e[(s + 1) % e.length]?.focus()) : t.key === "ArrowUp" ? (t.preventDefault(), e[(s - 1 + e.length) % e.length]?.focus()) : t.key === "Home" ? (t.preventDefault(), e[0]?.focus()) : t.key === "End" ? (t.preventDefault(), e[e.length - 1]?.focus()) : t.key === " " && n instanceof HTMLAnchorElement ? (t.preventDefault(), n.click()) : t.key === "Tab" && this.closeMenu();
  }
  #b() {
    this.#v !== null && clearTimeout(this.#v), this.#v = null, this.#q?.removeAttribute("data-visible");
  }
}
function Be() {
  customElements.get(ot) === void 0 && customElements.define(ot, Ye);
}
const kt = "admin-mascot:prefs:v1", wt = "admin-mascot:welcome-at:v1", ct = { quiet: null, paused: null, hidden: null, corner: null, seen: [] };
function F() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function V(i) {
  return typeof i == "boolean" ? i : null;
}
function Ke() {
  try {
    const i = JSON.parse(F()?.getItem(kt) ?? "null");
    if (typeof i != "object" || i === null) return { ...ct };
    const t = i;
    return {
      quiet: V(t.quiet),
      paused: V(t.paused),
      hidden: V(t.hidden),
      corner: J(t.corner),
      seen: Array.isArray(t.seen) ? t.seen.filter((e) => typeof e == "string") : []
    };
  } catch {
    return { ...ct };
  }
}
function Qe(i) {
  try {
    F()?.setItem(kt, JSON.stringify(i));
  } catch {
  }
}
function Ve() {
  try {
    const i = Number(F()?.getItem(wt));
    return Number.isFinite(i) && i > 0 ? i : null;
  } catch {
    return null;
  }
}
function Ge(i) {
  try {
    F()?.setItem(wt, String(i));
  } catch {
  }
}
function Ze(i, t = !1, e = "bottom-right") {
  return {
    enabled: i.enabled !== !1,
    quiet: typeof i.quiet == "boolean" ? i.quiet : t,
    paused: i.paused === !0,
    corner: J(i.corner) ?? e,
    seen: Array.isArray(i.seen) ? i.seen.filter((n) => typeof n == "string") : []
  };
}
class Je {
  #e;
  #a;
  #i;
  #s;
  #t;
  #r;
  #n;
  #c = Promise.resolve();
  constructor(t) {
    this.#e = t.api, this.#a = t.server, this.#i = t.quietForced, this.#s = t.locked, this.#t = { ...t.local, seen: [...t.local.seen] }, this.#r = t.onChange, this.#n = t.save ?? Qe;
  }
  view() {
    return {
      quiet: this.#i || (this.canQuiet ? this.#t.quiet ?? this.#a.quiet : this.#a.quiet),
      paused: this.#t.paused ?? this.#a.paused,
      hidden: this.#t.hidden ?? !this.#a.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#i && !this.#s;
  }
  /** The corner in force: the person's own drag while it stands, the server's value otherwise. A locked panel has only the administrator's. */
  get corner() {
    return this.#s ? this.#a.corner : this.#t.corner ?? this.#a.corner;
  }
  /** Whether the person may move the mascot: not when the administrator has locked the personal settings. */
  get canMove() {
    return !this.#s;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#e !== null;
  }
  isSeen(t) {
    return this.#a.seen.includes(t) || this.#t.seen.includes(t);
  }
  /**
   * The settings as the server holds them now. `saved` is true right after the person saved them on the screen: a corner
   * chosen there is newer than a drop the server once refused, so the browser lets that one go.
   */
  reload(t, e = !1) {
    e && this.#t.corner !== null && t.server.corner !== this.#a.corner && (this.#t.corner = null, this.#n(this.#t)), this.#e = t.api, this.#a = t.server, this.#i = t.quietForced, this.#s = t.locked, this.#r(this.view());
  }
  toggle(t) {
    t === "quiet" && !this.canQuiet || this.#A(t, !this.view()[t]);
  }
  setHidden(t) {
    this.#A("hidden", t);
  }
  /** Where the person dropped the mascot. Like the other choices: shown at once, kept in the browser until the server has it. */
  setCorner(t) {
    if (!(!this.canMove || t === this.corner)) {
      if (this.#t.corner = t, this.#r(this.view()), this.#e === null) {
        this.#n(this.#t);
        return;
      }
      this.#f({ corner: t }, { key: "corner", value: t });
    }
  }
  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(t) {
    this.isSeen(t) || (this.#t.seen = [...this.#t.seen, t], this.#n(this.#t), this.#e !== null && this.#f({ seen: [t] }, null));
  }
  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(t) {
    return this.#e === null ? Promise.resolve() : this.#f({ dnd_until: t }, null);
  }
  /** Resolves when every write sent so far has been answered. */
  settled() {
    return this.#c;
  }
  #A(t, e) {
    if (this.#t[t] = e, this.#r(this.view()), this.#e === null) {
      this.#n(this.#t);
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
        this.#n(this.#t);
        return;
      }
      this.#a = Ze(s, this.#a.quiet, this.#a.corner), e !== null && this.#t[e.key] === e.value && (this.#t[e.key] = null, this.#n(this.#t));
      const r = this.#t.seen.filter((a) => !this.#a.seen.includes(a));
      r.length !== this.#t.seen.length && (this.#t.seen = r, this.#n(this.#t)), this.#r(this.view());
    }), this.#c;
  }
}
function ts(i) {
  for (const t of document.cookie.split("; ")) {
    const e = t.indexOf("=");
    if (e > 0 && t.slice(0, e) === i) return t.slice(e + 1);
  }
  return null;
}
function es() {
  const i = ts("XSRF-TOKEN");
  if (i !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(i) };
    } catch {
      return {};
    }
  const t = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return t ? { "X-CSRF-TOKEN": t } : {};
}
class ss {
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
          ...n === void 0 ? {} : { "Content-Type": "application/json", ...es() }
        },
        ...n === void 0 ? {} : { body: JSON.stringify(n) }
      });
      if (!s.ok) return null;
      const r = await s.json(), a = typeof r == "object" && r !== null ? r.payload : null, o = typeof a == "object" && a !== null ? a.prefs : null;
      return typeof o == "object" && o !== null && !Array.isArray(o) ? o : null;
    } catch {
      return null;
    }
  }
}
function ns(i, t, e) {
  return i.height <= 0 || i.right <= t.left || i.left >= t.right || i.top + i.height <= t.top ? 0 : Math.max(0, Math.ceil(t.bottom - (i.top - e)));
}
function is(i, t, e) {
  return i.reduce((n, s) => Math.max(n, ns(s, t, e)), 0);
}
const ht = "(prefers-reduced-motion: reduce)", rs = 1e3, as = ".uid-toast-list", os = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', ls = 8, cs = 120, hs = 3600 * 1e3, ut = 60, us = /* @__PURE__ */ new Set([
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
  "theme:change",
  "notifications:change",
  "status:change"
]);
function dt(i) {
  return { enabled: i.enabled, quiet: i.quiet, paused: i.paused, corner: i.corner, seen: i.seen };
}
function ft(i, t) {
  return i.api === null ? null : new ss(i.api, () => t.locale);
}
function ds() {
  const i = navigator, t = i.userAgentData?.platform ?? i.platform ?? "";
  return /mac|iphone|ipad/i.test(t) ? "⌘K" : "Ctrl+K";
}
class fs {
  #e;
  #a;
  #i;
  #s;
  #t;
  #r;
  #n = null;
  #c = null;
  #A = 0;
  #f = 0;
  #q = null;
  #P = null;
  #T = [];
  #k = null;
  #L = null;
  #h = null;
  #w = null;
  #M = null;
  #E = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #m = 0;
  #y = null;
  #d = !1;
  #z = !1;
  /** The pack in the element, or the one about to be: the built-in one until another has come. */
  #D = Q;
  /** Whether the first pack has come and the mascot has started. */
  #_ = !1;
  /** The address of the pack asked for; `undefined` before the first look at the config. A failed address is not asked again. */
  #$ = void 0;
  /** Counts the choices of a pack, so that an answer that comes late for an earlier choice is dropped. */
  #S = 0;
  #N;
  #I;
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #R = !0;
  /** Counts the asks for a hint, so that an answer that comes after the person went elsewhere is dropped. */
  #v = 0;
  /** Takes the listeners of the ring off; null while no ring stands. */
  #C = null;
  #O = 0;
  constructor(t, e, n, s = {}) {
    const r = s.random ?? Math.random;
    this.#e = t, this.#a = n, this.#i = e, this.#I = r, this.#N = s.loadPack ?? ((o) => _e(o)), this.#s = new Zt(e.phrases, () => t.locale, r), this.#t = new Je({
      api: ft(e, t),
      server: dt(e),
      quietForced: e.quietForced,
      locked: e.locked,
      local: Ke(),
      onChange: (o) => this.#o(() => this.#bt(o))()
    });
    const a = this.#t.view();
    this.#r = Et({
      now: Date.now(),
      authenticated: t.session.authenticated,
      lastWelcomeAt: Ve(),
      quiet: a.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#t.isSeen("search"),
      hidden: document.hidden,
      modifiers: {
        dark: t.theme === "dark",
        disguise: t.session.impersonating || t.session.rolePreview,
        reduced: window.matchMedia(ht).matches,
        paused: a.paused || document.hidden
      }
    });
  }
  start() {
    this.#rt(), this.#l();
  }
  /**
   * Everything after the first pack is in hand: the character is drawn, the Director is fed and the listeners are
   * on. A pack from the server makes this wait for it, so that the greeting does not go to a character that is not
   * there yet.
   */
  #X() {
    this.#Y(), this.#u({ type: "tick" }), this.#P = this.#e.events.onAny(
      this.#o((s, r) => {
        us.has(s) && this.#u({ type: "event", name: s, payload: r });
      })
    ), this.#e.page !== null && this.#u({ type: "event", name: "page:enter", payload: { kind: this.#e.page } }), this.#p(window, "online", () => this.#u({ type: "online", online: !0 })), this.#p(window, "offline", () => this.#u({ type: "online", online: !1 })), this.#p(document, "visibilitychange", () => this.#at());
    const t = window.matchMedia(ht), e = this.#o(() => this.#u({ type: "modifier", name: "reduced", on: t.matches }));
    t.addEventListener("change", e), this.#T.push(() => t.removeEventListener("change", e));
    const n = { passive: !0, capture: !0 };
    this.#p(window, "pointermove", (s) => {
      this.#st(), this.#yt(s);
    }, n), this.#p(window, "pointerdown", () => this.#st(), n), this.#p(window, "keydown", () => this.#st(), n), this.#K();
  }
  stop() {
    if (!this.#d) {
      this.#d = !0, this.#P?.(), this.#P = null, this.#v++, this.#J(), this.#L?.disconnect(), this.#L = null, this.#k = null, this.#w?.disconnect(), this.#w = null, this.#h = null, this.#M !== null && clearTimeout(this.#M), this.#M = null, cancelAnimationFrame(this.#E), this.#y !== null && clearTimeout(this.#y), this.#y = null, this.#c !== null && clearTimeout(this.#c), this.#c = null, cancelAnimationFrame(this.#f);
      for (const t of this.#T.splice(0)) t();
      this.#B();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(t, e = !1) {
    if (this.#d) return;
    e && (this.#m = 0);
    const n = vt(t);
    this.#i = n, this.#s.setBooks(n.phrases), this.#l(), this.#rt(), this.#R = e;
    try {
      this.#t.reload({ api: ft(n, this.#e), server: dt(n), quietForced: n.quietForced, locked: n.locked }, e);
    } finally {
      this.#R = !0;
    }
    const s = this.#n;
    s !== null && (this.#U(s), s.setSize(n.size), s.setCapabilities(this.#b()), s.setItems(this.#H()), s.setPoke(this.#V()), s.hidden = !this.#F()), this.#u({ type: "tick" });
  }
  crash(t) {
    if (this.#z) return;
    this.#z = !0;
    try {
      this.stop();
    } catch {
    }
    const e = t instanceof Error ? t.message : String(t);
    this.#e.warn(`The mascot stopped after an error: ${e}`), this.#a.crashed();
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
  #p(t, e, n, s) {
    const r = this.#o(n);
    t.addEventListener(e, r, s), this.#T.push(() => t.removeEventListener(e, r, s));
  }
  /**
   * Puts the pack the config names in place. The built-in character is there at once, as it always was. Any other
   * comes from the server: until it has, the character is not drawn, and when it cannot be had (the server says
   * no, the answer is not a pack) the built-in one is drawn instead and the console says why.
   */
  #l() {
    const t = this.#i.pack.url;
    if (t === this.#$) return;
    this.#$ = t;
    const e = ++this.#S;
    if (t === null) {
      this.#g(Q);
      return;
    }
    this.#N(t).then(
      this.#o((n) => {
        e === this.#S && this.#g(n);
      }),
      this.#o((n) => {
        e === this.#S && (this.#e.warn(`The pack ${this.#i.pack.id} was not loaded, the built-in one is shown: ${n instanceof Error ? n.message : String(n)}`), this.#g(Q));
      })
    );
  }
  /** The first pack starts the mascot; a later one takes the place of the character that is drawn. */
  #g(t) {
    if (!this.#d) {
      if (this.#B(), this.#D = t, this.#s.setPack(t.manifest.phrases ?? {}), !this.#_) {
        this.#_ = !0, this.#X();
        return;
      }
      this.#Y(), this.#x();
    }
  }
  #Y() {
    if (this.#n !== null || this.#d) return;
    Be();
    const t = document.createElement("admin-mascot");
    t.onAction = this.#o((e) => this.#mt(e)), t.onSelect = this.#o((e) => this.#ft(e)), t.onError = (e) => this.crash(e), t.onPoke = this.#o(() => this.#u({ type: "poke" })), t.onCardClose = this.#o(() => this.#J()), t.onMove = this.#o((e) => this.#t.setCorner(e)), t.hidden = !this.#F(), document.body.append(t), t.mount({
      pack: this.#D,
      corner: this.#t.corner,
      size: this.#i.size,
      prefs: this.#et(),
      capabilities: this.#b(),
      items: this.#H(),
      labels: {
        open: this.#s.get("menu.open"),
        pause: this.#s.get("menu.pause"),
        quiet: this.#s.get("menu.quiet"),
        dndHour: this.#s.get("menu.dnd-hour"),
        dndDay: this.#s.get("menu.dnd-day"),
        settings: this.#s.get("menu.settings"),
        hide: this.#s.get("menu.hide"),
        show: this.#s.get("menu.show"),
        hint: this.#s.get("menu.hint"),
        search: this.#s.get("menu.search"),
        support: this.#s.get("menu.support")
      }
    }), this.#n = t, t.setLifeOffsets(this.#I() * ut, this.#I() * ut), t.setPoke(this.#V()), t.setDraggable(this.#t.canMove), t.render(this.#r.state, this.#r.modifiers), t.setConcern(G(this.#r));
  }
  /** Puts the character in the corner in force and lets it be taken from there only where the person may move it. */
  #U(t) {
    t.setCorner(this.#t.corner), t.setDraggable(this.#t.canMove), this.#x();
  }
  #B() {
    this.#n?.destroy(), this.#n = null;
  }
  #F() {
    return this.#i.showOnLogin || this.#e.page !== null && this.#e.page !== "login";
  }
  #u(t) {
    if (this.#d) return;
    const e = this.#r, n = Ct(e, t, Date.now(), this.#j());
    if (this.#r = n.state, t.type === "event" && t.name === "auth:change" && !n.state.authenticated && (this.#i = { ...this.#i, menu: { items: [], dropped: 0 }, help: Ft, api: null, screen: null }), this.#n !== null) {
      t.type === "event" && t.name === "page:enter" && (this.#n.hidden = !this.#F(), this.#it(), this.#n.setCapabilities(this.#b())), t.type === "event" && t.name === "auth:change" && (this.#it(), this.#n.setItems(this.#H()), this.#n.setCapabilities(this.#b())), (n.state.state !== e.state || !ps(n.state, e)) && this.#n.render(n.state.state, n.state.modifiers);
      const s = G(n.state);
      s !== G(e) && this.#n.setConcern(s);
    }
    t.type === "event" && t.name === "toast" && this.#G();
    for (const s of n.effects) this.#Q(s);
    this.#c !== null && clearTimeout(this.#c), this.#c = null, n.wakeAt !== null && (this.#c = setTimeout(
      this.#o(() => this.#u({ type: "tick" })),
      Math.max(0, n.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #G() {
    if (typeof ResizeObserver > "u") return;
    const t = document.querySelector(as);
    t === null || t === this.#k || (this.#L?.disconnect(), this.#k = t, this.#L = new ResizeObserver(this.#o(() => this.#x())), this.#L.observe(t), this.#x());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #K() {
    if (typeof MutationObserver > "u") return;
    const t = this.#o(() => {
      this.#M = null;
      const r = document.querySelector(os);
      r !== this.#h && (this.#w?.disconnect(), this.#w = null, this.#h = r, r !== null && typeof ResizeObserver < "u" && (this.#w = new ResizeObserver(this.#o(() => this.#x())), this.#w.observe(r))), this.#x();
    }), e = () => {
      this.#M === null && (this.#M = setTimeout(t, cs));
    }, n = new MutationObserver(this.#o(e));
    n.observe(document.body, { childList: !0, subtree: !0 }), this.#T.push(() => n.disconnect());
    const s = () => {
      this.#h === null || this.#E !== 0 || (this.#E = requestAnimationFrame(this.#o(() => {
        this.#E = 0, this.#x();
      })));
    };
    this.#p(window, "scroll", s, { passive: !0, capture: !0 }), this.#p(window, "resize", s, { passive: !0 }), e();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #x() {
    const t = this.#n;
    if (t === null) return;
    const e = t.naturalBox(), n = [];
    for (const s of [this.#k, this.#h]) {
      if (s === null || !s.isConnected) continue;
      const r = s.getBoundingClientRect();
      n.push({ left: r.left, right: r.right, top: r.top, height: r.height });
    }
    t.setLift(e === null ? 0 : is(n, e, ls));
  }
  #Q(t) {
    if (t.type === "persist") {
      Ge(t.lastWelcomeAt);
      return;
    }
    if (t.type === "seen") {
      this.#t.markSeen(t.hint);
      return;
    }
    if (t.type === "move") {
      this.#n?.move(t.move);
      return;
    }
    const e = (this.#e.user?.name ?? "").trim().split(/\s+/)[0] ?? "", n = this.#s.get(t.phrase, { name: e, key: ds() }, this.#W() !== "plain");
    this.#n?.say(n, void 0, t.phrase.startsWith("grumble."));
  }
  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #W() {
    const t = this.#i.director.profile;
    return t === "lively" && !this.#s.native("grumble.wait") ? "calm" : t;
  }
  #j() {
    return { ...this.#i.director, profile: this.#W() };
  }
  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #V() {
    return this.#W() === "lively" && !this.#i.director.disabled.includes("poke");
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #H() {
    return this.#r.authenticated ? Nt(this.#i.menu.items, this.#e.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #b() {
    const t = this.#r.authenticated && this.#t.remote, e = this.#i.screen, n = t && e !== null ? P(`${this.#e.base}/screens/${e}`, location.href) : null, s = this.#i.help, r = this.#r.authenticated;
    return {
      quiet: this.#t.canQuiet,
      dnd: t,
      settingsHref: n,
      hint: this.#nt(),
      // The core before 1.86 has no `ctx.search`: there is nothing to open, so the item is not offered.
      search: r && s.search && this.#e.search !== void 0,
      support: r && s.support !== null ? Qt(s.support, this.#e.locale, this.#s.get("menu.support")) : null
    };
  }
  /** The key of the screen the person is on, from the address of the page. */
  #Z() {
    return Xt(location.pathname, this.#e.base);
  }
  #nt() {
    const t = this.#Z();
    return this.#r.authenticated && this.#i.help.api !== null && t !== null && this.#i.help.keys.includes(t);
  }
  /** The text of a hint is asked for only now, by the person's choice: the wiki changes between loads and the server checks the access each time. */
  #ot() {
    const t = this.#i.help.api, e = this.#Z();
    if (t === null || e === null || !this.#nt()) return;
    const n = ++this.#v;
    Yt(t, e, this.#e.locale).then(
      this.#o((s) => {
        n === this.#v && !this.#d && this.#lt(s);
      })
    );
  }
  /** A hint that cannot be had (gone, closed, the network) is told as no hint: the card never says which. */
  #lt(t) {
    const e = this.#n;
    if (e === null) return;
    const n = t?.url ?? null;
    e.showCard({
      title: t?.title ?? this.#s.get("menu.hint"),
      text: t?.text ?? this.#s.get("help.none"),
      ...n === null ? {} : { link: { href: n, label: this.#s.get("help.more"), external: Bt(n) } },
      closeLabel: this.#s.get("help.close")
    });
    const s = t?.point ?? null;
    s !== null && this.#ct(s);
  }
  /** The ring follows the element while the card is open: it goes when the element is out of sight and comes back with it. */
  #ct(t) {
    this.#J();
    const e = st(t);
    if (e === null) return;
    this.#n?.setRing(e);
    const n = this.#o(() => {
      this.#O === 0 && (this.#O = requestAnimationFrame(
        this.#o(() => {
          this.#O = 0, this.#n?.setRing(st(t));
        })
      ));
    }), s = { passive: !0, capture: !0 };
    window.addEventListener("scroll", n, s), window.addEventListener("resize", n, s), this.#C = () => {
      window.removeEventListener("scroll", n, s), window.removeEventListener("resize", n, s), cancelAnimationFrame(this.#O), this.#O = 0;
    };
  }
  #J() {
    this.#C?.(), this.#C = null;
  }
  #it() {
    this.#v++, this.#n?.closeCard();
  }
  #ht() {
    return {
      screen: this.#s.get("help.screen"),
      language: this.#s.get("help.language"),
      version: this.#s.get("help.version"),
      subject: this.#s.get("help.subject")
    };
  }
  /** The window of the consent: it lists what can go along before the person chooses, and nothing goes to a server of the package. */
  #ut() {
    const t = this.#i.help.support;
    if (t === null || !this.#r.authenticated) return;
    const e = this.#ht(), n = { screen: this.#Z(), locale: this.#e.locale, version: this.#i.help.version }, s = Kt(t, n, e);
    s !== null && this.#n?.showCard({
      title: this.#s.get("help.support-title"),
      consent: {
        text: this.#s.get("help.support-text"),
        details: bt(n, e),
        attach: { href: s.attach, label: this.#s.get("help.attach") },
        plain: { href: s.plain, label: this.#s.get("help.plain") },
        external: s.external
      },
      closeLabel: this.#s.get("help.close")
    });
  }
  /** The panel's own search opens; what is typed there is not known to the mascot (ADR-004). */
  #dt() {
    this.#r.authenticated && this.#i.help.search && this.#e.search?.open();
  }
  #rt() {
    this.#i.menu.dropped > 0 && this.#e.warn(`${this.#i.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #ft(t) {
    window.dispatchEvent(new CustomEvent(Lt, { detail: { id: t } }));
  }
  #mt(t) {
    t === "pause" ? this.#t.toggle("paused") : t === "quiet" ? this.#t.toggle("quiet") : t === "hide" ? this.#t.setHidden(!0) : t === "show" ? this.#pt() : t === "hint" ? this.#ot() : t === "search" ? this.#dt() : t === "support" ? this.#ut() : this.#gt(t === "dnd-hour" ? Date.now() + hs : ms());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #pt() {
    this.#m > 0 && (this.#m = 0, this.#t.suspendUntil(null), this.#tt()), this.#t.view().hidden && this.#t.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #gt(t) {
    this.#t.suspendUntil(t), this.#m = t, this.#tt();
  }
  #tt() {
    this.#y !== null && clearTimeout(this.#y), this.#y = null;
    const t = this.#m - Date.now();
    t > 0 ? this.#y = setTimeout(
      this.#o(() => {
        this.#m = 0, this.#tt();
      }),
      t
    ) : this.#m = 0, this.#n?.setPrefs(this.#et());
  }
  #et(t = this.#t.view()) {
    return this.#m > 0 ? { ...t, hidden: !0 } : t;
  }
  #bt(t) {
    this.#d || (this.#n?.setPrefs(this.#et(t)), this.#n?.setCapabilities(this.#b()), this.#n !== null && this.#U(this.#n), this.#u({ type: "quiet", on: t.quiet, announce: this.#R && this.#t.canQuiet }), this.#at());
  }
  #at() {
    this.#u({ type: "hidden", on: document.hidden }), this.#u({ type: "modifier", name: "paused", on: this.#t.view().paused || document.hidden });
  }
  #st() {
    const t = Date.now();
    t - this.#A < rs || (this.#A = t, this.#u({ type: "activity" }));
  }
  #yt(t) {
    this.#q = { x: t.clientX, y: t.clientY }, !(this.#f !== 0 || this.#r.modifiers.reduced) && (this.#f = requestAnimationFrame(
      this.#o(() => {
        this.#f = 0;
        const e = this.#q, n = this.#n?.center() ?? null;
        if (e === null || n === null) return;
        const s = e.x - n.x, r = e.y - n.y, a = Math.hypot(s, r);
        if (a < 1) return this.#n?.look(0, 0);
        const o = Math.min(1, a / 160);
        this.#n?.look(s / a * o, r / a * o);
      })
    ));
  }
}
function ms() {
  const i = /* @__PURE__ */ new Date();
  return i.setHours(24, 0, 0, 0), i.getTime();
}
function G(i) {
  return i.modifiers.concern ? St(i) : null;
}
function ps(i, t) {
  return Object.keys(i.modifiers).every((n) => i.modifiers[n] === t.modifiers[n]);
}
function gs(i, t, e, n = {}) {
  const s = new fs(i, vt(t), e, n);
  try {
    s.start();
  } catch (r) {
    s.crash(r);
  }
  return { stop: () => s.stop(), apply: (r, a) => s.apply(r, a) };
}
export {
  gs as start
};
