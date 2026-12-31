const Fe = "admin-mascot:select", We = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function te(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
const He = /[\s\\\x00-\x1f\x7f]/;
function O(i, e) {
  if (i === "" || He.test(i) || i.startsWith("//")) return null;
  try {
    const t = new URL(i, e);
    if (t.protocol !== "http:" && t.protocol !== "https:" || i.startsWith("/") && t.origin !== new URL(e).origin) return null;
  } catch {
    return null;
  }
  return i.startsWith("/") || /^https?:\/\//i.test(i) ? i : null;
}
function V(i, e = location.href) {
  return typeof i != "string" || !i.startsWith("/") ? null : O(i, e);
}
function Xe(i, e) {
  const t = te(i), n = Array.isArray(t.items) ? t.items : [], s = [], a = /* @__PURE__ */ new Set();
  for (const o of n) {
    const l = te(o), d = l.id;
    if (typeof d != "string" || !We.test(d) || a.has(d)) continue;
    const g = {};
    for (const [u, f] of Object.entries(te(l.label)))
      typeof f == "string" && f.trim() !== "" && (g[u] = f);
    if (Object.keys(g).length !== 0) {
      if (l.kind === "link") {
        const u = typeof l.url == "string" ? O(l.url, e) : null;
        if (u === null) continue;
        s.push({ id: d, labels: g, kind: "link", url: u, newTab: l.new_tab === !0 });
      } else if (l.kind === "event")
        s.push({ id: d, labels: g, kind: "event", url: null, newTab: !1 });
      else
        continue;
      a.add(d);
    }
  }
  const r = t.dropped;
  return { items: s, dropped: typeof r == "number" && Number.isInteger(r) && r > 0 ? r : 0 };
}
function Te(i, e, t) {
  const n = e.split(/[-_]/)[0] ?? e;
  return i[e] ?? i[n] ?? i.en ?? Object.values(i)[0] ?? t;
}
function Ye(i, e) {
  return i.map((t) => ({
    id: t.id,
    label: Te(t.labels, e, t.id),
    kind: t.kind,
    href: t.url,
    newTab: t.newTab
  }));
}
const Le = /^(?:dashboard|(?:r|screens|settings)\/[A-Za-z0-9][A-Za-z0-9_.-]{0,62})$/, qe = /^[a-z0-9][a-z0-9_.:-]{0,63}$/, Be = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,}$/, Ke = /^[A-Za-z0-9._+-]{1,40}$/, Qe = 200, Ve = 80, Ge = 280, Ze = 80, Je = /\{(screen|locale|version)\}/g, et = { api: null, keys: [], search: !1, ask: !1, support: null, version: null };
function H(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function tt(i, e) {
  const t = H(i), n = t.target;
  if (typeof n != "string") return null;
  if (t.type === "link") {
    if (!/^https?:\/\//i.test(n) || O(n, e) === null) return null;
  } else if (t.type !== "mail" || !Be.test(n))
    return null;
  const s = {};
  for (const [a, r] of Object.entries(H(t.label)))
    typeof r == "string" && r.trim() !== "" && (s[a] = r.trim().slice(0, Ze));
  return { type: t.type, target: n, labels: s };
}
function st(i, e) {
  const t = H(i), n = Array.isArray(t.keys) ? [...new Set(t.keys.filter((a) => typeof a == "string" && Le.test(a)))].slice(0, Qe) : [], s = t.version;
  return {
    api: V(t.api, e),
    keys: n,
    search: t.search === !0,
    ask: t.ask === !0,
    support: tt(t.support, e),
    version: typeof s == "string" && Ke.test(s) ? s : null
  };
}
function nt(i, e) {
  const t = e.replace(/\/+$/, "");
  let n = i;
  if (t !== "") {
    if (n !== t && !n.startsWith(`${t}/`)) return null;
    n = n.slice(t.length);
  }
  if (n = n.replace(/\/+$/, ""), n === "") return "dashboard";
  const [, s, a, ...r] = n.split("/");
  if (a === void 0) return null;
  const o = s === "r" ? 2 : s === "screens" || s === "settings" ? 0 : -1;
  if (r.length > o) return null;
  const l = `${s}/${a}`;
  return Le.test(l) ? l : null;
}
function G(i, e) {
  return i.length > e ? `${i.slice(0, e - 1).trimEnd()}…` : i;
}
async function it(i, e, t) {
  try {
    const n = await fetch(`${i}/hint?key=${encodeURIComponent(e)}`, {
      credentials: "same-origin",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", "X-Admin-Locale": t }
    });
    if (!n.ok) return null;
    const s = H(H(await n.json()).payload), a = typeof s.title == "string" ? s.title.trim() : "";
    if (a === "") return null;
    const r = typeof s.text == "string" ? s.text.trim() : "", o = typeof s.url == "string" ? O(s.url, location.href) : null, l = typeof s.point == "string" && qe.test(s.point) ? s.point : null;
    return { title: G(a, Ve), text: G(r, Ge), url: o, point: l };
  } catch {
    return null;
  }
}
function Ne(i) {
  try {
    return new URL(i, location.href).origin !== location.origin;
  } catch {
    return !0;
  }
}
function he(i) {
  if (!qe.test(i)) return null;
  for (const e of Array.from(document.querySelectorAll(`[data-testid="${i}"]`))) {
    const t = e.getBoundingClientRect();
    if (!(t.width <= 0 || t.height <= 0) && getComputedStyle(e).visibility !== "hidden" && !(t.bottom <= 0 || t.right <= 0 || t.top >= window.innerHeight || t.left >= window.innerWidth))
      return { left: t.left, top: t.top, width: t.width, height: t.height };
  }
  return null;
}
function Oe(i, e) {
  const t = [];
  return i.screen !== null && t.push({ label: e.screen, value: i.screen }), t.push({ label: e.language, value: i.locale }), i.version !== null && t.push({ label: e.version, value: i.version }), t;
}
function at(i, e, t, n = location.href) {
  if (i.type === "mail") {
    const o = `mailto:${i.target}?subject=${encodeURIComponent(t.subject)}`, l = Oe(e, t).map((d) => `${d.label}: ${d.value}`).join(`\r
`);
    return { attach: `${o}&body=${encodeURIComponent(l)}`, plain: o, external: !1 };
  }
  const s = (o) => i.target.replace(Je, (l, d) => encodeURIComponent(o[d] ?? "")), a = s({ screen: e.screen ?? "", locale: e.locale, version: e.version ?? "" }), r = s({});
  return O(a, n) === null || O(r, n) === null ? null : { attach: a, plain: r, external: !0 };
}
function rt(i, e, t) {
  return Te(i.labels, e, t);
}
function ot(i) {
  for (const e of document.cookie.split("; ")) {
    const t = e.indexOf("=");
    if (t > 0 && e.slice(0, t) === i) return e.slice(t + 1);
  }
  return null;
}
function Pe() {
  const i = ot("XSRF-TOKEN");
  if (i !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(i) };
    } catch {
      return {};
    }
  const e = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return e ? { "X-CSRF-TOKEN": e } : {};
}
class lt {
  constructor(e, t) {
    this.base = e, this.locale = t;
  }
  base;
  locale;
  get() {
    return this.#s("GET", "show");
  }
  put(e) {
    return this.#s("PUT", "update", e);
  }
  async #s(e, t, n) {
    try {
      const s = await fetch(`${this.base}/${t}`, {
        method: e,
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Admin-Locale": this.locale(),
          ...n === void 0 ? {} : { "Content-Type": "application/json", ...Pe() }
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
const fe = 3, ct = 500, dt = 2e3, ut = 120, ht = 6;
function ce(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function ft(i) {
  if (!Array.isArray(i)) return [];
  const e = [];
  for (const t of i) {
    const n = ce(t), s = typeof n.title == "string" ? n.title.trim() : "";
    if (s === "") continue;
    const a = typeof n.url == "string" ? O(n.url, location.href) : null;
    if (e.push({ title: G(s, ut), href: a, external: a !== null && Ne(a) }), e.length >= ht) break;
  }
  return e;
}
async function mt(i, e, t, n, s) {
  try {
    const a = await fetch(`${i}/ask`, {
      method: "POST",
      credentials: "same-origin",
      signal: s,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
        "X-Admin-Locale": n,
        ...Pe()
      },
      body: JSON.stringify(t === null ? { question: e } : { question: e, key: t })
    });
    if (a.status === 429) return { kind: "limit" };
    if (!a.ok) return { kind: "unavailable" };
    const r = ce(ce(await a.json()).payload), o = typeof r.answer == "string" ? r.answer.trim() : "";
    return o !== "" ? { kind: "answer", answer: G(o, dt), sources: ft(r.sources) } : r.reason === "no_sources" ? { kind: "none" } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
function Y(i) {
  return typeof i == "number" && Number.isFinite(i) && i >= 0 ? i : null;
}
function pt(i) {
  if (typeof i != "object" || i === null || Array.isArray(i)) return null;
  const e = i, t = Y(e.total);
  if (t === null) return null;
  const n = { total: t }, s = Y(e.db);
  if (s !== null) {
    n.db = s;
    const r = Y(e.dbCount);
    r !== null && Number.isInteger(r) && (n.dbCount = r);
  }
  const a = Y(e.http);
  return a !== null && (n.http = a), n;
}
function me(i, e) {
  const t = { minimumFractionDigits: e, maximumFractionDigits: e };
  try {
    return new Intl.NumberFormat(i, t);
  } catch {
    return new Intl.NumberFormat("en", t);
  }
}
function gt(i, e, t, n) {
  const s = me(e, 1), a = me(e, 0), r = (d) => d < 1e3 ? i.get("lens.millis", { n: a.format(d) }) : i.get("lens.seconds", { n: s.format(d / 1e3) }), o = [];
  n.db !== void 0 && o.push(
    n.dbCount === void 0 ? i.get("lens.db", { time: r(n.db) }) : i.get("lens.db-count", { time: r(n.db), count: a.format(n.dbCount) })
  ), n.http !== void 0 && n.http > 0 && o.push(i.get("lens.http", { time: r(n.http) }));
  const l = { total: r(t), server: r(n.total) };
  return o.length === 0 ? i.get("lens.short", l) : i.get("lens.line", { ...l, parts: o.join(/^zh(?:[-_]|$)/i.test(e) ? "，" : ", ") });
}
const bt = ["plain", "calm", "lively"], j = /* @__PURE__ */ new Set(["privacy", "danger", "offline", "error", "blocked", "lost"]), I = {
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
}, yt = {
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
}, W = {
  profile: "plain",
  character: yt,
  thinkingMs: 1200,
  longWaitMs: 8e3,
  sleepMs: 300 * 1e3,
  momentMs: { success: 1200, error: 1500, welcome: 2500, shrug: 1500, blocked: 2e3, lost: 2e3 },
  cooldownMs: { success: 3e4, error: 1e4, speak: 2e4 },
  welcomeEveryMs: 480 * 60 * 1e3,
  hintDelayMs: 6e3,
  disabled: [],
  signalPhrases: !1,
  concernEveryMs: 30 * 6e4,
  lens: !1,
  lensMs: 3e3,
  lensEveryMs: 6e4,
  season: null
};
function kt(i) {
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
    longWaitLine: !1,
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
    concernLineNextAt: 0,
    asking: !1,
    lensNextAt: 0
  };
}
function vt(i) {
  let e = null;
  for (const t of i.concern.values()) {
    if (t === "error") return "error";
    e = "warning";
  }
  return e;
}
const pe = -1;
function L(i, e) {
  return i.name === e ? i.payload : null;
}
function wt(i, e, t, n = W) {
  const s = {
    ...i,
    modifiers: { ...i.modifiers },
    requests: { ...i.requests },
    cooldownUntil: { ...i.cooldownUntil },
    concern: new Map(i.concern)
  }, a = [];
  let r = null, o = !1, l = !1, d = !1, g = !1, u = !1, f = null, y = !1;
  s.moment !== null && t >= s.moment.until && (s.moment = null);
  const c = (h) => n.disabled.includes(h), M = (h) => s.quiet || t < s.cooldownUntil.speak ? !1 : (s.cooldownUntil.speak = t + n.cooldownMs.speak, a.push({ type: "speak", phrase: h }), !0), S = (h) => s.moment !== null && I[s.moment.kind] < I[h] ? !1 : (s.moment = { kind: h, until: t + n.momentMs[h] }, !0);
  switch (e.type) {
    case "activity": {
      const h = t - s.lastActivityAt - n.sleepMs;
      h >= 0 && (r = h), s.lastActivityAt = t, s.yawned = !1;
      break;
    }
    case "hidden":
      s.hidden = e.on;
      break;
    case "poke":
      o = !0;
      break;
    case "asking":
      s.asking = e.on, e.on ? s.requests[pe] = { at: t, background: !1 } : (delete s.requests[pe], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1, s.longWaitLine = !1));
      break;
    case "online":
      s.browserOffline = !e.online, e.online && (s.networkDown = !1);
      break;
    case "modifier":
      s.modifiers[e.name] = e.on;
      break;
    case "quiet":
      l = e.on && !s.quiet && e.announce === !0, s.quiet = e.on;
      break;
    case "tick":
      break;
    case "event": {
      const h = L(e, "page:enter");
      if (h !== null && (h.kind === "forbidden" && !c("blocked") && S("blocked"), h.kind === "notFound" && !c("lost") && S("lost"), s.authenticated && h.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = t + n.hintDelayMs), s.authenticated && !s.greeted && h.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || t - s.lastWelcomeAt >= n.welcomeEveryMs) && !c("welcome") && S("welcome")))) {
        s.lastWelcomeAt = t, a.push({ type: "persist", lastWelcomeAt: t });
        const X = m();
        X === null ? M("welcome") : M(X) && !s.modifiers.paused && !s.modifiers.reduced && a.push({ type: "move", move: "nod" });
      }
      const D = L(e, "request:start");
      D !== null && (s.requests[D.id] = { at: t, background: D.background });
      const E = L(e, "request:end");
      if (E !== null) {
        const _ = s.requests[E.id];
        delete s.requests[E.id];
        const X = s.longWaitLine;
        if (Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1, s.longWaitLine = !1), E.ok) {
          if (s.networkDown = !1, d = _?.background !== !0, _ !== void 0 && !_.background && E.ms >= n.lensMs) {
            const ee = pt(E.timing);
            ee !== null && ee.total <= E.ms && (f = { ms: E.ms, timing: ee }, y = X);
          }
        } else E.error === "network" ? s.networkDown = !0 : E.error === "server" && _?.background !== !0 && v();
      }
      const P = L(e, "toast");
      P?.level === "success" && b(), P?.level === "error" && v();
      const C = L(e, "notifications:change");
      C !== null && C.added > 0 && !s.hidden && !c("notifications") && (C.level === "success" && b(), C.level === "error" && v(!1), C.level === "warning" && (g = !0));
      const w = L(e, "status:change");
      if (w !== null && typeof w.key == "string") {
        const _ = s.concern.get(w.key);
        w.status === "warning" || w.status === "error" ? (s.concern.set(w.key, w.status), w.status === "error" && _ !== "error" && (u = !0)) : s.concern.delete(w.key);
      }
      L(e, "confirm:open")?.destructive === !0 && !s.danger && !c("danger") && (s.danger = !0, M("danger")), e.name === "confirm:close" && (s.danger = !1), e.name === "reveal:open" && (s.reveal = !0), e.name === "reveal:close" && (s.reveal = !1);
      const k = L(e, "field:focus");
      k !== null && (s.field = k.sensitive), e.name === "field:blur" && (s.field = !1), e.name === "search:open" && (s.search = !0), e.name === "search:close" && (s.search = !1), L(e, "search:results")?.empty === !0 && s.search && !c("shrug") && S("shrug");
      const T = L(e, "auth:change");
      T !== null && (s.authenticated = T.authenticated, T.authenticated || (s.greeted = !1, s.concern.clear()), s.modifiers.disguise = T.impersonating || T.rolePreview);
      const ue = L(e, "theme:change");
      ue !== null && (s.modifiers.dark = ue.theme === "dark");
      break;
    }
  }
  function m() {
    const h = n.season;
    return h === null || !h.today || n.profile !== "lively" || c("seasons") || s.hidden || j.has(i.state) || t < s.silentUntil ? null : `season.${h.id}.greeting`;
  }
  function v(h = !0) {
    c("error") || t < s.cooldownUntil.error || (s.cooldownUntil.error = t + n.cooldownMs.error, S("error") && h && M("error"));
  }
  function b() {
    c("success") || t < s.cooldownUntil.success || (s.cooldownUntil.success = t + n.cooldownMs.success, S("success"));
  }
  s.modifiers.concern = s.concern.size > 0 && !c("concern");
  const J = t - s.lastActivityAt >= n.sleepMs, A = xt(s), q = A === null ? 0 : t - A;
  let p = J ? "sleep" : "idle";
  const R = (h) => {
    I[h] < I[p] && (p = h);
  };
  return (s.field || s.reveal) && !c("privacy") && R("privacy"), s.danger && R("danger"), (s.browserOffline || s.networkDown) && !c("offline") && R("offline"), q >= n.longWaitMs && !c("long-wait") ? R("long-wait") : q >= n.thinkingMs && !c("thinking") && R("thinking"), s.search && !c("search") && R("search"), s.moment !== null && I[s.moment.kind] <= I[p] && (p = s.moment.kind), s.state = p, q >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, c("long-wait") || (s.longWaitLine = M("long-wait"))), Ue(), $e(), je(), s.hintAt !== null && t >= s.hintAt && (s.hintAt = null, !s.quiet && !c("search") && (p === "idle" || p === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = t + n.cooldownMs.speak, a.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: a, wakeAt: At(s, t, n, A) };
  function $e() {
    !n.signalPhrases || s.hidden || j.has(p) || t < s.silentUntil || (g && M("notification"), u && !c("concern") && t >= s.concernLineNextAt && M("concern") && (s.concernLineNextAt = t + n.concernEveryMs));
  }
  function je() {
    f === null || !n.lens || c("lens") || !s.authenticated || s.asking || s.quiet || s.hidden || s.modifiers.paused || j.has(p) || t < s.silentUntil || t < s.lensNextAt || t < s.cooldownUntil.speak && !y || (s.lensNextAt = t + n.lensEveryMs, s.cooldownUntil.speak = t + n.cooldownMs.speak, a.push({ type: "lens", ms: f.ms, timing: f.timing }));
  }
  function Ue() {
    const h = n.character, D = j.has(p);
    (D || j.has(i.state)) && (s.silentUntil = t + h.silenceAfterMs);
    const E = !D && t >= s.silentUntil && !s.hidden, P = n.profile !== "plain" && E && !s.modifiers.paused && !s.modifiers.reduced, C = n.profile === "lively" && E;
    s.modifiers.life = P && !c("life");
    const w = (k) => {
      P && a.push({ type: "move", move: k });
    }, z = (k, N, T = !1) => {
      if (s.lines >= h.maxLines || s.quiet && !T) return !1;
      if (N) {
        if (t < s.cooldownUntil.speak) return !1;
        s.cooldownUntil.speak = t + n.cooldownMs.speak;
      }
      return s.lines += 1, a.push({ type: "speak", phrase: k }), !0;
    };
    if (P && !c("life") && !s.yawned && p === "idle") {
      const k = s.lastActivityAt + n.sleepMs;
      t >= k - h.yawnLeadMs && t < k && (s.yawned = !0, w("yawn"));
    }
    if (r !== null) {
      P && !c("life") && w("stretch");
      const k = r >= h.wakeAfterMs && t >= s.wakeNextAt;
      C && !c("grumble") && k && z("grumble.wake", !0) && (s.wakeNextAt = t + h.wakeEveryMs);
    }
    if (A === null)
      d && s.waitLines > 0 && C && !c("grumble") && z("grumble.relief", !0), s.waitLines > 0 && (s.waitCooldownUntil = t + h.waitCooldownMs), s.waitStep = 0, s.waitLines = 0;
    else if (C && !c("grumble")) {
      const k = (N, T) => {
        t >= s.waitCooldownUntil && z(N, !0) && (s.waitLines += 1, w(T));
      };
      s.waitStep < 2 && q >= h.waitStepsMs[1] ? (s.waitStep = 2, k("grumble.wait-long", "huff")) : s.waitStep < 1 && q >= h.waitStepsMs[0] && (s.waitStep = 1, k("grumble.wait", "squint"));
    }
    if (o && C && !c("poke") && t >= s.pokeQuietUntil) {
      const k = s.pokeStep > 0 && t - s.pokeAt <= h.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1, N = c("seasons") ? null : n.season, T = N === null ? `grumble.poke.${k}` : `season.${N.id}.poke`;
      z(T, !1) && (s.pokeAt = t, s.pokeStep = k, k === 3 && (s.pokeStep = 0, s.pokeQuietUntil = t + h.pokeQuietMs), w(N === null ? "huff" : "nod"));
    }
    l && C && !c("grumble") && t >= s.quietLineNextAt && z("grumble.quiet", !1, !0) && (s.quietLineNextAt = t + h.quietEveryMs, w("nod"));
  }
}
function xt(i) {
  let e = null;
  for (const t of Object.values(i.requests))
    t.background || (e === null || t.at < e) && (e = t.at);
  return e;
}
function At(i, e, t, n) {
  const s = [];
  i.moment !== null && s.push(i.moment.until), n !== null && s.push(n + t.thinkingMs, n + t.longWaitMs), s.push(i.lastActivityAt + t.sleepMs), i.hintAt !== null && s.push(i.hintAt), t.profile !== "plain" && (i.yawned || s.push(i.lastActivityAt + t.sleepMs - t.character.yawnLeadMs), s.push(i.silentUntil)), t.profile === "lively" && n !== null && s.push(n + t.character.waitStepsMs[0], n + t.character.waitStepsMs[1]);
  const a = s.filter((r) => r > e);
  return a.length === 0 ? null : Math.min(...a);
}
const Et = {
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
  "season.new-year.greeting": ["Happy New Year.", "New year, same ball. Happy holidays."],
  "season.new-year.poke": ["Careful, the pompom.", "Happy holidays to you too."],
  "season.valentines-day.greeting": ["Happy Valentine’s Day.", "Be kind to someone today."],
  "season.valentines-day.poke": ["Aw, thank you.", "I am blushing. Honest."],
  "season.defenders-day.greeting": ["Happy Defender of the Fatherland Day.", "Congratulations on February 23."],
  "season.defenders-day.poke": ["Cap on. Reporting for duty.", "At ease. It is only a click."],
  "season.womens-day.greeting": ["Happy International Women’s Day.", "Congratulations on March 8."],
  "season.womens-day.poke": ["Mimosa for you.", "Spring is coming. Almost."],
  "season.programmers-day.greeting": ["Happy Programmer’s Day.", "It is day 256. Happy Programmer’s Day."],
  "season.programmers-day.poke": ["A click is not a commit.", "No bugs today. Probably."],
  "season.halloween.greeting": ["Happy Halloween.", "Boo. Just kidding, happy Halloween."],
  "season.halloween.poke": ["Boo. Did I scare you?", "The bat is shy. Do not poke it."],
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
  "menu.ask": "Ask a question",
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
  "help.subject": "Question about the admin panel",
  "ask.title": "Ask a question",
  "ask.label": "Your question",
  "ask.placeholder": "For example: how do I add a client?",
  "ask.send": "Send",
  "ask.sending": "Looking for an answer...",
  "ask.privacy": "Your question and excerpts of the documentation go to the language model of this panel. Do not type personal data.",
  "ask.note": "A model wrote this answer. Check it against the source.",
  "ask.sources": "Sources",
  "ask.none": "The documentation has no answer to this.",
  "ask.unavailable": "Cannot answer right now.",
  "ask.limit": "Too many questions, try again later.",
  "lens.line": "It took :total. The server answered in :server: :parts",
  "lens.short": "It took :total, the server answered in :server",
  "lens.db": "database :time",
  "lens.db-count": "database :time, queries: :count",
  "lens.http": "outgoing calls :time",
  "lens.seconds": ":n s",
  "lens.millis": ":n ms"
};
function _e(i) {
  const e = {};
  if (typeof i != "object" || i === null || Array.isArray(i)) return e;
  for (const [t, n] of Object.entries(i)) {
    const s = typeof n == "object" && n !== null && !Array.isArray(n) ? n : {}, a = Object.entries(s).flatMap(([r, o]) => {
      if (typeof o == "string") return o === "" ? [] : [[r, o]];
      if (!Array.isArray(o)) return [];
      const l = o.filter((d) => typeof d == "string" && d !== "");
      return l.length === 0 ? [] : [[r, l]];
    });
    e[t] = Object.fromEntries(a);
  }
  return e;
}
function Mt(i) {
  return typeof i == "string" ? [i] : i;
}
class St {
  constructor(e, t, n = Math.random) {
    this.books = e, this.locale = t, this.random = n;
  }
  books;
  locale;
  random;
  #s = /* @__PURE__ */ new Map();
  /** What the pack in use says in its own voice: in each language it has, it comes before the package's own (I18-04). */
  #r = {};
  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(e) {
    this.books = e;
  }
  /** The phrases of the pack now shown; an empty set when the pack has none. */
  setPack(e) {
    this.#r = e;
  }
  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(e) {
    const t = this.locale(), n = t.split(/[-_]/)[0] ?? t;
    return [t, n].some((s) => this.#r[s]?.[e] !== void 0 || this.books[s]?.[e] !== void 0);
  }
  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(e, t = {}, n = !0) {
    const s = Mt(this.#i(e)), a = n ? this.#e(e, s.length) : 0;
    return (s[a] ?? s[0] ?? "").replace(/:([a-z]+)/g, (o, l) => t[l] ?? o);
  }
  #i(e) {
    const t = this.locale(), n = t.split(/[-_]/)[0] ?? t, s = (a) => this.#r[a]?.[e] ?? this.books[a]?.[e];
    return s(t) ?? s(n) ?? s("en") ?? Et[e];
  }
  #e(e, t) {
    if (t <= 1) return 0;
    const n = this.#s.get(e), s = n !== void 0 && n < t, a = s ? t - 1 : t;
    let r = Math.min(a - 1, Math.max(0, Math.floor(this.random() * a)));
    return s && r >= n && (r += 1), this.#s.set(e, r), r;
  }
}
const Ct = [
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
  "lens",
  "life",
  "grumble",
  "poke",
  "seasons"
], Tt = ["search"];
function ge(i, e) {
  return Array.isArray(e) ? i.filter((t) => e.includes(t)) : [];
}
const se = "ball", Lt = ["bottom-right", "bottom-left", "top-right", "top-left"], qt = ["s", "m", "l"], Nt = /^[a-z0-9][a-z0-9_-]{0,63}$/, Ot = /^[a-z0-9][a-z0-9-]{1,31}$/, Pt = /^[a-z0-9][a-z0-9-]{0,31}$/;
function de(i) {
  return Lt.find((e) => e === i) ?? null;
}
function B(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function ne(i, e) {
  return typeof i == "number" && Number.isFinite(i) && i > 0 ? i : e;
}
function Ie(i, e = location.href) {
  const t = B(i), n = B(t.thresholds), s = B(t.pack), a = typeof s.id == "string" && Ot.test(s.id) ? s.id : se, r = a === se ? null : V(s.url, e), o = B(s.renderer), l = typeof o.id == "string" && Pt.test(o.id) && o.id !== "svg" ? o.id : null, d = r === null ? { id: se, url: null, renderer: null } : { id: a, url: r, renderer: l === null ? null : { id: l, module: V(o.module, e) } }, g = de(t.corner) ?? "bottom-right", u = qt.find((c) => c === t.size) ?? "m", f = bt.find((c) => c === t.personality) ?? "plain", y = typeof t.screen == "string" && Nt.test(t.screen) ? t.screen : null;
  return {
    corner: g,
    size: u,
    showOnLogin: t.show_on_login === !0,
    enabled: t.enabled === !0,
    quiet: t.quiet === !0,
    quietForced: t.quiet_forced === !0,
    personality: f,
    paused: t.paused === !0,
    locked: t.locked === !0,
    api: t.locked === !0 ? null : V(t.api, e),
    screen: y,
    seen: ge(Tt, t.seen),
    pack: d,
    phrases: _e(t.phrases),
    menu: Xe(t.menu, e),
    help: st(t.help, e),
    director: {
      ...W,
      thinkingMs: ne(n.thinking_ms, W.thinkingMs),
      longWaitMs: ne(n.long_wait_ms, W.longWaitMs),
      sleepMs: ne(n.sleep_ms, W.sleepMs),
      disabled: ge(Ct, t.disabled_reactions),
      signalPhrases: t.signal_phrases === !0,
      lens: t.lens === !0,
      profile: f
    }
  };
}
function K(i, e, t = "card-text") {
  const n = document.createElement("p");
  return n.className = t, n.setAttribute("data-testid", e), n.textContent = i, n;
}
function _t(i, e) {
  const t = document.createElement("label");
  t.className = "card-ask-label", t.htmlFor = "mascot-ask-input", t.textContent = i.label;
  const n = document.createElement("textarea");
  n.id = "mascot-ask-input", n.className = "card-ask-input", n.rows = 3, n.maxLength = ct, n.placeholder = i.placeholder, n.setAttribute("data-testid", "mascot-ask-input"), n.setAttribute("aria-describedby", "mascot-ask-privacy");
  const s = K(i.privacy, "mascot-ask-privacy", "card-text card-ask-privacy");
  s.id = "mascot-ask-privacy";
  const a = document.createElement("div");
  a.className = "card-ask-answer", a.setAttribute("data-testid", "mascot-ask-answer"), a.setAttribute("aria-live", "polite"), a.setAttribute("aria-busy", "false");
  const r = document.createElement("button");
  r.type = "button", r.className = "card-ask-send", r.setAttribute("data-testid", "mascot-ask-send"), r.textContent = i.send, r.disabled = !0;
  let o = !1;
  const l = () => {
    r.disabled = o || n.value.trim().length < fe;
  }, d = () => {
    const u = n.value.trim();
    o || u.length < fe || i.onSend(u);
  };
  return n.addEventListener("input", e.safe(l)), n.addEventListener(
    "keydown",
    e.safe((u) => {
      u.key !== "Enter" || u.shiftKey || u.isComposing || (u.preventDefault(), d());
    })
  ), r.addEventListener("click", e.safe(d)), { nodes: [t, n, s, a], send: r, focus: () => n.focus(), show: (u) => {
    if (o = u.kind === "busy", a.setAttribute("aria-busy", String(o)), a.replaceChildren(), l(), a.append(K(u.text, "mascot-ask-text", "card-text card-ask-text")), u.kind === "answer" && (a.append(K(u.note, "mascot-ask-note", "card-text card-ask-note")), u.sources.length > 0)) {
      a.append(K(u.sourcesLabel, "mascot-ask-sources-label", "card-text card-ask-sources-label"));
      const f = document.createElement("ul");
      f.className = "card-ask-sources";
      for (const y of u.sources) {
        const c = document.createElement("li");
        c.setAttribute("data-testid", "mascot-ask-source"), y.href === null ? c.textContent = y.title : c.append(e.link(y.href, y.title, "mascot-ask-source-link", y.external)), f.append(c);
      }
      a.append(f);
    }
    if (u.kind === "failure" && u.actions.length > 0) {
      const f = document.createElement("div");
      f.className = "card-actions";
      for (const y of u.actions) {
        const c = document.createElement("button");
        c.type = "button", c.className = "card-ask-action", c.setAttribute("data-testid", `mascot-ask-${y.id}`), c.textContent = y.label, c.addEventListener("click", e.safe(() => e.action(y.id))), f.append(c);
      }
      a.append(f);
    }
  } };
}
const It = `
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
.card-ask-send:focus-visible,
.card-ask-action:focus-visible,
.card-ask-input:focus-visible,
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
`, Rt = `/*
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
 *
 * Since 1.6 the runtime sets data-season="new-year|valentines-day|defenders-day|womens-day|programmers-day|halloween"
 * in the window of a season (see mascot.json, "seasons"). Every look is a group of its own that stays hidden otherwise.
 * Their motion runs a few times and stops, like the breathing: a movement that never stops costs a frame every time.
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

/* Seasonal looks (R-19): the colours are the holiday's own and the same in both themes. */
.season { opacity: 0; transition: opacity 0.2s; }
svg[data-season="new-year"] .s-new-year,
svg[data-season="valentines-day"] .s-valentines-day,
svg[data-season="defenders-day"] .s-defenders-day,
svg[data-season="womens-day"] .s-womens-day,
svg[data-season="programmers-day"] .s-programmers-day,
svg[data-season="halloween"] .s-halloween { opacity: 1; }

.hat { fill: #dc2626; }
.fur { fill: none; stroke: #fff; stroke-width: 6; stroke-linecap: round; }
.pom { fill: #fff; transform-box: fill-box; transform-origin: center; }
.blush { fill: #fb7185; opacity: 0.55; }
.heart { fill: #f43f5e; transform-box: fill-box; transform-origin: center; }
svg[data-season="valentines-day"] .heart { animation: ball-pulse 1.2s ease-in-out 3; }
.cap { fill: #4d7c0f; stroke: #365314; stroke-width: 1.2; stroke-linejoin: round; }
.star { fill: #ef4444; }
.stem { fill: none; stroke: #16a34a; stroke-width: 2.2; stroke-linecap: round; }
.leaf { fill: #16a34a; }
.puff { fill: #facc15; }
.code { fill: none; stroke: var(--mascot-accent); stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
.bat { fill: #7c3aed; }
.wing { fill: #8b5cf6; transform-box: fill-box; }
.wing-l { transform-origin: 100% 60%; }
.wing-r { transform-origin: 0 60%; }
svg[data-season="halloween"] .wing { animation: ball-flap 0.5s ease-in-out 4; }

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
svg[data-move="nod"] .pom { animation: ball-pom 0.9s ease-in-out 1; }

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
@keyframes ball-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.18); }
}
@keyframes ball-flap {
  0%, 100% { transform: scaleY(1); }
  50% { transform: scaleY(0.55); }
}
@keyframes ball-pom {
  0%, 100% { transform: translate(0, 0); }
  40% { transform: translate(-1.6px, 1.6px); }
  70% { transform: translate(1px, 0); }
}
@keyframes ball-nod {
  0%, 50%, 100% { transform: translateY(0); }
  25% { transform: translateY(4px); }
  75% { transform: translateY(3px); }
}
`, Dt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
            <g class="season s-new-year">
              <path class="hat" d="M29 24C30 10 44 4 58 9c6 3 9 9 10 15z"/>
              <path class="fur" d="M27 24h42"/>
              <circle class="pom" cx="27" cy="12" r="4.5"/>
            </g>
            <g class="season s-valentines-day">
              <ellipse class="blush" cx="28" cy="66" rx="5.5" ry="3"/>
              <ellipse class="blush" cx="68" cy="66" rx="5.5" ry="3"/>
              <path class="heart" d="M20 29c-8-6-11-11-8-15 2-3 6-2 8 1 2-3 6-4 8-1 3 4 0 9-8 15z"/>
            </g>
            <g class="season s-defenders-day">
              <path class="cap" d="M28 25l6-14q14 7 28 0l6 14z"/>
              <path class="star" d="M48 15l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"/>
            </g>
            <g class="season s-womens-day">
              <path class="stem" d="M30 33C26 26 22 22 16 18"/>
              <path class="leaf" d="M25 27c-5 0-8-3-9-6 4 0 8 2 9 6z"/>
              <circle class="puff" cx="14" cy="15" r="3.6"/>
              <circle class="puff" cx="20" cy="12" r="3.6"/>
              <circle class="puff" cx="11" cy="21" r="3.6"/>
              <circle class="puff" cx="19" cy="19" r="3.6"/>
            </g>
            <g class="season s-programmers-day">
              <path class="code" d="M16 12l-8 8 8 8M32 12l8 8-8 8M27 10l-4 20"/>
            </g>
            <g class="season s-halloween">
              <path class="wing wing-l" d="M22 22c-4-5-10-6-16-3 3 1 4 3 4 6 2-2 4-2 6 0 1-2 3-3 6-3z"/>
              <path class="wing wing-r" d="M22 22c4-5 10-6 16-3-3 1-4 3-4 6-2-2-4-2-6 0-1-2-3-3-6-3z"/>
              <ellipse class="bat" cx="22" cy="23" rx="3" ry="4.2"/>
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
`, zt = 1, $t = "ball", jt = { en: "Ball", ru: "Шарик" }, Ut = "0.2.0", Ft = "Denis Skripchenko", Wt = "MIT", Ht = "svg", Xt = { image: "ball.svg", styles: "ball.css" }, Yt = { width: 96, height: 96 }, Bt = { x: 0.5, y: 0.2 }, Kt = { group: "eyes", radius: 3 }, Qt = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, Vt = ["new-year", "valentines-day", "defenders-day", "womens-day", "programmers-day", "halloween"], Gt = { yawn: { duration: 1500 }, stretch: { duration: 1400 }, squint: { duration: 900 }, huff: { duration: 900 }, nod: { duration: 900 } }, Zt = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, Jt = {
  schema: zt,
  id: $t,
  name: jt,
  version: Ut,
  author: Ft,
  license: Wt,
  renderer: Ht,
  files: Xt,
  size: Yt,
  anchor: Bt,
  look: Kt,
  states: Qt,
  seasons: Vt,
  moves: Gt,
  variables: Zt
}, es = ["new-year", "valentines-day", "defenders-day", "womens-day", "programmers-day", "halloween"], ts = 3, ss = 864e5;
function U(i, e, t) {
  return Math.round(Date.UTC(i, e, t) / ss);
}
function ie(i) {
  const e = i.getFullYear(), t = i.getMonth(), n = i.getDate();
  if (t === 11 && n >= 20 || t === 0 && n <= 10)
    return { id: "new-year", today: t === 11 && n === 31 || t === 0 && n === 1 };
  if (t === 9 && n >= 24) return { id: "halloween", today: n === 31 };
  const s = U(e, t, n), a = [
    ["valentines-day", U(e, 1, 14)],
    ["defenders-day", U(e, 1, 23)],
    ["womens-day", U(e, 2, 8)],
    ["programmers-day", U(e, 0, 1) + 255]
  ];
  for (const [r, o] of a)
    if (Math.abs(s - o) <= ts) return { id: r, today: s === o };
  return null;
}
const be = "svg", ns = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  celebrate: ["success", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, ae = [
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
], is = ["yawn", "stretch", "squint", "huff", "nod"], as = /^[a-z0-9][a-z0-9-]{1,31}$/, rs = /^[a-z0-9][a-z0-9-]{0,31}$/, os = /^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/, ye = 15e4, ls = 1e6, cs = 100, ds = 5e3, F = {
  manifest: Jt,
  svg: Dt,
  css: Rt
};
function Re(i, e) {
  const t = (n) => e.states[n] !== void 0;
  if (t(i)) return i;
  for (const n of e.fallbacks?.[i] ?? ns[i] ?? ["idle"])
    if (t(n)) return n;
  return null;
}
function x(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function re(i) {
  return typeof i == "string" ? i : "";
}
function ke(i) {
  return typeof i == "number" && Number.isFinite(i) ? i : 0;
}
function ve(i) {
  const e = Object.entries(x(i)).filter(
    (t) => os.test(t[0]) && typeof t[1] == "string" && t[1].length <= cs && !/url\(/i.test(t[1])
  );
  return e.length === 0 ? void 0 : Object.fromEntries(e);
}
function us(i) {
  return Object.fromEntries(
    Object.entries(_e(i)).map(([e, t]) => [
      e,
      Object.fromEntries(Object.entries(t).filter(([n]) => !n.startsWith("menu.") && !n.startsWith("help.")))
    ])
  );
}
function hs(i) {
  const e = new DOMParser().parseFromString(i, "image/svg+xml");
  if (e.documentElement.localName !== "svg" || e.querySelector("parsererror") !== null)
    throw new Error("the drawing is not a readable SVG");
  for (const t of Array.from(e.querySelectorAll("*"))) {
    if (t.localName === "script" || t.localName === "foreignObject") throw new Error(`the drawing holds <${t.localName}>`);
    if (Array.from(t.attributes).some((n) => /^on/i.test(n.name))) throw new Error("the drawing holds an event handler");
  }
}
function fs(i) {
  const e = x(i), t = x(e.manifest);
  if (t.schema !== 1) throw new Error("the pack is of a schema this version does not read");
  const n = t.id;
  if (typeof n != "string" || !as.test(n)) throw new Error("the pack has no valid id");
  const s = t.renderer;
  if (typeof s != "string" || !rs.test(s)) throw new Error("the pack names no valid renderer");
  let a = "", r = "", o;
  if (s === be) {
    const m = e.svg, v = e.css;
    if (typeof m != "string" || typeof v != "string" || m === "" || m.length > ye || v.length > ye)
      throw new Error("the drawing or the stylesheet is missing or too big");
    a = m, r = v, hs(a);
  } else if (o = e.data, typeof o != "object" || o === null || JSON.stringify(o).length > ls)
    throw new Error(`the pack of the renderer ${s} has no data, or too much`);
  const l = {};
  for (const [m, v] of Object.entries(x(t.states))) {
    if (!ae.includes(m)) continue;
    const b = x(v).duration;
    l[m] = typeof b == "number" && b > 0 ? { duration: b } : {};
  }
  if (l.idle === void 0) throw new Error("the pack does not draw the idle state");
  const d = {};
  for (const [m, v] of Object.entries(x(t.moves))) {
    const b = x(v).duration;
    is.includes(m) && typeof b == "number" && b > 0 && (d[m] = { duration: b });
  }
  const g = {};
  for (const [m, v] of Object.entries(x(t.fallbacks)))
    !ae.includes(m) || !Array.isArray(v) || (g[m] = v.filter((b) => typeof b == "string" && ae.includes(b)));
  const u = x(t.look), f = x(t.files), y = x(t.size), c = x(t.variables), M = Object.entries(x(t.name)).filter((m) => typeof m[1] == "string"), S = Array.isArray(t.seasons) ? es.filter((m) => t.seasons.includes(m)) : [];
  return {
    manifest: {
      schema: 1,
      id: n,
      name: Object.fromEntries(M),
      version: re(t.version),
      author: re(t.author),
      license: re(t.license),
      renderer: s,
      files: Object.fromEntries(Object.entries(f).filter((m) => typeof m[1] == "string")),
      size: { width: ke(y.width), height: ke(y.height) },
      ...typeof u.group == "string" && typeof u.radius == "number" ? { look: { group: u.group, radius: u.radius } } : {},
      states: l,
      ...S.length > 0 ? { seasons: S } : {},
      moves: d,
      fallbacks: g,
      variables: { light: ve(c.light), dark: ve(c.dark) },
      phrases: us(t.phrases)
    },
    svg: a,
    css: r,
    ...s === be ? {} : { data: o }
  };
}
async function ms(i, e = fetch, t = ds) {
  const n = new AbortController(), s = setTimeout(() => n.abort(), t);
  try {
    const a = await e(i, { credentials: "omit", headers: { Accept: "application/json" }, signal: n.signal });
    if (!a.ok) throw new Error(`the server answered ${a.status}`);
    return fs(x(x(await a.json()).payload));
  } finally {
    clearTimeout(s);
  }
}
function ps(i, e) {
  return (e.dark ? i.variables?.dark : i.variables?.light) ?? {};
}
const gs = 2e3, bs = 150;
class $ {
  capabilities = { look: !0, moves: !0, seasons: !0, variables: !0 };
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
    const t = Re(e, this.pack.manifest);
    t === null || t === this.current || (this.current = t, this.endMove(), this.svg.setAttribute("data-state", t));
  }
  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(e) {
    const t = this.pack?.manifest.moves?.[e]?.duration;
    this.svg === null || typeof t != "number" || !(t > 0) || (this.endMove(), this.svg.setAttribute("data-move", e), this.moveTimer = setTimeout(() => this.endMove(), Math.min(t, gs) + bs));
  }
  endMove() {
    this.moveTimer !== null && clearTimeout(this.moveTimer), this.moveTimer = null, this.svg?.removeAttribute("data-move");
  }
  setModifiers(e) {
    if (this.svg === null || this.pack === null) return;
    const t = Object.keys(e).filter((n) => e[n]).sort();
    this.svg.setAttribute("data-modifiers", t.join(" ")), (e.paused || e.reduced) && this.endMove();
    for (const [n, s] of Object.entries(ps(this.pack.manifest, e)))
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
  /** The look of a season, as `data-season` on the root; the pack's CSS draws it. */
  setSeason(e) {
    this.svg !== null && (e === null ? this.svg.removeAttribute("data-season") : this.svg.setAttribute("data-season", e));
  }
  destroy() {
    this.endMove(), this.svg?.remove(), this.svg = null, this.pack = null, this.current = null;
  }
}
const we = "admin-mascot", ys = 1500, ks = 3, vs = 6, ws = 200, Q = 4, xs = 8, As = /* @__PURE__ */ new Set(["hide", "dnd-hour", "dnd-day", "hint", "ask", "search", "support"]);
function xe(i, e, t) {
  return Math.min(Math.max(i, e), Math.max(e, t));
}
function Es(i, e) {
  const t = document.documentElement, n = e >= t.clientHeight / 2, s = i >= t.clientWidth / 2;
  return n ? s ? "bottom-right" : "bottom-left" : s ? "top-right" : "top-left";
}
function Ms(i, e) {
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
class Ss extends HTMLElement {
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
  #s = new $();
  #r = null;
  #i = null;
  #e = null;
  #n = "bottom-right";
  #o = !1;
  #t = null;
  /** The click that ends a drag is not a press of the button, so the menu does not open on it. */
  #d = !1;
  #y = null;
  /**
   * The character often stands over a link or an image of the page, and the browser then starts its own drag of that
   * link on the first move and cancels the pointer. A press on the character must not hand the pointer over to it.
   */
  #h = (e) => e.preventDefault();
  #Y = null;
  #A = null;
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #C = null;
  #T = null;
  #p = [];
  #L = !1;
  #u = null;
  #k = null;
  #I = null;
  #f = null;
  #g = null;
  #m = null;
  #q = null;
  #v = null;
  #N = null;
  #U = null;
  #F = null;
  #O = null;
  #W = null;
  #P = null;
  #E = null;
  #M = "idle";
  #R = !1;
  #w = null;
  #S = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(e) {
    const t = this.shadowRoot;
    t.replaceChildren(), Ms(t, [It, e.pack.css]), e.renderer !== void 0 && (this.#s = e.renderer), this.#r = e.pack, this.setAttribute("data-testid", "mascot"), this.setCorner(e.corner), this.setAttribute("data-size", e.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("data-testid", "mascot-bubble");
    const a = document.createElement("span");
    a.setAttribute("role", "status"), a.setAttribute("aria-live", "polite"), a.setAttribute("data-testid", "mascot-bubble-notice");
    const r = document.createElement("span");
    r.setAttribute("aria-hidden", "true"), r.setAttribute("data-testid", "mascot-bubble-chatter"), s.append(a, r);
    const o = document.createElement("button");
    o.type = "button", o.className = "trigger", o.setAttribute("data-testid", "mascot-menu-button"), o.setAttribute("aria-haspopup", "menu"), o.setAttribute("aria-expanded", "false"), o.setAttribute("aria-label", e.labels.open), o.addEventListener("click", this.#c((p) => this.#te(p))), o.addEventListener("pointerdown", this.#c((p) => this.#se(p))), o.addEventListener("pointermove", this.#c((p) => this.#K(p))), o.addEventListener("pointerup", this.#c((p) => this.#Z(p, !0))), o.addEventListener("pointercancel", this.#c((p) => this.#Z(p, !1)));
    const l = document.createElement("div");
    l.className = "character", l.setAttribute("data-testid", "mascot-character"), o.append(l);
    const d = document.createElement("div");
    d.className = "menu", d.setAttribute("role", "menu"), d.setAttribute("data-testid", "mascot-menu"), d.hidden = !0, d.addEventListener("keydown", this.#c((p) => this.#G(p)));
    const g = this.#a(e.labels.hint, "mascot-menu-hint", "menuitem", "hint"), u = this.#a(e.labels.ask, "mascot-menu-ask", "menuitem", "ask"), f = this.#a(e.labels.search, "mascot-menu-search", "menuitem", "search"), y = this.#a(e.labels.support, "mascot-menu-support", "menuitem", "support"), c = document.createElement("div");
    c.className = "separator", c.setAttribute("role", "separator"), c.setAttribute("data-testid", "mascot-menu-separator-help");
    const M = this.#a(e.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), S = this.#a(e.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), m = this.#a(e.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), v = this.#a(e.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), b = document.createElement("a");
    b.className = "item", b.setAttribute("role", "menuitem"), b.setAttribute("data-testid", "mascot-menu-settings"), b.textContent = e.labels.settings, b.addEventListener("click", this.#c(() => this.closeMenu()));
    const J = this.#a(e.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    d.append(g, u, f, y, c, M, S, m, v, b, J);
    const A = document.createElement("button");
    A.type = "button", A.className = "restore", A.hidden = !0, A.setAttribute("data-testid", "mascot-restore"), A.setAttribute("aria-label", e.labels.show), A.addEventListener("click", this.#c(() => this.onAction?.("show")));
    const q = document.createElement("span");
    q.className = "badge", q.setAttribute("aria-hidden", "true"), q.setAttribute("data-testid", "mascot-concern"), n.append(s, o, q, d, A), t.append(n), this.#i = n, this.#e = o, this.#Y = l, this.#A = s, this.#C = a, this.#T = r, this.#u = d, this.#k = A, this.#I = M, this.#f = S, this.#g = m, this.#m = v, this.#q = b, this.#v = g, this.#N = u, this.#F = f, this.#O = y, this.#W = c, this.#s.mount(l, e.pack), this.setPrefs(e.prefs), this.setCapabilities(e.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(e.items ?? []), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
  }
  render(e, t) {
    this.#M = e;
    const n = Object.keys(t).filter((s) => t[s]).sort();
    this.setAttribute("data-modifiers", n.join(" ")), this.#D(), this.#s.setModifiers(t);
  }
  /** What is drawn: the Director's state, or the pointing while a ring stands and nothing more urgent is going on. */
  #D() {
    const e = this.#R && I[this.#M] >= xs ? "point-at" : this.#M;
    this.setAttribute("data-state", e);
    const t = this.#r === null ? e : Re(e, this.#r.manifest);
    t !== null && this.#s.play(t);
  }
  /** The worst status behind the `concern` modifier, for the colour of the badge; null takes it away. */
  setConcern(e) {
    e === null ? this.removeAttribute("data-concern") : this.setAttribute("data-concern", e);
  }
  setCorner(e) {
    this.#n = e, this.setAttribute("data-corner", e);
  }
  setSize(e) {
    this.setAttribute("data-size", e);
  }
  /** Whether the person may take the character by the pointer and drop it in another corner. */
  setDraggable(e) {
    this.#o = e, this.toggleAttribute("data-draggable", e), e || this.#z(!1);
  }
  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(e) {
    if (this.#f !== null && (this.#f.hidden = !e.quiet), this.#g !== null && (this.#g.hidden = !e.dnd), this.#m !== null && (this.#m.hidden = !e.dnd), this.#q !== null) {
      const n = e.settingsHref;
      this.#q.hidden = n === null, n === null ? this.#q.removeAttribute("href") : this.#q.href = n;
    }
    this.#v !== null && (this.#v.hidden = e.hint !== !0), this.#N !== null && (this.#N.hidden = e.ask !== !0), this.#F !== null && (this.#F.hidden = e.search !== !0);
    const t = e.support ?? null;
    this.#O !== null && (this.#O.hidden = t === null, t !== null && (this.#O.textContent = t)), this.#W !== null && (this.#W.hidden = e.hint !== !0 && e.ask !== !0 && e.search !== !0 && t === null);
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
  /** The renderer is asked only for what it claimed (PCK-13): the three methods below and `setSeason` do nothing otherwise. */
  look(e, t) {
    this.#s.capabilities.look === !0 && this.#s.look?.(e, t);
  }
  /** A short pose of the character; the pack skips one it does not draw. */
  move(e) {
    this.#s.capabilities.moves === !0 && this.#s.move?.(e);
  }
  /** Puts this person's idle life out of step with everybody else's. */
  setLifeOffsets(e, t) {
    this.#s.capabilities.moves === !0 && this.#s.setLifeOffsets?.(e, t);
  }
  /** The look of a season; null takes it away. Mirrored on the host as `data-season`, for the tests and the page's own CSS. */
  setSeason(e) {
    this.#s.capabilities.seasons === !0 && (e === null ? this.removeAttribute("data-season") : this.setAttribute("data-season", e), this.#s.setSeason?.(e));
  }
  /**
   * Whether a series of three clicks is counted and told to `onPoke`. With it
   * off a click only opens and closes the menu, as in the first release.
   */
  setPoke(e) {
    this.#L = e, e || (this.#p = []);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const e = this.#Y?.getBoundingClientRect();
    return e === void 0 || e.width === 0 && e.height === 0 ? null : { x: e.left + e.width / 2, y: e.top + e.height / 2 };
  }
  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(e) {
    const t = this.#u;
    if (t === null) return;
    for (const s of Array.from(t.querySelectorAll("[data-custom]"))) s.remove();
    if (e.length === 0) return;
    const n = document.createElement("div");
    n.className = "separator", n.setAttribute("role", "separator"), n.setAttribute("data-custom", ""), n.setAttribute("data-testid", "mascot-menu-separator"), t.prepend(...e.map((s) => this.#x(s)), n);
  }
  setPrefs(e) {
    this.#I?.setAttribute("aria-checked", String(e.paused)), this.#f?.setAttribute("aria-checked", String(e.quiet)), this.toggleAttribute("data-hidden", e.hidden), this.#e !== null && (this.#e.hidden = e.hidden), this.#k !== null && (this.#k.hidden = !e.hidden), e.hidden && (this.closeMenu(), this.closeCard(), this.#l());
  }
  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(e, t = 4500, n = !1) {
    this.#A === null || this.#C === null || this.#T === null || this.hasAttribute("data-hidden") || this.#P === null && (this.#w !== null && clearTimeout(this.#w), this.#C.textContent = n ? "" : e, this.#T.textContent = n ? e : "", this.#A.toggleAttribute("data-decorative", n), this.#A.setAttribute("data-visible", ""), this.#w = setTimeout(() => this.#l(), t));
  }
  closeMenu(e = !1) {
    this.#u === null || this.#u.hidden || (this.#u.hidden = !0, this.#e?.setAttribute("aria-expanded", "false"), this.#S !== null && document.removeEventListener("pointerdown", this.#S, !0), this.#S = null, e && this.#e?.focus());
  }
  /**
   * Shows a card over the character's corner and takes the focus into it. Not a modal window: the page behind keeps
   * working, Esc closes the card and gives the focus back to the character's button.
   */
  showCard(e) {
    const t = this.#i;
    if (t === null || this.hasAttribute("data-hidden")) return;
    this.closeCard(), this.closeMenu(), this.#l();
    const n = document.createElement("div");
    n.className = "card", n.tabIndex = -1, n.setAttribute("role", "dialog"), n.setAttribute("aria-modal", "false"), n.setAttribute("aria-labelledby", "mascot-card-title"), n.setAttribute("data-testid", "mascot-card"), n.addEventListener(
      "keydown",
      this.#c((l) => {
        l.key === "Escape" && (l.preventDefault(), this.closeCard(!0));
      })
    );
    const s = document.createElement("div");
    s.id = "mascot-card-title", s.className = "card-title", s.setAttribute("data-testid", "mascot-card-title"), s.textContent = e.title, n.append(s), e.text !== void 0 && e.text !== "" && n.append(this.#_(e.text, "mascot-card-text"));
    const a = document.createElement("div");
    a.className = "card-actions";
    let r = null;
    if (e.ask !== void 0 && (n.setAttribute("data-ask", ""), r = _t(e.ask, {
      link: (l, d, g, u) => this.#b(l, d, g, u, !1),
      safe: (l) => this.#c(l),
      // The card goes first: an action may open a card of its own, which this one must not take away.
      action: (l) => {
        this.closeCard(), this.onAction?.(l);
      }
    }), n.append(...r.nodes), a.append(r.send)), e.link !== void 0 && a.append(this.#b(e.link.href, e.link.label, "mascot-card-link", e.link.external, !1)), e.consent !== void 0) {
      const l = e.consent;
      n.append(this.#_(l.text, "mascot-support-text"));
      const d = document.createElement("ul");
      d.className = "card-details", d.setAttribute("data-testid", "mascot-support-details");
      for (const g of l.details) {
        const u = document.createElement("li");
        u.textContent = `${g.label}: ${g.value}`, d.append(u);
      }
      n.append(d), a.append(
        this.#b(l.attach.href, l.attach.label, "mascot-support-attach", l.external, !0),
        this.#b(l.plain.href, l.plain.label, "mascot-support-plain", l.external, !1)
      );
    }
    const o = document.createElement("button");
    o.type = "button", o.className = "card-close", o.setAttribute("data-testid", "mascot-card-close"), o.textContent = e.closeLabel, o.addEventListener("click", this.#c(() => this.closeCard(!0))), a.append(o), n.append(a), t.append(n), this.#P = n, this.#U = r, r === null ? n.focus() : r.focus();
  }
  /** What the card of a question shows: the wait, the answer or the failure. Nothing when no such card is open. */
  showAsk(e) {
    this.#U?.show(e);
  }
  /** Takes the card and its ring away; `restoreFocus` gives the focus back to the character's button. */
  closeCard(e = !1) {
    const t = this.#P;
    t !== null && (this.#P = null, this.#U = null, t.remove(), this.setRing(null), e && this.#e?.focus(), this.onCardClose?.());
  }
  /**
   * A ring around a place of the page, drawn in a layer of its own that takes no clicks, and the character points
   * while it stands. It belongs to the card: with no card there is no ring. The box is the element's, in the window's
   * coordinates; null takes the ring away.
   */
  setRing(e) {
    if (e === null || this.#P === null) {
      this.#E?.remove(), this.#E = null, this.#H(!1);
      return;
    }
    let t = this.#E;
    t === null && (t = document.createElement("div"), t.className = "point-ring", t.setAttribute("aria-hidden", "true"), t.setAttribute("data-testid", "mascot-point-ring"), this.shadowRoot?.append(t), this.#E = t), t.style.setProperty("left", `${e.left - Q}px`), t.style.setProperty("top", `${e.top - Q}px`), t.style.setProperty("width", `${e.width + Q * 2}px`), t.style.setProperty("height", `${e.height + Q * 2}px`), this.#H(!0);
  }
  #H(e) {
    this.#R !== e && (this.#R = e, this.#D());
  }
  #_(e, t) {
    const n = document.createElement("p");
    return n.className = "card-text", n.setAttribute("data-testid", t), n.textContent = e, n;
  }
  /** A link that looks like a button; the address was checked by whoever built the card. */
  #b(e, t, n, s, a) {
    const r = document.createElement("a");
    r.className = "card-link", r.href = e, r.textContent = t, r.setAttribute("data-testid", n), a && r.setAttribute("data-primary", ""), s && (r.target = "_blank", r.rel = "noopener noreferrer");
    const o = s || e.startsWith("mailto:");
    return r.addEventListener("click", this.#c(() => setTimeout(() => this.closeCard(o), 0))), r;
  }
  /** Whoever takes the element out of the page, the press and the glide end with it. */
  disconnectedCallback() {
    this.#V();
  }
  destroy() {
    this.#V(), this.closeMenu(), this.closeCard(), this.#l(), this.#s.destroy(), this.remove();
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
  #a(e, t, n, s) {
    const a = document.createElement("button");
    return a.type = "button", a.className = "item", a.setAttribute("role", n), a.setAttribute("data-testid", t), a.textContent = e, a.addEventListener(
      "click",
      this.#c(() => {
        this.onAction?.(s), As.has(s) && this.closeMenu();
      })
    ), a;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #x(e) {
    const t = document.createElement(e.href !== null ? "a" : "button");
    return t.className = "item", t.setAttribute("role", "menuitem"), t.setAttribute("data-custom", ""), t.setAttribute("data-testid", `mascot-menu-item-${e.id}`), t.textContent = e.label, t instanceof HTMLAnchorElement && e.href !== null ? (t.href = e.href, e.newTab && (t.target = "_blank", t.rel = "noopener noreferrer"), t.addEventListener("click", this.#c(() => this.closeMenu(e.newTab)))) : t instanceof HTMLButtonElement && (t.type = "button", t.addEventListener(
      "click",
      this.#c(() => {
        this.closeMenu(!0), this.onSelect?.(e.id);
      })
    )), t;
  }
  #B() {
    return Array.from(this.#u?.querySelectorAll(".item") ?? []).filter((e) => !e.hidden);
  }
  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #te(e) {
    if (this.#d) {
      this.#d = !1, e.preventDefault();
      return;
    }
    if (this.#L && e.detail > 0) {
      const t = Date.now();
      if (this.#p = [...this.#p.filter((n) => t - n <= ys), t], this.#p.length >= ks) {
        this.#p = [], this.closeMenu(), this.onPoke?.();
        return;
      }
    }
    this.#J();
  }
  #se(e) {
    if (!(!this.#o || !e.isPrimary || e.button !== 0 || this.#t !== null)) {
      this.#t = { pointer: e.pointerId, x: e.clientX, y: e.clientY, dragging: !1, box: null, dx: 0, dy: 0 }, document.addEventListener("dragstart", this.#h, !0);
      try {
        this.#e?.setPointerCapture(e.pointerId);
      } catch {
      }
    }
  }
  #K(e) {
    const t = this.#t;
    if (t === null || e.pointerId !== t.pointer) return;
    const n = e.clientX - t.x, s = e.clientY - t.y;
    if (!t.dragging) {
      if (Math.hypot(n, s) < vs) return;
      this.#Q(t);
    }
    const a = t.box, r = this.#i;
    if (a === null || r === null) return;
    const o = document.documentElement;
    t.dx = xe(n, -a.left, o.clientWidth - a.right), t.dy = xe(s, -a.top, o.clientHeight - a.bottom), r.style.transform = `translate(${t.dx}px, ${t.dy}px)`;
  }
  #Q(e) {
    e.dragging = !0, e.box = this.getBoundingClientRect(), this.#$(), this.closeMenu(), this.#l(), this.setAttribute("data-dragging", "");
  }
  #Z(e, t) {
    this.#t === null || e.pointerId !== this.#t.pointer || this.#z(t);
  }
  /** Ends a press. A drag that was dropped goes to the nearest corner, one that was cancelled goes back to where it stood. */
  #z(e) {
    const t = this.#t;
    if (t === null) return;
    this.#t = null, document.removeEventListener("dragstart", this.#h, !0);
    try {
      this.#e?.releasePointerCapture(t.pointer);
    } catch {
    }
    const n = t.box;
    if (!t.dragging || n === null) return;
    this.removeAttribute("data-dragging"), this.#d = !0, setTimeout(() => {
      this.#d = !1;
    }, 0);
    const s = n.left + t.dx, a = n.top + t.dy, r = e ? Es(s + n.width / 2, a + n.height / 2) : this.#n;
    r !== this.#n && (this.setCorner(r), this.onMove?.(r));
    const o = this.getBoundingClientRect();
    this.#ne(s - o.left, a - o.top);
  }
  #V() {
    this.#t = null, document.removeEventListener("dragstart", this.#h, !0), this.#$();
  }
  /** The character glides from where it was dropped to where its corner is. */
  #ne(e, t) {
    const n = this.#i;
    if (n === null) return;
    this.#$();
    const s = (this.getAttribute("data-modifiers") ?? "").split(" ").includes("reduced");
    if (e === 0 && t === 0 || s) {
      n.style.transform = "";
      return;
    }
    n.style.transform = `translate(${e}px, ${t}px)`, n.getBoundingClientRect(), n.setAttribute("data-settling", ""), n.style.transform = "", this.#y = setTimeout(() => this.#$(), ws + 50);
  }
  #$() {
    this.#y !== null && clearTimeout(this.#y), this.#y = null, this.#i?.removeAttribute("data-settling");
  }
  #J() {
    if (this.#u !== null) {
      if (!this.#u.hidden) {
        this.closeMenu();
        return;
      }
      this.#l(), this.#u.hidden = !1, this.#e?.setAttribute("aria-expanded", "true"), this.#B()[0]?.focus(), this.#S = this.#c((e) => {
        e.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#S, !0);
    }
  }
  #G(e) {
    const t = this.#B(), n = this.shadowRoot?.activeElement, s = t.indexOf(n);
    e.key === "Escape" ? (e.preventDefault(), this.closeMenu(!0)) : e.key === "ArrowDown" ? (e.preventDefault(), t[(s + 1) % t.length]?.focus()) : e.key === "ArrowUp" ? (e.preventDefault(), t[(s - 1 + t.length) % t.length]?.focus()) : e.key === "Home" ? (e.preventDefault(), t[0]?.focus()) : e.key === "End" ? (e.preventDefault(), t[t.length - 1]?.focus()) : e.key === " " && n instanceof HTMLAnchorElement ? (e.preventDefault(), n.click()) : e.key === "Tab" && this.closeMenu();
  }
  #l() {
    this.#w !== null && clearTimeout(this.#w), this.#w = null, this.#A?.removeAttribute("data-visible");
  }
}
function Cs() {
  customElements.get(we) === void 0 && customElements.define(we, Ss);
}
const De = "admin-mascot:prefs:v1", ze = "admin-mascot:welcome-at:v1", Ae = { quiet: null, paused: null, hidden: null, corner: null, seen: [] };
function Z() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function oe(i) {
  return typeof i == "boolean" ? i : null;
}
function Ts() {
  try {
    const i = JSON.parse(Z()?.getItem(De) ?? "null");
    if (typeof i != "object" || i === null) return { ...Ae };
    const e = i;
    return {
      quiet: oe(e.quiet),
      paused: oe(e.paused),
      hidden: oe(e.hidden),
      corner: de(e.corner),
      seen: Array.isArray(e.seen) ? e.seen.filter((t) => typeof t == "string") : []
    };
  } catch {
    return { ...Ae };
  }
}
function Ls(i) {
  try {
    Z()?.setItem(De, JSON.stringify(i));
  } catch {
  }
}
function qs() {
  try {
    const i = Number(Z()?.getItem(ze));
    return Number.isFinite(i) && i > 0 ? i : null;
  } catch {
    return null;
  }
}
function Ns(i) {
  try {
    Z()?.setItem(ze, String(i));
  } catch {
  }
}
function Os(i, e = !1, t = "bottom-right") {
  return {
    enabled: i.enabled !== !1,
    quiet: typeof i.quiet == "boolean" ? i.quiet : e,
    paused: i.paused === !0,
    corner: de(i.corner) ?? t,
    seen: Array.isArray(i.seen) ? i.seen.filter((n) => typeof n == "string") : []
  };
}
class Ps {
  #s;
  #r;
  #i;
  #e;
  #n;
  #o;
  #t;
  #d = Promise.resolve();
  constructor(e) {
    this.#s = e.api, this.#r = e.server, this.#i = e.quietForced, this.#e = e.locked, this.#n = { ...e.local, seen: [...e.local.seen] }, this.#o = e.onChange, this.#t = e.save ?? Ls;
  }
  view() {
    return {
      quiet: this.#i || (this.canQuiet ? this.#n.quiet ?? this.#r.quiet : this.#r.quiet),
      paused: this.#n.paused ?? this.#r.paused,
      hidden: this.#n.hidden ?? !this.#r.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#i && !this.#e;
  }
  /** The corner in force: the person's own drag while it stands, the server's value otherwise. A locked panel has only the administrator's. */
  get corner() {
    return this.#e ? this.#r.corner : this.#n.corner ?? this.#r.corner;
  }
  /** Whether the person may move the mascot: not when the administrator has locked the personal settings. */
  get canMove() {
    return !this.#e;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#s !== null;
  }
  isSeen(e) {
    return this.#r.seen.includes(e) || this.#n.seen.includes(e);
  }
  /**
   * The settings as the server holds them now. `saved` is true right after the person saved them on the screen: a corner
   * chosen there is newer than a drop the server once refused, so the browser lets that one go.
   */
  reload(e, t = !1) {
    t && this.#n.corner !== null && e.server.corner !== this.#r.corner && (this.#n.corner = null, this.#t(this.#n)), this.#s = e.api, this.#r = e.server, this.#i = e.quietForced, this.#e = e.locked, this.#o(this.view());
  }
  toggle(e) {
    e === "quiet" && !this.canQuiet || this.#y(e, !this.view()[e]);
  }
  setHidden(e) {
    this.#y("hidden", e);
  }
  /** Where the person dropped the mascot. Like the other choices: shown at once, kept in the browser until the server has it. */
  setCorner(e) {
    if (!(!this.canMove || e === this.corner)) {
      if (this.#n.corner = e, this.#o(this.view()), this.#s === null) {
        this.#t(this.#n);
        return;
      }
      this.#h({ corner: e }, { key: "corner", value: e });
    }
  }
  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(e) {
    this.isSeen(e) || (this.#n.seen = [...this.#n.seen, e], this.#t(this.#n), this.#s !== null && this.#h({ seen: [e] }, null));
  }
  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(e) {
    return this.#s === null ? Promise.resolve() : this.#h({ dnd_until: e }, null);
  }
  /** Resolves when every write sent so far has been answered. */
  settled() {
    return this.#d;
  }
  #y(e, t) {
    if (this.#n[e] = t, this.#o(this.view()), this.#s === null) {
      this.#t(this.#n);
      return;
    }
    const n = e === "hidden" ? { enabled: !t } : { [e]: t };
    this.#h(n, { key: e, value: t });
  }
  #h(e, t) {
    const n = this.#s;
    return this.#d = this.#d.then(async () => {
      const s = n === null ? null : await n.put(e);
      if (s === null) {
        this.#t(this.#n);
        return;
      }
      this.#r = Os(s, this.#r.quiet, this.#r.corner), t !== null && this.#n[t.key] === t.value && (this.#n[t.key] = null, this.#t(this.#n));
      const a = this.#n.seen.filter((r) => !this.#r.seen.includes(r));
      a.length !== this.#n.seen.length && (this.#n.seen = a, this.#t(this.#n)), this.#o(this.view());
    }), this.#d;
  }
}
const _s = 5e3, Is = (i) => import(
  /* @vite-ignore */
  i
), Rs = [
  ["look", (i) => i.manifest.look !== void 0],
  ["moves", (i) => Object.keys(i.manifest.moves ?? {}).length > 0],
  ["seasons", (i) => (i.manifest.seasons ?? []).length > 0],
  ["variables", (i) => Object.keys(i.manifest.variables?.light ?? {}).length + Object.keys(i.manifest.variables?.dark ?? {}).length > 0]
];
function Ds(i) {
  if (typeof i != "object" || i === null) return !1;
  const e = i;
  return typeof e.mount == "function" && typeof e.play == "function" && typeof e.setModifiers == "function" && typeof e.destroy == "function" && typeof e.capabilities == "object" && e.capabilities !== null;
}
async function zs(i, e = _s, t = Is) {
  let n;
  const s = new Promise((a, r) => {
    n = setTimeout(() => r(new Error("the module of the renderer did not arrive in time")), e);
  });
  try {
    const r = (await Promise.race([t(i), s]))?.default;
    if (typeof r != "function") throw new Error("the module of the renderer has no default function");
    const o = r();
    if (!Ds(o)) throw new Error("the module of the renderer did not give a renderer");
    return o;
  } finally {
    clearTimeout(n);
  }
}
function $s(i, e) {
  for (const [t, n] of Rs)
    if (n(i) && e.capabilities[t] !== !0) return t;
  return null;
}
function js(i, e, t) {
  return i.height <= 0 || i.right <= e.left || i.left >= e.right || i.top + i.height <= e.top ? 0 : Math.max(0, Math.ceil(e.bottom - (i.top - t)));
}
function Us(i, e, t) {
  return i.reduce((n, s) => Math.max(n, js(s, e, t)), 0);
}
const Ee = "(prefers-reduced-motion: reduce)", Fs = 1e3, Ws = ".uid-toast-list", Hs = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', Xs = 8, Ys = 120, Bs = 3600 * 1e3, Me = 60, Ks = 7e3, Qs = /* @__PURE__ */ new Set([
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
function Se(i) {
  return { enabled: i.enabled, quiet: i.quiet, paused: i.paused, corner: i.corner, seen: i.seen };
}
function Ce(i, e) {
  return i.api === null ? null : new lt(i.api, () => e.locale);
}
function Vs() {
  const i = navigator, e = i.userAgentData?.platform ?? i.platform ?? "";
  return /mac|iphone|ipad/i.test(e) ? "⌘K" : "Ctrl+K";
}
class Gs {
  #s;
  #r;
  #i;
  #e;
  #n;
  #o;
  #t = null;
  #d = null;
  #y = 0;
  #h = 0;
  #Y = null;
  #A = null;
  #C = [];
  #T = null;
  #p = null;
  #L = null;
  #u = null;
  #k = null;
  #I = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #f = 0;
  #g = null;
  #m = !1;
  #q = !1;
  /** The pack in the element, or the one about to be: the built-in one until another has come. */
  #v = F;
  /** What draws it: the built-in SVG renderer, or the one an adapter package gave (PCK-13). Never reused after the element is gone. */
  #N = new $();
  /** Whether the first pack has come and the mascot has started. */
  #U = !1;
  /** The pack and the module asked for, as one key; `undefined` before the first look at the config. A failed one is not asked again. */
  #F = void 0;
  /** Counts the choices of a pack, so that an answer that comes late for an earlier choice is dropped. */
  #O = 0;
  #W;
  #P;
  #E;
  /** The season of the person's own calendar day, or null. Read at the start, on a new page and when the tab comes back, never by a timer (PRF-04). */
  #M = null;
  /** The look the element was last told about, so that a renderer is spoken to when it changes and not on every page. */
  #R = null;
  #w;
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #S = !0;
  /** Counts the asks for a hint, so that an answer that comes after the person went elsewhere is dropped. */
  #D = 0;
  /** Takes the listeners of the ring off; null while no ring stands. */
  #H = null;
  #_ = 0;
  /** The question to the model that is in flight; null when none is. The person's text is never kept here, only passed on. */
  #b = null;
  constructor(e, t, n, s = {}) {
    const a = s.random ?? Math.random;
    this.#s = e, this.#r = n, this.#i = t, this.#w = a, this.#W = s.loadPack ?? ((o) => ms(o)), this.#P = s.loadRenderer ?? ((o) => zs(o)), this.#E = s.today ?? (() => /* @__PURE__ */ new Date()), this.#M = ie(this.#E()), this.#e = new St(t.phrases, () => e.locale, a), this.#n = new Ps({
      api: Ce(t, e),
      server: Se(t),
      quietForced: t.quietForced,
      locked: t.locked,
      local: Ts(),
      onChange: (o) => this.#a(() => this.#Pe(o))()
    });
    const r = this.#n.view();
    this.#o = kt({
      now: Date.now(),
      authenticated: e.session.authenticated,
      lastWelcomeAt: qs(),
      quiet: r.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#n.isSeen("search"),
      hidden: document.hidden,
      modifiers: {
        dark: e.theme === "dark",
        disguise: e.session.impersonating || e.session.rolePreview,
        reduced: window.matchMedia(Ee).matches,
        paused: r.paused || document.hidden
      }
    });
  }
  start() {
    this.#me(), this.#B();
  }
  /**
   * Everything after the first pack is in hand: the character is drawn, the Director is fed and the listeners are
   * on. A pack from the server makes this wait for it, so that the greeting does not go to a character that is not
   * there yet.
   */
  #c() {
    this.#Q(), this.#l({ type: "tick" }), this.#A = this.#s.events.onAny(
      this.#a((s, a) => {
        Qs.has(s) && this.#l({ type: "event", name: s, payload: a });
      })
    ), this.#s.page !== null && this.#l({ type: "event", name: "page:enter", payload: { kind: this.#s.page } }), this.#x(window, "online", () => this.#l({ type: "online", online: !0 })), this.#x(window, "offline", () => this.#l({ type: "online", online: !1 })), this.#x(document, "visibilitychange", () => {
      this.#pe(), document.hidden || this.#Z();
    });
    const e = window.matchMedia(Ee), t = this.#a(() => this.#l({ type: "modifier", name: "reduced", on: e.matches }));
    e.addEventListener("change", t), this.#C.push(() => e.removeEventListener("change", t));
    const n = { passive: !0, capture: !0 };
    this.#x(window, "pointermove", (s) => {
      this.#ce(), this.#_e(s);
    }, n), this.#x(window, "pointerdown", () => this.#ce(), n), this.#x(window, "keydown", () => this.#ce(), n), this.#be();
  }
  stop() {
    if (!this.#m) {
      this.#m = !0, this.#A?.(), this.#A = null, this.#D++, this.#re(), this.#fe(), this.#p?.disconnect(), this.#p = null, this.#T = null, this.#u?.disconnect(), this.#u = null, this.#L = null, this.#k !== null && clearTimeout(this.#k), this.#k = null, cancelAnimationFrame(this.#I), this.#g !== null && clearTimeout(this.#g), this.#g = null, this.#d !== null && clearTimeout(this.#d), this.#d = null, cancelAnimationFrame(this.#h);
      for (const e of this.#C.splice(0)) e();
      this.#J();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(e, t = !1) {
    if (this.#m) return;
    t && (this.#f = 0);
    const n = Ie(e);
    this.#i = n, this.#e.setBooks(n.phrases), this.#B(), this.#me(), this.#S = t;
    try {
      this.#n.reload({ api: Ce(n, this.#s), server: Se(n), quietForced: n.quietForced, locked: n.locked }, t);
    } finally {
      this.#S = !0;
    }
    const s = this.#t;
    s !== null && (this.#$(s), s.setSize(n.size), s.setCapabilities(this.#X()), s.setItems(this.#ae()), s.setPoke(this.#de()), s.hidden = !this.#G(), this.#z()), this.#l({ type: "tick" });
  }
  crash(e) {
    if (this.#q) return;
    this.#q = !0;
    try {
      this.stop();
    } catch {
    }
    const t = e instanceof Error ? e.message : String(e);
    this.#s.warn(`The mascot stopped after an error: ${t}`), this.#r.crashed();
  }
  /** Every callback the runtime hands out goes through here, so that one failure ends the mascot and not the page. */
  #a(e) {
    return (...t) => {
      try {
        e(...t);
      } catch (n) {
        this.crash(n);
      }
    };
  }
  #x(e, t, n, s) {
    const a = this.#a(n);
    e.addEventListener(t, a, s), this.#C.push(() => e.removeEventListener(t, a, s));
  }
  /**
   * Puts the pack the config names in place. The built-in character is there at once, as it always was. Any other
   * comes from the server: until it has, the character is not drawn, and when it cannot be had (the server says
   * no, the answer is not a pack) the built-in one is drawn instead and the console says why.
   */
  #B() {
    const e = this.#i.pack, t = e.url === null ? "" : `${e.url}|${e.renderer?.id ?? ""}|${e.renderer?.module ?? ""}`;
    if (t === this.#F) return;
    this.#F = t;
    const n = ++this.#O;
    if (e.url === null) {
      this.#K(F, new $());
      return;
    }
    this.#te(e.url, e.renderer).then(
      this.#a(({ pack: s, renderer: a }) => {
        n === this.#O && this.#K(s, a);
      }),
      this.#a((s) => {
        n === this.#O && this.#se(`The pack ${e.id} was not loaded, the built-in one is shown: ${s instanceof Error ? s.message : String(s)}`);
      })
    );
  }
  /**
   * The pack and what draws it. The module of an adapter's renderer comes from the page's config and is fetched with
   * the pack, not after it; it is fetched only for a pack that needs it, and only from a path of this site (SAF-03).
   */
  async #te(e, t) {
    const n = t?.module ?? null, [s, a] = await Promise.all([
      this.#W(e),
      n === null ? Promise.resolve(null) : this.#P(n)
    ]);
    if (s.manifest.renderer === "svg") return { pack: s, renderer: new $() };
    if (t === null || t.id !== s.manifest.renderer)
      throw new Error(`the pack needs the renderer ${s.manifest.renderer}, which the page did not name`);
    if (a === null) throw new Error(`the module of the renderer ${t.id} is not a path of this site`);
    const r = $s(s, a);
    if (r !== null) throw new Error(`the renderer ${t.id} does not support ${r}`);
    return { pack: s, renderer: a };
  }
  /** The built-in character stands in for one that cannot be drawn; the console says why, once. */
  #se(e) {
    this.#s.warn(e), this.#K(F, new $());
  }
  /** The first pack starts the mascot; a later one takes the place of the character that is drawn. */
  #K(e, t) {
    if (!this.#m) {
      if (this.#J(), this.#v = e, this.#N = t, this.#e.setPack(e.manifest.phrases ?? {}), !this.#U) {
        this.#U = !0, this.#c();
        return;
      }
      this.#Q(), this.#j();
    }
  }
  #Q() {
    if (this.#t !== null || this.#m) return;
    Cs();
    const e = document.createElement("admin-mascot");
    e.onAction = this.#a((n) => this.#qe(n)), e.onSelect = this.#a((n) => this.#Le(n)), e.onError = (n) => this.crash(n), e.onPoke = this.#a(() => this.#l({ type: "poke" })), e.onCardClose = this.#a(() => {
      this.#re(), this.#fe();
    }), e.onMove = this.#a((n) => this.#n.setCorner(n)), e.hidden = !this.#G(), document.body.append(e);
    const t = {
      pack: this.#v,
      renderer: this.#N,
      corner: this.#n.corner,
      size: this.#i.size,
      prefs: this.#le(),
      capabilities: this.#X(),
      items: this.#ae(),
      labels: {
        open: this.#e.get("menu.open"),
        pause: this.#e.get("menu.pause"),
        quiet: this.#e.get("menu.quiet"),
        dndHour: this.#e.get("menu.dnd-hour"),
        dndDay: this.#e.get("menu.dnd-day"),
        settings: this.#e.get("menu.settings"),
        hide: this.#e.get("menu.hide"),
        show: this.#e.get("menu.show"),
        hint: this.#e.get("menu.hint"),
        ask: this.#e.get("menu.ask"),
        search: this.#e.get("menu.search"),
        support: this.#e.get("menu.support")
      }
    };
    try {
      e.mount(t);
    } catch (n) {
      if (this.#v.manifest.renderer === "svg") throw n;
      try {
        e.destroy();
      } catch {
        e.remove();
      }
      this.#s.warn(`The renderer of the pack ${this.#v.manifest.id} failed, the built-in one is shown: ${n instanceof Error ? n.message : String(n)}`), this.#v = F, this.#N = new $(), this.#e.setPack(F.manifest.phrases ?? {}), this.#Q();
      return;
    }
    this.#t = e, this.#R = null, e.setLifeOffsets(this.#w() * Me, this.#w() * Me), e.setPoke(this.#de()), e.setDraggable(this.#n.canMove), e.render(this.#o.state, this.#o.modifiers), e.setConcern(le(this.#o)), this.#z();
  }
  /** Reads the calendar again and shows what it says. */
  #Z() {
    this.#M = ie(this.#E()), this.#z();
  }
  #z() {
    const e = this.#V();
    this.#t === null || e === this.#R || (this.#R = e, this.#t.setSeason(e));
  }
  /**
   * R-19: the look of the season of today. The profile is the one the person chose, not the one the language lowers it
   * to: a look has no words, and it shows in every language. A tool is not asked for what it did not claim, and a pack
   * is not asked for a season it does not draw.
   */
  #V() {
    const e = this.#M;
    return e === null || this.#i.director.profile !== "lively" || this.#i.director.disabled.includes("seasons") || this.#N.capabilities.seasons !== !0 || !(this.#v.manifest.seasons ?? []).includes(e.id) ? null : e.id;
  }
  /** The season the festive remarks may be about (R-28): the one shown, in a language that has the remarks written. */
  #ne() {
    const e = this.#M;
    return e !== null && this.#V() === e.id && this.#e.native(`season.${e.id}.poke`) ? e : null;
  }
  /** Puts the character in the corner in force and lets it be taken from there only where the person may move it. */
  #$(e) {
    e.setCorner(this.#n.corner), e.setDraggable(this.#n.canMove), this.#j();
  }
  #J() {
    this.#t?.destroy(), this.#t = null;
  }
  #G() {
    return this.#i.showOnLogin || this.#s.page !== null && this.#s.page !== "login";
  }
  #l(e) {
    if (this.#m) return;
    e.type === "event" && e.name === "page:enter" && (this.#M = ie(this.#E()));
    const t = this.#o, n = wt(t, e, Date.now(), this.#ke());
    if (this.#o = n.state, e.type === "event" && e.name === "auth:change" && !n.state.authenticated && (this.#i = { ...this.#i, menu: { items: [], dropped: 0 }, help: et, api: null, screen: null }), this.#t !== null) {
      e.type === "event" && e.name === "page:enter" && (this.#t.hidden = !this.#G(), this.#he(), this.#t.setCapabilities(this.#X()), this.#z()), e.type === "event" && e.name === "auth:change" && (this.#he(), this.#t.setItems(this.#ae()), this.#t.setCapabilities(this.#X())), (n.state.state !== t.state || !Js(n.state, t)) && this.#t.render(n.state.state, n.state.modifiers);
      const s = le(n.state);
      s !== le(t) && this.#t.setConcern(s);
    }
    e.type === "event" && e.name === "toast" && this.#ge();
    for (const s of n.effects) this.#ye(s);
    this.#d !== null && clearTimeout(this.#d), this.#d = null, n.wakeAt !== null && (this.#d = setTimeout(
      this.#a(() => this.#l({ type: "tick" })),
      Math.max(0, n.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #ge() {
    if (typeof ResizeObserver > "u") return;
    const e = document.querySelector(Ws);
    e === null || e === this.#T || (this.#p?.disconnect(), this.#T = e, this.#p = new ResizeObserver(this.#a(() => this.#j())), this.#p.observe(e), this.#j());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #be() {
    if (typeof MutationObserver > "u") return;
    const e = this.#a(() => {
      this.#k = null;
      const a = document.querySelector(Hs);
      a !== this.#L && (this.#u?.disconnect(), this.#u = null, this.#L = a, a !== null && typeof ResizeObserver < "u" && (this.#u = new ResizeObserver(this.#a(() => this.#j())), this.#u.observe(a))), this.#j();
    }), t = () => {
      this.#k === null && (this.#k = setTimeout(e, Ys));
    }, n = new MutationObserver(this.#a(t));
    n.observe(document.body, { childList: !0, subtree: !0 }), this.#C.push(() => n.disconnect());
    const s = () => {
      this.#L === null || this.#I !== 0 || (this.#I = requestAnimationFrame(this.#a(() => {
        this.#I = 0, this.#j();
      })));
    };
    this.#x(window, "scroll", s, { passive: !0, capture: !0 }), this.#x(window, "resize", s, { passive: !0 }), t();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #j() {
    const e = this.#t;
    if (e === null) return;
    const t = e.naturalBox(), n = [];
    for (const s of [this.#T, this.#L]) {
      if (s === null || !s.isConnected) continue;
      const a = s.getBoundingClientRect();
      n.push({ left: a.left, right: a.right, top: a.top, height: a.height });
    }
    e.setLift(t === null ? 0 : Us(n, t, Xs));
  }
  #ye(e) {
    if (e.type === "persist") {
      Ns(e.lastWelcomeAt);
      return;
    }
    if (e.type === "seen") {
      this.#n.markSeen(e.hint);
      return;
    }
    if (e.type === "move") {
      this.#t?.move(e.move);
      return;
    }
    if (e.type === "lens") {
      this.#t?.say(gt(this.#e, this.#s.locale, e.ms, e.timing), Ks, !0);
      return;
    }
    const t = (this.#s.user?.name ?? "").trim().split(/\s+/)[0] ?? "", n = this.#e.get(e.phrase, { name: t, key: Vs() }, this.#ie() !== "plain");
    this.#t?.say(n, void 0, e.phrase.startsWith("grumble.") || e.phrase.startsWith("season."));
  }
  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #ie() {
    const e = this.#i.director.profile;
    return e === "lively" && !this.#e.native("grumble.wait") ? "calm" : e;
  }
  #ke() {
    return { ...this.#i.director, profile: this.#ie(), season: this.#ne() };
  }
  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #de() {
    return this.#ie() === "lively" && !this.#i.director.disabled.includes("poke");
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #ae() {
    return this.#o.authenticated ? Ye(this.#i.menu.items, this.#s.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #X() {
    const e = this.#o.authenticated && this.#n.remote, t = this.#i.screen, n = e && t !== null ? O(`${this.#s.base}/screens/${t}`, location.href) : null, s = this.#i.help, a = this.#o.authenticated;
    return {
      quiet: this.#n.canQuiet,
      dnd: e,
      settingsHref: n,
      hint: this.#ue(),
      ask: a && s.ask && s.api !== null,
      // The core before 1.86 has no `ctx.search`: there is nothing to open, so the item is not offered.
      search: a && s.search && this.#s.search !== void 0,
      support: a && s.support !== null ? rt(s.support, this.#s.locale, this.#e.get("menu.support")) : null
    };
  }
  /** The key of the screen the person is on, from the address of the page. */
  #ee() {
    return nt(location.pathname, this.#s.base);
  }
  #ue() {
    const e = this.#ee();
    return this.#o.authenticated && this.#i.help.api !== null && e !== null && this.#i.help.keys.includes(e);
  }
  /** The text of a hint is asked for only now, by the person's choice: the wiki changes between loads and the server checks the access each time. */
  #ve() {
    const e = this.#i.help.api, t = this.#ee();
    if (e === null || t === null || !this.#ue()) return;
    const n = ++this.#D;
    it(e, t, this.#s.locale).then(
      this.#a((s) => {
        n === this.#D && !this.#m && this.#we(s);
      })
    );
  }
  /** A hint that cannot be had (gone, closed, the network) is told as no hint: the card never says which. */
  #we(e) {
    const t = this.#t;
    if (t === null) return;
    const n = e?.url ?? null;
    t.showCard({
      title: e?.title ?? this.#e.get("menu.hint"),
      text: e?.text ?? this.#e.get("help.none"),
      ...n === null ? {} : { link: { href: n, label: this.#e.get("help.more"), external: Ne(n) } },
      closeLabel: this.#e.get("help.close")
    });
    const s = e?.point ?? null;
    s !== null && this.#xe(s);
  }
  /** The ring follows the element while the card is open: it goes when the element is out of sight and comes back with it. */
  #xe(e) {
    this.#re();
    const t = he(e);
    if (t === null) return;
    this.#t?.setRing(t);
    const n = this.#a(() => {
      this.#_ === 0 && (this.#_ = requestAnimationFrame(
        this.#a(() => {
          this.#_ = 0, this.#t?.setRing(he(e));
        })
      ));
    }), s = { passive: !0, capture: !0 };
    window.addEventListener("scroll", n, s), window.addEventListener("resize", n, s), this.#H = () => {
      window.removeEventListener("scroll", n, s), window.removeEventListener("resize", n, s), cancelAnimationFrame(this.#_), this.#_ = 0;
    };
  }
  #re() {
    this.#H?.(), this.#H = null;
  }
  #he() {
    this.#D++, this.#t?.closeCard();
  }
  #Ae() {
    return {
      screen: this.#e.get("help.screen"),
      language: this.#e.get("help.language"),
      version: this.#e.get("help.version"),
      subject: this.#e.get("help.subject")
    };
  }
  /** The window of the consent: it lists what can go along before the person chooses, and nothing goes to a server of the package. */
  #Ee() {
    const e = this.#i.help.support;
    if (e === null || !this.#o.authenticated) return;
    const t = this.#Ae(), n = { screen: this.#ee(), locale: this.#s.locale, version: this.#i.help.version }, s = at(e, n, t);
    s !== null && this.#t?.showCard({
      title: this.#e.get("help.support-title"),
      consent: {
        text: this.#e.get("help.support-text"),
        details: Oe(n, t),
        attach: { href: s.attach, label: this.#e.get("help.attach") },
        plain: { href: s.plain, label: this.#e.get("help.plain") },
        external: s.external
      },
      closeLabel: this.#e.get("help.close")
    });
  }
  /** The card of a question: a field to type in. Nothing is asked until the person sends it. */
  #Me() {
    const e = this.#i.help;
    !this.#o.authenticated || !e.ask || e.api === null || this.#t?.showCard({
      title: this.#e.get("ask.title"),
      ask: {
        label: this.#e.get("ask.label"),
        placeholder: this.#e.get("ask.placeholder"),
        send: this.#e.get("ask.send"),
        privacy: this.#e.get("ask.privacy"),
        onSend: (t) => this.#Se(t)
      },
      closeLabel: this.#e.get("help.close")
    });
  }
  /**
   * One question at a time. The Director is told that the mascot is waiting, so that the character thinks with the
   * person and the lens keeps quiet about the mascot's own request. The text is passed to the call and kept nowhere.
   */
  #Se(e) {
    const t = this.#i.help.api;
    if (t === null || this.#b !== null || !this.#o.authenticated || !this.#i.help.ask) return;
    const n = new AbortController();
    this.#b = n, this.#l({ type: "asking", on: !0 }), this.#t?.showAsk({ kind: "busy", text: this.#e.get("ask.sending") }), mt(t, e, this.#ee(), this.#s.locale, n.signal).then(
      this.#a((s) => {
        this.#b === n && (this.#b = null, this.#l({ type: "asking", on: !1 }), this.#t?.showAsk(this.#Ce(s)));
      })
    );
  }
  #Ce(e) {
    if (e.kind === "answer")
      return {
        kind: "answer",
        text: e.answer,
        note: this.#e.get("ask.note"),
        sourcesLabel: this.#e.get("ask.sources"),
        sources: e.sources
      };
    const t = this.#X(), n = [];
    e.kind !== "limit" && (t.search === !0 && n.push({ id: "search", label: this.#e.get("menu.search") }), t.support != null && n.push({ id: "support", label: t.support }));
    const s = e.kind === "none" ? "ask.none" : e.kind === "limit" ? "ask.limit" : "ask.unavailable";
    return { kind: "failure", text: this.#e.get(s), actions: n };
  }
  /** Takes the question back: nothing waits for its answer any more. */
  #fe() {
    const e = this.#b;
    e !== null && (this.#b = null, e.abort(), this.#l({ type: "asking", on: !1 }));
  }
  /** The panel's own search opens; what is typed there is not known to the mascot (ADR-004). */
  #Te() {
    this.#o.authenticated && this.#i.help.search && this.#s.search?.open();
  }
  #me() {
    this.#i.menu.dropped > 0 && this.#s.warn(`${this.#i.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #Le(e) {
    window.dispatchEvent(new CustomEvent(Fe, { detail: { id: e } }));
  }
  #qe(e) {
    e === "pause" ? this.#n.toggle("paused") : e === "quiet" ? this.#n.toggle("quiet") : e === "hide" ? this.#n.setHidden(!0) : e === "show" ? this.#Ne() : e === "hint" ? this.#ve() : e === "ask" ? this.#Me() : e === "search" ? this.#Te() : e === "support" ? this.#Ee() : this.#Oe(e === "dnd-hour" ? Date.now() + Bs : Zs());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #Ne() {
    this.#f > 0 && (this.#f = 0, this.#n.suspendUntil(null), this.#oe()), this.#n.view().hidden && this.#n.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #Oe(e) {
    this.#n.suspendUntil(e), this.#f = e, this.#oe();
  }
  #oe() {
    this.#g !== null && clearTimeout(this.#g), this.#g = null;
    const e = this.#f - Date.now();
    e > 0 ? this.#g = setTimeout(
      this.#a(() => {
        this.#f = 0, this.#oe();
      }),
      e
    ) : this.#f = 0, this.#t?.setPrefs(this.#le());
  }
  #le(e = this.#n.view()) {
    return this.#f > 0 ? { ...e, hidden: !0 } : e;
  }
  #Pe(e) {
    this.#m || (this.#t?.setPrefs(this.#le(e)), this.#t?.setCapabilities(this.#X()), this.#t !== null && this.#$(this.#t), this.#l({ type: "quiet", on: e.quiet, announce: this.#S && this.#n.canQuiet }), this.#pe());
  }
  #pe() {
    this.#l({ type: "hidden", on: document.hidden }), this.#l({ type: "modifier", name: "paused", on: this.#n.view().paused || document.hidden });
  }
  #ce() {
    const e = Date.now();
    e - this.#y < Fs || (this.#y = e, this.#l({ type: "activity" }));
  }
  #_e(e) {
    this.#Y = { x: e.clientX, y: e.clientY }, !(this.#h !== 0 || this.#o.modifiers.reduced) && (this.#h = requestAnimationFrame(
      this.#a(() => {
        this.#h = 0;
        const t = this.#Y, n = this.#t?.center() ?? null;
        if (t === null || n === null) return;
        const s = t.x - n.x, a = t.y - n.y, r = Math.hypot(s, a);
        if (r < 1) return this.#t?.look(0, 0);
        const o = Math.min(1, r / 160);
        this.#t?.look(s / r * o, a / r * o);
      })
    ));
  }
}
function Zs() {
  const i = /* @__PURE__ */ new Date();
  return i.setHours(24, 0, 0, 0), i.getTime();
}
function le(i) {
  return i.modifiers.concern ? vt(i) : null;
}
function Js(i, e) {
  return Object.keys(i.modifiers).every((n) => i.modifiers[n] === e.modifiers[n]);
}
function en(i, e, t, n = {}) {
  const s = new Gs(i, Ie(e), t, n);
  try {
    s.start();
  } catch (a) {
    s.crash(a);
  }
  return { stop: () => s.stop(), apply: (a, r) => s.apply(a, r) };
}
export {
  en as start
};
