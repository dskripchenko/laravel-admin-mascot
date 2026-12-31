const Rt = "admin-mascot:select", zt = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function Q(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
const Dt = /[\s\\\x00-\x1f\x7f]/;
function q(i, t) {
  if (i === "" || Dt.test(i) || i.startsWith("//")) return null;
  try {
    const e = new URL(i, t);
    if (e.protocol !== "http:" && e.protocol !== "https:" || i.startsWith("/") && e.origin !== new URL(t).origin) return null;
  } catch {
    return null;
  }
  return i.startsWith("/") || /^https?:\/\//i.test(i) ? i : null;
}
function nt(i, t = location.href) {
  return typeof i != "string" || !i.startsWith("/") ? null : q(i, t);
}
function Ut(i, t) {
  const e = Q(i), n = Array.isArray(e.items) ? e.items : [], s = [], a = /* @__PURE__ */ new Set();
  for (const o of n) {
    const l = Q(o), u = l.id;
    if (typeof u != "string" || !zt.test(u) || a.has(u)) continue;
    const m = {};
    for (const [h, f] of Object.entries(Q(l.label)))
      typeof f == "string" && f.trim() !== "" && (m[h] = f);
    if (Object.keys(m).length !== 0) {
      if (l.kind === "link") {
        const h = typeof l.url == "string" ? q(l.url, t) : null;
        if (h === null) continue;
        s.push({ id: u, labels: m, kind: "link", url: h, newTab: l.new_tab === !0 });
      } else if (l.kind === "event")
        s.push({ id: u, labels: m, kind: "event", url: null, newTab: !1 });
      else
        continue;
      a.add(u);
    }
  }
  const r = e.dropped;
  return { items: s, dropped: typeof r == "number" && Number.isInteger(r) && r > 0 ? r : 0 };
}
function xt(i, t, e) {
  const n = t.split(/[-_]/)[0] ?? t;
  return i[t] ?? i[n] ?? i.en ?? Object.values(i)[0] ?? e;
}
function jt(i, t) {
  return i.map((e) => ({
    id: e.id,
    label: xt(e.labels, t, e.id),
    kind: e.kind,
    href: e.url,
    newTab: e.newTab
  }));
}
const At = /^(?:dashboard|(?:r|screens|settings)\/[A-Za-z0-9][A-Za-z0-9_.-]{0,62})$/, Et = /^[a-z0-9][a-z0-9_.:-]{0,63}$/, $t = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,}$/, Wt = /^[A-Za-z0-9._+-]{1,40}$/, Ft = 200, Ht = 80, Xt = 280, Bt = 80, Yt = /\{(screen|locale|version)\}/g, Kt = { api: null, keys: [], search: !1, ask: !1, support: null, version: null };
function j(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function Qt(i, t) {
  const e = j(i), n = e.target;
  if (typeof n != "string") return null;
  if (e.type === "link") {
    if (!/^https?:\/\//i.test(n) || q(n, t) === null) return null;
  } else if (e.type !== "mail" || !$t.test(n))
    return null;
  const s = {};
  for (const [a, r] of Object.entries(j(e.label)))
    typeof r == "string" && r.trim() !== "" && (s[a] = r.trim().slice(0, Bt));
  return { type: e.type, target: n, labels: s };
}
function Vt(i, t) {
  const e = j(i), n = Array.isArray(e.keys) ? [...new Set(e.keys.filter((a) => typeof a == "string" && At.test(a)))].slice(0, Ft) : [], s = e.version;
  return {
    api: nt(e.api, t),
    keys: n,
    search: e.search === !0,
    ask: e.ask === !0,
    support: Qt(e.support, t),
    version: typeof s == "string" && Wt.test(s) ? s : null
  };
}
function Gt(i, t) {
  const e = t.replace(/\/+$/, "");
  let n = i;
  if (e !== "") {
    if (n !== e && !n.startsWith(`${e}/`)) return null;
    n = n.slice(e.length);
  }
  if (n = n.replace(/\/+$/, ""), n === "") return "dashboard";
  const [, s, a, ...r] = n.split("/");
  if (a === void 0) return null;
  const o = s === "r" ? 2 : s === "screens" || s === "settings" ? 0 : -1;
  if (r.length > o) return null;
  const l = `${s}/${a}`;
  return At.test(l) ? l : null;
}
function B(i, t) {
  return i.length > t ? `${i.slice(0, t - 1).trimEnd()}…` : i;
}
async function Zt(i, t, e) {
  try {
    const n = await fetch(`${i}/hint?key=${encodeURIComponent(t)}`, {
      credentials: "same-origin",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", "X-Admin-Locale": e }
    });
    if (!n.ok) return null;
    const s = j(j(await n.json()).payload), a = typeof s.title == "string" ? s.title.trim() : "";
    if (a === "") return null;
    const r = typeof s.text == "string" ? s.text.trim() : "", o = typeof s.url == "string" ? q(s.url, location.href) : null, l = typeof s.point == "string" && Et.test(s.point) ? s.point : null;
    return { title: B(a, Ht), text: B(r, Xt), url: o, point: l };
  } catch {
    return null;
  }
}
function Mt(i) {
  try {
    return new URL(i, location.href).origin !== location.origin;
  } catch {
    return !0;
  }
}
function ot(i) {
  if (!Et.test(i)) return null;
  for (const t of Array.from(document.querySelectorAll(`[data-testid="${i}"]`))) {
    const e = t.getBoundingClientRect();
    if (!(e.width <= 0 || e.height <= 0) && getComputedStyle(t).visibility !== "hidden" && !(e.bottom <= 0 || e.right <= 0 || e.top >= window.innerHeight || e.left >= window.innerWidth))
      return { left: e.left, top: e.top, width: e.width, height: e.height };
  }
  return null;
}
function St(i, t) {
  const e = [];
  return i.screen !== null && e.push({ label: t.screen, value: i.screen }), e.push({ label: t.language, value: i.locale }), i.version !== null && e.push({ label: t.version, value: i.version }), e;
}
function Jt(i, t, e, n = location.href) {
  if (i.type === "mail") {
    const o = `mailto:${i.target}?subject=${encodeURIComponent(e.subject)}`, l = St(t, e).map((u) => `${u.label}: ${u.value}`).join(`\r
`);
    return { attach: `${o}&body=${encodeURIComponent(l)}`, plain: o, external: !1 };
  }
  const s = (o) => i.target.replace(Yt, (l, u) => encodeURIComponent(o[u] ?? "")), a = s({ screen: t.screen ?? "", locale: t.locale, version: t.version ?? "" }), r = s({});
  return q(a, n) === null || q(r, n) === null ? null : { attach: a, plain: r, external: !0 };
}
function te(i, t, e) {
  return xt(i.labels, t, e);
}
function ee(i) {
  for (const t of document.cookie.split("; ")) {
    const e = t.indexOf("=");
    if (e > 0 && t.slice(0, e) === i) return t.slice(e + 1);
  }
  return null;
}
function Ct() {
  const i = ee("XSRF-TOKEN");
  if (i !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(i) };
    } catch {
      return {};
    }
  const t = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return t ? { "X-CSRF-TOKEN": t } : {};
}
class se {
  constructor(t, e) {
    this.base = t, this.locale = e;
  }
  base;
  locale;
  get() {
    return this.#n("GET", "show");
  }
  put(t) {
    return this.#n("PUT", "update", t);
  }
  async #n(t, e, n) {
    try {
      const s = await fetch(`${this.base}/${e}`, {
        method: t,
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Admin-Locale": this.locale(),
          ...n === void 0 ? {} : { "Content-Type": "application/json", ...Ct() }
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
const lt = 3, ne = 500, ie = 2e3, ae = 120, re = 6;
function it(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function oe(i) {
  if (!Array.isArray(i)) return [];
  const t = [];
  for (const e of i) {
    const n = it(e), s = typeof n.title == "string" ? n.title.trim() : "";
    if (s === "") continue;
    const a = typeof n.url == "string" ? q(n.url, location.href) : null;
    if (t.push({ title: B(s, ae), href: a, external: a !== null && Mt(a) }), t.length >= re) break;
  }
  return t;
}
async function le(i, t, e, n, s) {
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
        ...Ct()
      },
      body: JSON.stringify(e === null ? { question: t } : { question: t, key: e })
    });
    if (a.status === 429) return { kind: "limit" };
    if (!a.ok) return { kind: "unavailable" };
    const r = it(it(await a.json()).payload), o = typeof r.answer == "string" ? r.answer.trim() : "";
    return o !== "" ? { kind: "answer", answer: B(o, ie), sources: oe(r.sources) } : r.reason === "no_sources" ? { kind: "none" } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
function W(i) {
  return typeof i == "number" && Number.isFinite(i) && i >= 0 ? i : null;
}
function ce(i) {
  if (typeof i != "object" || i === null || Array.isArray(i)) return null;
  const t = i, e = W(t.total);
  if (e === null) return null;
  const n = { total: e }, s = W(t.db);
  if (s !== null) {
    n.db = s;
    const r = W(t.dbCount);
    r !== null && Number.isInteger(r) && (n.dbCount = r);
  }
  const a = W(t.http);
  return a !== null && (n.http = a), n;
}
function ct(i, t) {
  const e = { minimumFractionDigits: t, maximumFractionDigits: t };
  try {
    return new Intl.NumberFormat(i, e);
  } catch {
    return new Intl.NumberFormat("en", e);
  }
}
function ue(i, t, e, n) {
  const s = ct(t, 1), a = ct(t, 0), r = (u) => u < 1e3 ? i.get("lens.millis", { n: a.format(u) }) : i.get("lens.seconds", { n: s.format(u / 1e3) }), o = [];
  n.db !== void 0 && o.push(
    n.dbCount === void 0 ? i.get("lens.db", { time: r(n.db) }) : i.get("lens.db-count", { time: r(n.db), count: a.format(n.dbCount) })
  ), n.http !== void 0 && n.http > 0 && o.push(i.get("lens.http", { time: r(n.http) }));
  const l = { total: r(e), server: r(n.total) };
  return o.length === 0 ? i.get("lens.short", l) : i.get("lens.line", { ...l, parts: o.join(/^zh(?:[-_]|$)/i.test(t) ? "，" : ", ") });
}
const he = ["plain", "calm", "lively"], F = /* @__PURE__ */ new Set(["privacy", "danger", "offline", "error", "blocked", "lost"]), N = {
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
}, de = {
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
}, U = {
  profile: "plain",
  character: de,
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
  lensEveryMs: 6e4
};
function fe(i) {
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
function me(i) {
  let t = null;
  for (const e of i.concern.values()) {
    if (e === "error") return "error";
    t = "warning";
  }
  return t;
}
const ut = -1;
function S(i, t) {
  return i.name === t ? i.payload : null;
}
function pe(i, t, e, n = U) {
  const s = {
    ...i,
    modifiers: { ...i.modifiers },
    requests: { ...i.requests },
    cooldownUntil: { ...i.cooldownUntil },
    concern: new Map(i.concern)
  }, a = [];
  let r = null, o = !1, l = !1, u = !1, m = !1, h = !1, f = null, y = !1;
  s.moment !== null && e >= s.moment.until && (s.moment = null);
  const c = (d) => n.disabled.includes(d), k = (d) => s.quiet || e < s.cooldownUntil.speak ? !1 : (s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "speak", phrase: d }), !0), p = (d) => s.moment !== null && N[s.moment.kind] < N[d] ? !1 : (s.moment = { kind: d, until: e + n.momentMs[d] }, !0);
  switch (t.type) {
    case "activity": {
      const d = e - s.lastActivityAt - n.sleepMs;
      d >= 0 && (r = d), s.lastActivityAt = e, s.yawned = !1;
      break;
    }
    case "hidden":
      s.hidden = t.on;
      break;
    case "poke":
      o = !0;
      break;
    case "asking":
      s.asking = t.on, t.on ? s.requests[ut] = { at: e, background: !1 } : (delete s.requests[ut], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1, s.longWaitLine = !1));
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
      const d = S(t, "page:enter");
      d !== null && (d.kind === "forbidden" && !c("blocked") && p("blocked"), d.kind === "notFound" && !c("lost") && p("lost"), s.authenticated && d.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = e + n.hintDelayMs), s.authenticated && !s.greeted && d.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || e - s.lastWelcomeAt >= n.welcomeEveryMs) && !c("welcome") && p("welcome") && (s.lastWelcomeAt = e, a.push({ type: "persist", lastWelcomeAt: e }), k("welcome"))));
      const I = S(t, "request:start");
      I !== null && (s.requests[I.id] = { at: e, background: I.background });
      const E = S(t, "request:end");
      if (E !== null) {
        const O = s.requests[E.id];
        delete s.requests[E.id];
        const It = s.longWaitLine;
        if (Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1, s.longWaitLine = !1), E.ok) {
          if (s.networkDown = !1, u = O?.background !== !0, O !== void 0 && !O.background && E.ms >= n.lensMs) {
            const K = ce(E.timing);
            K !== null && K.total <= E.ms && (f = { ms: E.ms, timing: K }, y = It);
          }
        } else E.error === "network" ? s.networkDown = !0 : E.error === "server" && O?.background !== !0 && P();
      }
      const T = S(t, "toast");
      T?.level === "success" && z(), T?.level === "error" && P();
      const M = S(t, "notifications:change");
      M !== null && M.added > 0 && !s.hidden && !c("notifications") && (M.level === "success" && z(), M.level === "error" && P(!1), M.level === "warning" && (m = !0));
      const w = S(t, "status:change");
      if (w !== null && typeof w.key == "string") {
        const O = s.concern.get(w.key);
        w.status === "warning" || w.status === "error" ? (s.concern.set(w.key, w.status), w.status === "error" && O !== "error" && (h = !0)) : s.concern.delete(w.key);
      }
      S(t, "confirm:open")?.destructive === !0 && !s.danger && !c("danger") && (s.danger = !0, k("danger")), t.name === "confirm:close" && (s.danger = !1), t.name === "reveal:open" && (s.reveal = !0), t.name === "reveal:close" && (s.reveal = !1);
      const b = S(t, "field:focus");
      b !== null && (s.field = b.sensitive), t.name === "field:blur" && (s.field = !1), t.name === "search:open" && (s.search = !0), t.name === "search:close" && (s.search = !1), S(t, "search:results")?.empty === !0 && s.search && !c("shrug") && p("shrug");
      const L = S(t, "auth:change");
      L !== null && (s.authenticated = L.authenticated, L.authenticated || (s.greeted = !1, s.concern.clear()), s.modifiers.disguise = L.impersonating || L.rolePreview);
      const rt = S(t, "theme:change");
      rt !== null && (s.modifiers.dark = rt.theme === "dark");
      break;
    }
  }
  function P(d = !0) {
    c("error") || e < s.cooldownUntil.error || (s.cooldownUntil.error = e + n.cooldownMs.error, p("error") && d && k("error"));
  }
  function z() {
    c("success") || e < s.cooldownUntil.success || (s.cooldownUntil.success = e + n.cooldownMs.success, p("success"));
  }
  s.modifiers.concern = s.concern.size > 0 && !c("concern");
  const C = e - s.lastActivityAt >= n.sleepMs, _ = ge(s), A = _ === null ? 0 : e - _;
  let v = C ? "sleep" : "idle";
  const g = (d) => {
    N[d] < N[v] && (v = d);
  };
  return (s.field || s.reveal) && !c("privacy") && g("privacy"), s.danger && g("danger"), (s.browserOffline || s.networkDown) && !c("offline") && g("offline"), A >= n.longWaitMs && !c("long-wait") ? g("long-wait") : A >= n.thinkingMs && !c("thinking") && g("thinking"), s.search && !c("search") && g("search"), s.moment !== null && N[s.moment.kind] <= N[v] && (v = s.moment.kind), s.state = v, A >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, c("long-wait") || (s.longWaitLine = k("long-wait"))), _t(), Nt(), Pt(), s.hintAt !== null && e >= s.hintAt && (s.hintAt = null, !s.quiet && !c("search") && (v === "idle" || v === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: a, wakeAt: be(s, e, n, _) };
  function Nt() {
    !n.signalPhrases || s.hidden || F.has(v) || e < s.silentUntil || (m && k("notification"), h && !c("concern") && e >= s.concernLineNextAt && k("concern") && (s.concernLineNextAt = e + n.concernEveryMs));
  }
  function Pt() {
    f === null || !n.lens || c("lens") || !s.authenticated || s.asking || s.quiet || s.hidden || s.modifiers.paused || F.has(v) || e < s.silentUntil || e < s.lensNextAt || e < s.cooldownUntil.speak && !y || (s.lensNextAt = e + n.lensEveryMs, s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "lens", ms: f.ms, timing: f.timing }));
  }
  function _t() {
    const d = n.character, I = F.has(v);
    (I || F.has(i.state)) && (s.silentUntil = e + d.silenceAfterMs);
    const E = !I && e >= s.silentUntil && !s.hidden, T = n.profile !== "plain" && E && !s.modifiers.paused && !s.modifiers.reduced, M = n.profile === "lively" && E;
    s.modifiers.life = T && !c("life");
    const w = (b) => {
      T && a.push({ type: "move", move: b });
    }, R = (b, $, L = !1) => {
      if (s.lines >= d.maxLines || s.quiet && !L) return !1;
      if ($) {
        if (e < s.cooldownUntil.speak) return !1;
        s.cooldownUntil.speak = e + n.cooldownMs.speak;
      }
      return s.lines += 1, a.push({ type: "speak", phrase: b }), !0;
    };
    if (T && !c("life") && !s.yawned && v === "idle") {
      const b = s.lastActivityAt + n.sleepMs;
      e >= b - d.yawnLeadMs && e < b && (s.yawned = !0, w("yawn"));
    }
    if (r !== null) {
      T && !c("life") && w("stretch");
      const b = r >= d.wakeAfterMs && e >= s.wakeNextAt;
      M && !c("grumble") && b && R("grumble.wake", !0) && (s.wakeNextAt = e + d.wakeEveryMs);
    }
    if (_ === null)
      u && s.waitLines > 0 && M && !c("grumble") && R("grumble.relief", !0), s.waitLines > 0 && (s.waitCooldownUntil = e + d.waitCooldownMs), s.waitStep = 0, s.waitLines = 0;
    else if (M && !c("grumble")) {
      const b = ($, L) => {
        e >= s.waitCooldownUntil && R($, !0) && (s.waitLines += 1, w(L));
      };
      s.waitStep < 2 && A >= d.waitStepsMs[1] ? (s.waitStep = 2, b("grumble.wait-long", "huff")) : s.waitStep < 1 && A >= d.waitStepsMs[0] && (s.waitStep = 1, b("grumble.wait", "squint"));
    }
    if (o && M && !c("poke") && e >= s.pokeQuietUntil) {
      const b = s.pokeStep > 0 && e - s.pokeAt <= d.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1;
      R(`grumble.poke.${b}`, !1) && (s.pokeAt = e, s.pokeStep = b, b === 3 && (s.pokeStep = 0, s.pokeQuietUntil = e + d.pokeQuietMs), w("huff"));
    }
    l && M && !c("grumble") && e >= s.quietLineNextAt && R("grumble.quiet", !1, !0) && (s.quietLineNextAt = e + d.quietEveryMs, w("nod"));
  }
}
function ge(i) {
  let t = null;
  for (const e of Object.values(i.requests))
    e.background || (t === null || e.at < t) && (t = e.at);
  return t;
}
function be(i, t, e, n) {
  const s = [];
  i.moment !== null && s.push(i.moment.until), n !== null && s.push(n + e.thinkingMs, n + e.longWaitMs), s.push(i.lastActivityAt + e.sleepMs), i.hintAt !== null && s.push(i.hintAt), e.profile !== "plain" && (i.yawned || s.push(i.lastActivityAt + e.sleepMs - e.character.yawnLeadMs), s.push(i.silentUntil)), e.profile === "lively" && n !== null && s.push(n + e.character.waitStepsMs[0], n + e.character.waitStepsMs[1]);
  const a = s.filter((r) => r > t);
  return a.length === 0 ? null : Math.min(...a);
}
const ye = {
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
function Lt(i) {
  const t = {};
  if (typeof i != "object" || i === null || Array.isArray(i)) return t;
  for (const [e, n] of Object.entries(i)) {
    const s = typeof n == "object" && n !== null && !Array.isArray(n) ? n : {}, a = Object.entries(s).flatMap(([r, o]) => {
      if (typeof o == "string") return o === "" ? [] : [[r, o]];
      if (!Array.isArray(o)) return [];
      const l = o.filter((u) => typeof u == "string" && u !== "");
      return l.length === 0 ? [] : [[r, l]];
    });
    t[e] = Object.fromEntries(a);
  }
  return t;
}
function ke(i) {
  return typeof i == "string" ? [i] : i;
}
class ve {
  constructor(t, e, n = Math.random) {
    this.books = t, this.locale = e, this.random = n;
  }
  books;
  locale;
  random;
  #n = /* @__PURE__ */ new Map();
  /** What the pack in use says in its own voice: in each language it has, it comes before the package's own (I18-04). */
  #r = {};
  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(t) {
    this.books = t;
  }
  /** The phrases of the pack now shown; an empty set when the pack has none. */
  setPack(t) {
    this.#r = t;
  }
  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e;
    return [e, n].some((s) => this.#r[s]?.[t] !== void 0 || this.books[s]?.[t] !== void 0);
  }
  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(t, e = {}, n = !0) {
    const s = ke(this.#i(t)), a = n ? this.#t(t, s.length) : 0;
    return (s[a] ?? s[0] ?? "").replace(/:([a-z]+)/g, (o, l) => e[l] ?? o);
  }
  #i(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e, s = (a) => this.#r[a]?.[t] ?? this.books[a]?.[t];
    return s(e) ?? s(n) ?? s("en") ?? ye[t];
  }
  #t(t, e) {
    if (e <= 1) return 0;
    const n = this.#n.get(t), s = n !== void 0 && n < e, a = s ? e - 1 : e;
    let r = Math.min(a - 1, Math.max(0, Math.floor(this.random() * a)));
    return s && r >= n && (r += 1), this.#n.set(t, r), r;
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
  "notifications",
  "concern",
  "lens",
  "life",
  "grumble",
  "poke"
], xe = ["search"];
function ht(i, t) {
  return Array.isArray(t) ? i.filter((e) => t.includes(e)) : [];
}
const V = "ball", Ae = ["bottom-right", "bottom-left", "top-right", "top-left"], Ee = ["s", "m", "l"], Me = /^[a-z0-9][a-z0-9_-]{0,63}$/, Se = /^[a-z0-9][a-z0-9-]{1,31}$/;
function at(i) {
  return Ae.find((t) => t === i) ?? null;
}
function G(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function Z(i, t) {
  return typeof i == "number" && Number.isFinite(i) && i > 0 ? i : t;
}
function qt(i, t = location.href) {
  const e = G(i), n = G(e.thresholds), s = G(e.pack), a = typeof s.id == "string" && Se.test(s.id) ? s.id : V, r = a === V ? null : nt(s.url, t), o = r === null ? { id: V, url: null } : { id: a, url: r }, l = at(e.corner) ?? "bottom-right", u = Ee.find((f) => f === e.size) ?? "m", m = he.find((f) => f === e.personality) ?? "plain", h = typeof e.screen == "string" && Me.test(e.screen) ? e.screen : null;
  return {
    corner: l,
    size: u,
    showOnLogin: e.show_on_login === !0,
    enabled: e.enabled === !0,
    quiet: e.quiet === !0,
    quietForced: e.quiet_forced === !0,
    personality: m,
    paused: e.paused === !0,
    locked: e.locked === !0,
    api: e.locked === !0 ? null : nt(e.api, t),
    screen: h,
    seen: ht(xe, e.seen),
    pack: o,
    phrases: Lt(e.phrases),
    menu: Ut(e.menu, t),
    help: Vt(e.help, t),
    director: {
      ...U,
      thinkingMs: Z(n.thinking_ms, U.thinkingMs),
      longWaitMs: Z(n.long_wait_ms, U.longWaitMs),
      sleepMs: Z(n.sleep_ms, U.sleepMs),
      disabled: ht(we, e.disabled_reactions),
      signalPhrases: e.signal_phrases === !0,
      lens: e.lens === !0,
      profile: m
    }
  };
}
function H(i, t, e = "card-text") {
  const n = document.createElement("p");
  return n.className = e, n.setAttribute("data-testid", t), n.textContent = i, n;
}
function Ce(i, t) {
  const e = document.createElement("label");
  e.className = "card-ask-label", e.htmlFor = "mascot-ask-input", e.textContent = i.label;
  const n = document.createElement("textarea");
  n.id = "mascot-ask-input", n.className = "card-ask-input", n.rows = 3, n.maxLength = ne, n.placeholder = i.placeholder, n.setAttribute("data-testid", "mascot-ask-input"), n.setAttribute("aria-describedby", "mascot-ask-privacy");
  const s = H(i.privacy, "mascot-ask-privacy", "card-text card-ask-privacy");
  s.id = "mascot-ask-privacy";
  const a = document.createElement("div");
  a.className = "card-ask-answer", a.setAttribute("data-testid", "mascot-ask-answer"), a.setAttribute("aria-live", "polite"), a.setAttribute("aria-busy", "false");
  const r = document.createElement("button");
  r.type = "button", r.className = "card-ask-send", r.setAttribute("data-testid", "mascot-ask-send"), r.textContent = i.send, r.disabled = !0;
  let o = !1;
  const l = () => {
    r.disabled = o || n.value.trim().length < lt;
  }, u = () => {
    const h = n.value.trim();
    o || h.length < lt || i.onSend(h);
  };
  return n.addEventListener("input", t.safe(l)), n.addEventListener(
    "keydown",
    t.safe((h) => {
      h.key !== "Enter" || h.shiftKey || h.isComposing || (h.preventDefault(), u());
    })
  ), r.addEventListener("click", t.safe(u)), { nodes: [e, n, s, a], send: r, focus: () => n.focus(), show: (h) => {
    if (o = h.kind === "busy", a.setAttribute("aria-busy", String(o)), a.replaceChildren(), l(), a.append(H(h.text, "mascot-ask-text", "card-text card-ask-text")), h.kind === "answer" && (a.append(H(h.note, "mascot-ask-note", "card-text card-ask-note")), h.sources.length > 0)) {
      a.append(H(h.sourcesLabel, "mascot-ask-sources-label", "card-text card-ask-sources-label"));
      const f = document.createElement("ul");
      f.className = "card-ask-sources";
      for (const y of h.sources) {
        const c = document.createElement("li");
        c.setAttribute("data-testid", "mascot-ask-source"), y.href === null ? c.textContent = y.title : c.append(t.link(y.href, y.title, "mascot-ask-source-link", y.external)), f.append(c);
      }
      a.append(f);
    }
    if (h.kind === "failure" && h.actions.length > 0) {
      const f = document.createElement("div");
      f.className = "card-actions";
      for (const y of h.actions) {
        const c = document.createElement("button");
        c.type = "button", c.className = "card-ask-action", c.setAttribute("data-testid", `mascot-ask-${y.id}`), c.textContent = y.label, c.addEventListener("click", t.safe(() => t.action(y.id))), f.append(c);
      }
      a.append(f);
    }
  } };
}
const Le = `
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
`, qe = `/*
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
`, Te = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
`, Oe = 1, Ne = "ball", Pe = { en: "Ball", ru: "Шарик" }, _e = "0.1.0", Ie = "Denis Skripchenko", Re = "MIT", ze = "svg", De = { image: "ball.svg", styles: "ball.css" }, Ue = { width: 96, height: 96 }, je = { x: 0.5, y: 0.2 }, $e = { group: "eyes", radius: 3 }, We = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, Fe = { yawn: { duration: 1500 }, stretch: { duration: 1400 }, squint: { duration: 900 }, huff: { duration: 900 }, nod: { duration: 900 } }, He = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, Xe = {
  schema: Oe,
  id: Ne,
  name: Pe,
  version: _e,
  author: Ie,
  license: Re,
  renderer: ze,
  files: De,
  size: Ue,
  anchor: je,
  look: $e,
  states: We,
  moves: Fe,
  variables: He
}, Be = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  celebrate: ["success", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, J = [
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
], Ye = ["yawn", "stretch", "squint", "huff", "nod"], Ke = /^[a-z0-9][a-z0-9-]{1,31}$/, Qe = /^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/, dt = 15e4, Ve = 100, Ge = 5e3, tt = {
  manifest: Xe,
  svg: Te,
  css: qe
};
function Ze(i, t) {
  const e = (n) => t.states[n] !== void 0;
  if (e(i)) return i;
  for (const n of t.fallbacks?.[i] ?? Be[i] ?? ["idle"])
    if (e(n)) return n;
  return null;
}
function x(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function D(i) {
  return typeof i == "string" ? i : "";
}
function ft(i) {
  return typeof i == "number" && Number.isFinite(i) ? i : 0;
}
function mt(i) {
  const t = Object.entries(x(i)).filter(
    (e) => Qe.test(e[0]) && typeof e[1] == "string" && e[1].length <= Ve && !/url\(/i.test(e[1])
  );
  return t.length === 0 ? void 0 : Object.fromEntries(t);
}
function Je(i) {
  return Object.fromEntries(
    Object.entries(Lt(i)).map(([t, e]) => [
      t,
      Object.fromEntries(Object.entries(e).filter(([n]) => !n.startsWith("menu.") && !n.startsWith("help.")))
    ])
  );
}
function ts(i) {
  const t = new DOMParser().parseFromString(i, "image/svg+xml");
  if (t.documentElement.localName !== "svg" || t.querySelector("parsererror") !== null)
    throw new Error("the drawing is not a readable SVG");
  for (const e of Array.from(t.querySelectorAll("*"))) {
    if (e.localName === "script" || e.localName === "foreignObject") throw new Error(`the drawing holds <${e.localName}>`);
    if (Array.from(e.attributes).some((n) => /^on/i.test(n.name))) throw new Error("the drawing holds an event handler");
  }
}
function es(i) {
  const t = x(i), e = x(t.manifest), n = t.svg, s = t.css;
  if (typeof n != "string" || typeof s != "string" || n === "" || n.length > dt || s.length > dt)
    throw new Error("the drawing or the stylesheet is missing or too big");
  if (e.schema !== 1) throw new Error("the pack is of a schema this version does not read");
  const a = e.id;
  if (typeof a != "string" || !Ke.test(a)) throw new Error("the pack has no valid id");
  if (e.renderer !== "svg") throw new Error("the pack needs a renderer this version does not have");
  const r = {};
  for (const [c, k] of Object.entries(x(e.states))) {
    if (!J.includes(c)) continue;
    const p = x(k).duration;
    r[c] = typeof p == "number" && p > 0 ? { duration: p } : {};
  }
  if (r.idle === void 0) throw new Error("the pack does not draw the idle state");
  const o = {};
  for (const [c, k] of Object.entries(x(e.moves))) {
    const p = x(k).duration;
    Ye.includes(c) && typeof p == "number" && p > 0 && (o[c] = { duration: p });
  }
  const l = {};
  for (const [c, k] of Object.entries(x(e.fallbacks)))
    !J.includes(c) || !Array.isArray(k) || (l[c] = k.filter((p) => typeof p == "string" && J.includes(p)));
  const u = x(e.look), m = x(e.files), h = x(e.size), f = x(e.variables), y = Object.entries(x(e.name)).filter((c) => typeof c[1] == "string");
  return ts(n), {
    manifest: {
      schema: 1,
      id: a,
      name: Object.fromEntries(y),
      version: D(e.version),
      author: D(e.author),
      license: D(e.license),
      renderer: "svg",
      files: { image: D(m.image), styles: D(m.styles) },
      size: { width: ft(h.width), height: ft(h.height) },
      ...typeof u.group == "string" && typeof u.radius == "number" ? { look: { group: u.group, radius: u.radius } } : {},
      states: r,
      moves: o,
      fallbacks: l,
      variables: { light: mt(f.light), dark: mt(f.dark) },
      phrases: Je(e.phrases)
    },
    svg: n,
    css: s
  };
}
async function ss(i, t = fetch, e = Ge) {
  const n = new AbortController(), s = setTimeout(() => n.abort(), e);
  try {
    const a = await t(i, { credentials: "omit", headers: { Accept: "application/json" }, signal: n.signal });
    if (!a.ok) throw new Error(`the server answered ${a.status}`);
    return es(x(x(await a.json()).payload));
  } finally {
    clearTimeout(s);
  }
}
function ns(i, t) {
  return (t.dark ? i.variables?.dark : i.variables?.light) ?? {};
}
const is = 2e3, as = 150;
class rs {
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
    const e = Ze(t, this.pack.manifest);
    e === null || e === this.current || (this.current = e, this.endMove(), this.svg.setAttribute("data-state", e));
  }
  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(t) {
    const e = this.pack?.manifest.moves?.[t]?.duration;
    this.svg === null || typeof e != "number" || !(e > 0) || (this.endMove(), this.svg.setAttribute("data-move", t), this.moveTimer = setTimeout(() => this.endMove(), Math.min(e, is) + as));
  }
  endMove() {
    this.moveTimer !== null && clearTimeout(this.moveTimer), this.moveTimer = null, this.svg?.removeAttribute("data-move");
  }
  setModifiers(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Object.keys(t).filter((n) => t[n]).sort();
    this.svg.setAttribute("data-modifiers", e.join(" ")), (t.paused || t.reduced) && this.endMove();
    for (const [n, s] of Object.entries(ns(this.pack.manifest, t)))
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
const pt = "admin-mascot", os = 1500, ls = 3, cs = 6, us = 200, X = 4, hs = 8, ds = /* @__PURE__ */ new Set(["hide", "dnd-hour", "dnd-day", "hint", "ask", "search", "support"]);
function gt(i, t, e) {
  return Math.min(Math.max(i, t), Math.max(t, e));
}
function fs(i, t) {
  const e = document.documentElement, n = t >= e.clientHeight / 2, s = i >= e.clientWidth / 2;
  return n ? s ? "bottom-right" : "bottom-left" : s ? "top-right" : "top-left";
}
function ms(i, t) {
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
class ps extends HTMLElement {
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
  #n = new rs();
  #r = null;
  #i = null;
  #t = "bottom-right";
  #e = !1;
  #a = null;
  /** The click that ends a drag is not a press of the button, so the menu does not open on it. */
  #s = !1;
  #u = null;
  /**
   * The character often stands over a link or an image of the page, and the browser then starts its own drag of that
   * link on the first move and cancels the pointer. A press on the character must not hand the pointer over to it.
   */
  #E = (t) => t.preventDefault();
  #f = null;
  #L = null;
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #I = null;
  #q = null;
  #w = [];
  #T = !1;
  #h = null;
  #x = null;
  #M = null;
  #S = null;
  #m = null;
  #y = null;
  #d = null;
  #U = null;
  #j = null;
  #$ = null;
  #W = null;
  #O = null;
  #F = null;
  #C = null;
  #N = null;
  #P = "idle";
  #R = !1;
  #p = null;
  #g = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(t) {
    const e = this.shadowRoot;
    e.replaceChildren(), ms(e, [Le, t.pack.css]), this.setAttribute("data-testid", "mascot"), this.setCorner(t.corner), this.setAttribute("data-size", t.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("data-testid", "mascot-bubble");
    const a = document.createElement("span");
    a.setAttribute("role", "status"), a.setAttribute("aria-live", "polite"), a.setAttribute("data-testid", "mascot-bubble-notice");
    const r = document.createElement("span");
    r.setAttribute("aria-hidden", "true"), r.setAttribute("data-testid", "mascot-bubble-chatter"), s.append(a, r);
    const o = document.createElement("button");
    o.type = "button", o.className = "trigger", o.setAttribute("data-testid", "mascot-menu-button"), o.setAttribute("aria-haspopup", "menu"), o.setAttribute("aria-expanded", "false"), o.setAttribute("aria-label", t.labels.open), o.addEventListener("click", this.#l((g) => this.#B(g))), o.addEventListener("pointerdown", this.#l((g) => this.#c(g))), o.addEventListener("pointermove", this.#l((g) => this.#G(g))), o.addEventListener("pointerup", this.#l((g) => this.#A(g, !0))), o.addEventListener("pointercancel", this.#l((g) => this.#A(g, !1)));
    const l = document.createElement("div");
    l.className = "character", l.setAttribute("data-testid", "mascot-character"), o.append(l);
    const u = document.createElement("div");
    u.className = "menu", u.setAttribute("role", "menu"), u.setAttribute("data-testid", "mascot-menu"), u.hidden = !0, u.addEventListener("keydown", this.#l((g) => this.#_(g)));
    const m = this.#b(t.labels.hint, "mascot-menu-hint", "menuitem", "hint"), h = this.#b(t.labels.ask, "mascot-menu-ask", "menuitem", "ask"), f = this.#b(t.labels.search, "mascot-menu-search", "menuitem", "search"), y = this.#b(t.labels.support, "mascot-menu-support", "menuitem", "support"), c = document.createElement("div");
    c.className = "separator", c.setAttribute("role", "separator"), c.setAttribute("data-testid", "mascot-menu-separator-help");
    const k = this.#b(t.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), p = this.#b(t.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), P = this.#b(t.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), z = this.#b(t.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), C = document.createElement("a");
    C.className = "item", C.setAttribute("role", "menuitem"), C.setAttribute("data-testid", "mascot-menu-settings"), C.textContent = t.labels.settings, C.addEventListener("click", this.#l(() => this.closeMenu()));
    const _ = this.#b(t.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    u.append(m, h, f, y, c, k, p, P, z, C, _);
    const A = document.createElement("button");
    A.type = "button", A.className = "restore", A.hidden = !0, A.setAttribute("data-testid", "mascot-restore"), A.setAttribute("aria-label", t.labels.show), A.addEventListener("click", this.#l(() => this.onAction?.("show")));
    const v = document.createElement("span");
    v.className = "badge", v.setAttribute("aria-hidden", "true"), v.setAttribute("data-testid", "mascot-concern"), n.append(s, o, v, u, A), e.append(n), this.#r = n, this.#i = o, this.#f = l, this.#L = s, this.#I = a, this.#q = r, this.#h = u, this.#x = A, this.#M = k, this.#S = p, this.#m = P, this.#y = z, this.#d = C, this.#U = m, this.#j = h, this.#W = f, this.#O = y, this.#F = c, this.#n.mount(l, t.pack), this.setPrefs(t.prefs), this.setCapabilities(t.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(t.items ?? []), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
  }
  render(t, e) {
    this.#P = t;
    const n = Object.keys(e).filter((s) => e[s]).sort();
    this.setAttribute("data-modifiers", n.join(" ")), this.#K(), this.#n.setModifiers(e);
  }
  /** What is drawn: the Director's state, or the pointing while a ring stands and nothing more urgent is going on. */
  #K() {
    const t = this.#R && N[this.#P] >= hs ? "point-at" : this.#P;
    this.setAttribute("data-state", t), this.#n.play(t);
  }
  /** The worst status behind the `concern` modifier, for the colour of the badge; null takes it away. */
  setConcern(t) {
    t === null ? this.removeAttribute("data-concern") : this.setAttribute("data-concern", t);
  }
  setCorner(t) {
    this.#t = t, this.setAttribute("data-corner", t);
  }
  setSize(t) {
    this.setAttribute("data-size", t);
  }
  /** Whether the person may take the character by the pointer and drop it in another corner. */
  setDraggable(t) {
    this.#e = t, this.toggleAttribute("data-draggable", t), t || this.#V(!1);
  }
  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(t) {
    if (this.#S !== null && (this.#S.hidden = !t.quiet), this.#m !== null && (this.#m.hidden = !t.dnd), this.#y !== null && (this.#y.hidden = !t.dnd), this.#d !== null) {
      const n = t.settingsHref;
      this.#d.hidden = n === null, n === null ? this.#d.removeAttribute("href") : this.#d.href = n;
    }
    this.#U !== null && (this.#U.hidden = t.hint !== !0), this.#j !== null && (this.#j.hidden = t.ask !== !0), this.#W !== null && (this.#W.hidden = t.search !== !0);
    const e = t.support ?? null;
    this.#O !== null && (this.#O.hidden = e === null, e !== null && (this.#O.textContent = e)), this.#F !== null && (this.#F.hidden = t.hint !== !0 && t.ask !== !0 && t.search !== !0 && e === null);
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
    this.#n.look(t, e);
  }
  /** A short pose of the character; the pack skips one it does not draw. */
  move(t) {
    this.#n.move(t);
  }
  /** Puts this person's idle life out of step with everybody else's. */
  setLifeOffsets(t, e) {
    this.#n.setLifeOffsets(t, e);
  }
  /**
   * Whether a series of three clicks is counted and told to `onPoke`. With it
   * off a click only opens and closes the menu, as in the first release.
   */
  setPoke(t) {
    this.#T = t, t || (this.#w = []);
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
    n.className = "separator", n.setAttribute("role", "separator"), n.setAttribute("data-custom", ""), n.setAttribute("data-testid", "mascot-menu-separator"), e.prepend(...t.map((s) => this.#Q(s)), n);
  }
  setPrefs(t) {
    this.#M?.setAttribute("aria-checked", String(t.paused)), this.#S?.setAttribute("aria-checked", String(t.quiet)), this.toggleAttribute("data-hidden", t.hidden), this.#i !== null && (this.#i.hidden = t.hidden), this.#x !== null && (this.#x.hidden = !t.hidden), t.hidden && (this.closeMenu(), this.closeCard(), this.#v());
  }
  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(t, e = 4500, n = !1) {
    this.#L === null || this.#I === null || this.#q === null || this.hasAttribute("data-hidden") || this.#C === null && (this.#p !== null && clearTimeout(this.#p), this.#I.textContent = n ? "" : t, this.#q.textContent = n ? t : "", this.#L.toggleAttribute("data-decorative", n), this.#L.setAttribute("data-visible", ""), this.#p = setTimeout(() => this.#v(), e));
  }
  closeMenu(t = !1) {
    this.#h === null || this.#h.hidden || (this.#h.hidden = !0, this.#i?.setAttribute("aria-expanded", "false"), this.#g !== null && document.removeEventListener("pointerdown", this.#g, !0), this.#g = null, t && this.#i?.focus());
  }
  /**
   * Shows a card over the character's corner and takes the focus into it. Not a modal window: the page behind keeps
   * working, Esc closes the card and gives the focus back to the character's button.
   */
  showCard(t) {
    const e = this.#r;
    if (e === null || this.hasAttribute("data-hidden")) return;
    this.closeCard(), this.closeMenu(), this.#v();
    const n = document.createElement("div");
    n.className = "card", n.tabIndex = -1, n.setAttribute("role", "dialog"), n.setAttribute("aria-modal", "false"), n.setAttribute("aria-labelledby", "mascot-card-title"), n.setAttribute("data-testid", "mascot-card"), n.addEventListener(
      "keydown",
      this.#l((l) => {
        l.key === "Escape" && (l.preventDefault(), this.closeCard(!0));
      })
    );
    const s = document.createElement("div");
    s.id = "mascot-card-title", s.className = "card-title", s.setAttribute("data-testid", "mascot-card-title"), s.textContent = t.title, n.append(s), t.text !== void 0 && t.text !== "" && n.append(this.#k(t.text, "mascot-card-text"));
    const a = document.createElement("div");
    a.className = "card-actions";
    let r = null;
    if (t.ask !== void 0 && (n.setAttribute("data-ask", ""), r = Ce(t.ask, {
      link: (l, u, m, h) => this.#z(l, u, m, h, !1),
      safe: (l) => this.#l(l),
      // The card goes first: an action may open a card of its own, which this one must not take away.
      action: (l) => {
        this.closeCard(), this.onAction?.(l);
      }
    }), n.append(...r.nodes), a.append(r.send)), t.link !== void 0 && a.append(this.#z(t.link.href, t.link.label, "mascot-card-link", t.link.external, !1)), t.consent !== void 0) {
      const l = t.consent;
      n.append(this.#k(l.text, "mascot-support-text"));
      const u = document.createElement("ul");
      u.className = "card-details", u.setAttribute("data-testid", "mascot-support-details");
      for (const m of l.details) {
        const h = document.createElement("li");
        h.textContent = `${m.label}: ${m.value}`, u.append(h);
      }
      n.append(u), a.append(
        this.#z(l.attach.href, l.attach.label, "mascot-support-attach", l.external, !0),
        this.#z(l.plain.href, l.plain.label, "mascot-support-plain", l.external, !1)
      );
    }
    const o = document.createElement("button");
    o.type = "button", o.className = "card-close", o.setAttribute("data-testid", "mascot-card-close"), o.textContent = t.closeLabel, o.addEventListener("click", this.#l(() => this.closeCard(!0))), a.append(o), n.append(a), e.append(n), this.#C = n, this.#$ = r, r === null ? n.focus() : r.focus();
  }
  /** What the card of a question shows: the wait, the answer or the failure. Nothing when no such card is open. */
  showAsk(t) {
    this.#$?.show(t);
  }
  /** Takes the card and its ring away; `restoreFocus` gives the focus back to the character's button. */
  closeCard(t = !1) {
    const e = this.#C;
    e !== null && (this.#C = null, this.#$ = null, e.remove(), this.setRing(null), t && this.#i?.focus(), this.onCardClose?.());
  }
  /**
   * A ring around a place of the page, drawn in a layer of its own that takes no clicks, and the character points
   * while it stands. It belongs to the card: with no card there is no ring. The box is the element's, in the window's
   * coordinates; null takes the ring away.
   */
  setRing(t) {
    if (t === null || this.#C === null) {
      this.#N?.remove(), this.#N = null, this.#o(!1);
      return;
    }
    let e = this.#N;
    e === null && (e = document.createElement("div"), e.className = "point-ring", e.setAttribute("aria-hidden", "true"), e.setAttribute("data-testid", "mascot-point-ring"), this.shadowRoot?.append(e), this.#N = e), e.style.setProperty("left", `${t.left - X}px`), e.style.setProperty("top", `${t.top - X}px`), e.style.setProperty("width", `${t.width + X * 2}px`), e.style.setProperty("height", `${t.height + X * 2}px`), this.#o(!0);
  }
  #o(t) {
    this.#R !== t && (this.#R = t, this.#K());
  }
  #k(t, e) {
    const n = document.createElement("p");
    return n.className = "card-text", n.setAttribute("data-testid", e), n.textContent = t, n;
  }
  /** A link that looks like a button; the address was checked by whoever built the card. */
  #z(t, e, n, s, a) {
    const r = document.createElement("a");
    r.className = "card-link", r.href = t, r.textContent = e, r.setAttribute("data-testid", n), a && r.setAttribute("data-primary", ""), s && (r.target = "_blank", r.rel = "noopener noreferrer");
    const o = s || t.startsWith("mailto:");
    return r.addEventListener("click", this.#l(() => setTimeout(() => this.closeCard(o), 0))), r;
  }
  /** Whoever takes the element out of the page, the press and the glide end with it. */
  disconnectedCallback() {
    this.#H();
  }
  destroy() {
    this.#H(), this.closeMenu(), this.closeCard(), this.#v(), this.#n.destroy(), this.remove();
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
  #b(t, e, n, s) {
    const a = document.createElement("button");
    return a.type = "button", a.className = "item", a.setAttribute("role", n), a.setAttribute("data-testid", e), a.textContent = t, a.addEventListener(
      "click",
      this.#l(() => {
        this.onAction?.(s), ds.has(s) && this.closeMenu();
      })
    ), a;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #Q(t) {
    const e = document.createElement(t.href !== null ? "a" : "button");
    return e.className = "item", e.setAttribute("role", "menuitem"), e.setAttribute("data-custom", ""), e.setAttribute("data-testid", `mascot-menu-item-${t.id}`), e.textContent = t.label, e instanceof HTMLAnchorElement && t.href !== null ? (e.href = t.href, t.newTab && (e.target = "_blank", e.rel = "noopener noreferrer"), e.addEventListener("click", this.#l(() => this.closeMenu(t.newTab)))) : e instanceof HTMLButtonElement && (e.type = "button", e.addEventListener(
      "click",
      this.#l(() => {
        this.closeMenu(!0), this.onSelect?.(t.id);
      })
    )), e;
  }
  #X() {
    return Array.from(this.#h?.querySelectorAll(".item") ?? []).filter((t) => !t.hidden);
  }
  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #B(t) {
    if (this.#s) {
      this.#s = !1, t.preventDefault();
      return;
    }
    if (this.#T && t.detail > 0) {
      const e = Date.now();
      if (this.#w = [...this.#w.filter((n) => e - n <= os), e], this.#w.length >= ls) {
        this.#w = [], this.closeMenu(), this.onPoke?.();
        return;
      }
    }
    this.#Y();
  }
  #c(t) {
    if (!(!this.#e || !t.isPrimary || t.button !== 0 || this.#a !== null)) {
      this.#a = { pointer: t.pointerId, x: t.clientX, y: t.clientY, dragging: !1, box: null, dx: 0, dy: 0 }, document.addEventListener("dragstart", this.#E, !0);
      try {
        this.#i?.setPointerCapture(t.pointerId);
      } catch {
      }
    }
  }
  #G(t) {
    const e = this.#a;
    if (e === null || t.pointerId !== e.pointer) return;
    const n = t.clientX - e.x, s = t.clientY - e.y;
    if (!e.dragging) {
      if (Math.hypot(n, s) < cs) return;
      this.#Z(e);
    }
    const a = e.box, r = this.#r;
    if (a === null || r === null) return;
    const o = document.documentElement;
    e.dx = gt(n, -a.left, o.clientWidth - a.right), e.dy = gt(s, -a.top, o.clientHeight - a.bottom), r.style.transform = `translate(${e.dx}px, ${e.dy}px)`;
  }
  #Z(t) {
    t.dragging = !0, t.box = this.getBoundingClientRect(), this.#D(), this.closeMenu(), this.#v(), this.setAttribute("data-dragging", "");
  }
  #A(t, e) {
    this.#a === null || t.pointerId !== this.#a.pointer || this.#V(e);
  }
  /** Ends a press. A drag that was dropped goes to the nearest corner, one that was cancelled goes back to where it stood. */
  #V(t) {
    const e = this.#a;
    if (e === null) return;
    this.#a = null, document.removeEventListener("dragstart", this.#E, !0);
    try {
      this.#i?.releasePointerCapture(e.pointer);
    } catch {
    }
    const n = e.box;
    if (!e.dragging || n === null) return;
    this.removeAttribute("data-dragging"), this.#s = !0, setTimeout(() => {
      this.#s = !1;
    }, 0);
    const s = n.left + e.dx, a = n.top + e.dy, r = t ? fs(s + n.width / 2, a + n.height / 2) : this.#t;
    r !== this.#t && (this.setCorner(r), this.onMove?.(r));
    const o = this.getBoundingClientRect();
    this.#J(s - o.left, a - o.top);
  }
  #H() {
    this.#a = null, document.removeEventListener("dragstart", this.#E, !0), this.#D();
  }
  /** The character glides from where it was dropped to where its corner is. */
  #J(t, e) {
    const n = this.#r;
    if (n === null) return;
    this.#D();
    const s = (this.getAttribute("data-modifiers") ?? "").split(" ").includes("reduced");
    if (t === 0 && e === 0 || s) {
      n.style.transform = "";
      return;
    }
    n.style.transform = `translate(${t}px, ${e}px)`, n.getBoundingClientRect(), n.setAttribute("data-settling", ""), n.style.transform = "", this.#u = setTimeout(() => this.#D(), us + 50);
  }
  #D() {
    this.#u !== null && clearTimeout(this.#u), this.#u = null, this.#r?.removeAttribute("data-settling");
  }
  #Y() {
    if (this.#h !== null) {
      if (!this.#h.hidden) {
        this.closeMenu();
        return;
      }
      this.#v(), this.#h.hidden = !1, this.#i?.setAttribute("aria-expanded", "true"), this.#X()[0]?.focus(), this.#g = this.#l((t) => {
        t.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#g, !0);
    }
  }
  #_(t) {
    const e = this.#X(), n = this.shadowRoot?.activeElement, s = e.indexOf(n);
    t.key === "Escape" ? (t.preventDefault(), this.closeMenu(!0)) : t.key === "ArrowDown" ? (t.preventDefault(), e[(s + 1) % e.length]?.focus()) : t.key === "ArrowUp" ? (t.preventDefault(), e[(s - 1 + e.length) % e.length]?.focus()) : t.key === "Home" ? (t.preventDefault(), e[0]?.focus()) : t.key === "End" ? (t.preventDefault(), e[e.length - 1]?.focus()) : t.key === " " && n instanceof HTMLAnchorElement ? (t.preventDefault(), n.click()) : t.key === "Tab" && this.closeMenu();
  }
  #v() {
    this.#p !== null && clearTimeout(this.#p), this.#p = null, this.#L?.removeAttribute("data-visible");
  }
}
function gs() {
  customElements.get(pt) === void 0 && customElements.define(pt, ps);
}
const Tt = "admin-mascot:prefs:v1", Ot = "admin-mascot:welcome-at:v1", bt = { quiet: null, paused: null, hidden: null, corner: null, seen: [] };
function Y() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function et(i) {
  return typeof i == "boolean" ? i : null;
}
function bs() {
  try {
    const i = JSON.parse(Y()?.getItem(Tt) ?? "null");
    if (typeof i != "object" || i === null) return { ...bt };
    const t = i;
    return {
      quiet: et(t.quiet),
      paused: et(t.paused),
      hidden: et(t.hidden),
      corner: at(t.corner),
      seen: Array.isArray(t.seen) ? t.seen.filter((e) => typeof e == "string") : []
    };
  } catch {
    return { ...bt };
  }
}
function ys(i) {
  try {
    Y()?.setItem(Tt, JSON.stringify(i));
  } catch {
  }
}
function ks() {
  try {
    const i = Number(Y()?.getItem(Ot));
    return Number.isFinite(i) && i > 0 ? i : null;
  } catch {
    return null;
  }
}
function vs(i) {
  try {
    Y()?.setItem(Ot, String(i));
  } catch {
  }
}
function ws(i, t = !1, e = "bottom-right") {
  return {
    enabled: i.enabled !== !1,
    quiet: typeof i.quiet == "boolean" ? i.quiet : t,
    paused: i.paused === !0,
    corner: at(i.corner) ?? e,
    seen: Array.isArray(i.seen) ? i.seen.filter((n) => typeof n == "string") : []
  };
}
class xs {
  #n;
  #r;
  #i;
  #t;
  #e;
  #a;
  #s;
  #u = Promise.resolve();
  constructor(t) {
    this.#n = t.api, this.#r = t.server, this.#i = t.quietForced, this.#t = t.locked, this.#e = { ...t.local, seen: [...t.local.seen] }, this.#a = t.onChange, this.#s = t.save ?? ys;
  }
  view() {
    return {
      quiet: this.#i || (this.canQuiet ? this.#e.quiet ?? this.#r.quiet : this.#r.quiet),
      paused: this.#e.paused ?? this.#r.paused,
      hidden: this.#e.hidden ?? !this.#r.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#i && !this.#t;
  }
  /** The corner in force: the person's own drag while it stands, the server's value otherwise. A locked panel has only the administrator's. */
  get corner() {
    return this.#t ? this.#r.corner : this.#e.corner ?? this.#r.corner;
  }
  /** Whether the person may move the mascot: not when the administrator has locked the personal settings. */
  get canMove() {
    return !this.#t;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#n !== null;
  }
  isSeen(t) {
    return this.#r.seen.includes(t) || this.#e.seen.includes(t);
  }
  /**
   * The settings as the server holds them now. `saved` is true right after the person saved them on the screen: a corner
   * chosen there is newer than a drop the server once refused, so the browser lets that one go.
   */
  reload(t, e = !1) {
    e && this.#e.corner !== null && t.server.corner !== this.#r.corner && (this.#e.corner = null, this.#s(this.#e)), this.#n = t.api, this.#r = t.server, this.#i = t.quietForced, this.#t = t.locked, this.#a(this.view());
  }
  toggle(t) {
    t === "quiet" && !this.canQuiet || this.#E(t, !this.view()[t]);
  }
  setHidden(t) {
    this.#E("hidden", t);
  }
  /** Where the person dropped the mascot. Like the other choices: shown at once, kept in the browser until the server has it. */
  setCorner(t) {
    if (!(!this.canMove || t === this.corner)) {
      if (this.#e.corner = t, this.#a(this.view()), this.#n === null) {
        this.#s(this.#e);
        return;
      }
      this.#f({ corner: t }, { key: "corner", value: t });
    }
  }
  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(t) {
    this.isSeen(t) || (this.#e.seen = [...this.#e.seen, t], this.#s(this.#e), this.#n !== null && this.#f({ seen: [t] }, null));
  }
  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(t) {
    return this.#n === null ? Promise.resolve() : this.#f({ dnd_until: t }, null);
  }
  /** Resolves when every write sent so far has been answered. */
  settled() {
    return this.#u;
  }
  #E(t, e) {
    if (this.#e[t] = e, this.#a(this.view()), this.#n === null) {
      this.#s(this.#e);
      return;
    }
    const n = t === "hidden" ? { enabled: !e } : { [t]: e };
    this.#f(n, { key: t, value: e });
  }
  #f(t, e) {
    const n = this.#n;
    return this.#u = this.#u.then(async () => {
      const s = n === null ? null : await n.put(t);
      if (s === null) {
        this.#s(this.#e);
        return;
      }
      this.#r = ws(s, this.#r.quiet, this.#r.corner), e !== null && this.#e[e.key] === e.value && (this.#e[e.key] = null, this.#s(this.#e));
      const a = this.#e.seen.filter((r) => !this.#r.seen.includes(r));
      a.length !== this.#e.seen.length && (this.#e.seen = a, this.#s(this.#e)), this.#a(this.view());
    }), this.#u;
  }
}
function As(i, t, e) {
  return i.height <= 0 || i.right <= t.left || i.left >= t.right || i.top + i.height <= t.top ? 0 : Math.max(0, Math.ceil(t.bottom - (i.top - e)));
}
function Es(i, t, e) {
  return i.reduce((n, s) => Math.max(n, As(s, t, e)), 0);
}
const yt = "(prefers-reduced-motion: reduce)", Ms = 1e3, Ss = ".uid-toast-list", Cs = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', Ls = 8, qs = 120, Ts = 3600 * 1e3, kt = 60, Os = 7e3, Ns = /* @__PURE__ */ new Set([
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
function vt(i) {
  return { enabled: i.enabled, quiet: i.quiet, paused: i.paused, corner: i.corner, seen: i.seen };
}
function wt(i, t) {
  return i.api === null ? null : new se(i.api, () => t.locale);
}
function Ps() {
  const i = navigator, t = i.userAgentData?.platform ?? i.platform ?? "";
  return /mac|iphone|ipad/i.test(t) ? "⌘K" : "Ctrl+K";
}
class _s {
  #n;
  #r;
  #i;
  #t;
  #e;
  #a;
  #s = null;
  #u = null;
  #E = 0;
  #f = 0;
  #L = null;
  #I = null;
  #q = [];
  #w = null;
  #T = null;
  #h = null;
  #x = null;
  #M = null;
  #S = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #m = 0;
  #y = null;
  #d = !1;
  #U = !1;
  /** The pack in the element, or the one about to be: the built-in one until another has come. */
  #j = tt;
  /** Whether the first pack has come and the mascot has started. */
  #$ = !1;
  /** The address of the pack asked for; `undefined` before the first look at the config. A failed address is not asked again. */
  #W = void 0;
  /** Counts the choices of a pack, so that an answer that comes late for an earlier choice is dropped. */
  #O = 0;
  #F;
  #C;
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #N = !0;
  /** Counts the asks for a hint, so that an answer that comes after the person went elsewhere is dropped. */
  #P = 0;
  /** Takes the listeners of the ring off; null while no ring stands. */
  #R = null;
  #p = 0;
  /** The question to the model that is in flight; null when none is. The person's text is never kept here, only passed on. */
  #g = null;
  constructor(t, e, n, s = {}) {
    const a = s.random ?? Math.random;
    this.#n = t, this.#r = n, this.#i = e, this.#C = a, this.#F = s.loadPack ?? ((o) => ss(o)), this.#t = new ve(e.phrases, () => t.locale, a), this.#e = new xs({
      api: wt(e, t),
      server: vt(e),
      quietForced: e.quietForced,
      locked: e.locked,
      local: bs(),
      onChange: (o) => this.#o(() => this.#xt(o))()
    });
    const r = this.#e.view();
    this.#a = fe({
      now: Date.now(),
      authenticated: t.session.authenticated,
      lastWelcomeAt: ks(),
      quiet: r.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#e.isSeen("search"),
      hidden: document.hidden,
      modifiers: {
        dark: t.theme === "dark",
        disguise: t.session.impersonating || t.session.rolePreview,
        reduced: window.matchMedia(yt).matches,
        paused: r.paused || document.hidden
      }
    });
  }
  start() {
    this.#ot(), this.#z();
  }
  /**
   * Everything after the first pack is in hand: the character is drawn, the Director is fed and the listeners are
   * on. A pack from the server makes this wait for it, so that the greeting does not go to a character that is not
   * there yet.
   */
  #K() {
    this.#b(), this.#c({ type: "tick" }), this.#I = this.#n.events.onAny(
      this.#o((s, a) => {
        Ns.has(s) && this.#c({ type: "event", name: s, payload: a });
      })
    ), this.#n.page !== null && this.#c({ type: "event", name: "page:enter", payload: { kind: this.#n.page } }), this.#k(window, "online", () => this.#c({ type: "online", online: !0 })), this.#k(window, "offline", () => this.#c({ type: "online", online: !1 })), this.#k(document, "visibilitychange", () => this.#lt());
    const t = window.matchMedia(yt), e = this.#o(() => this.#c({ type: "modifier", name: "reduced", on: t.matches }));
    t.addEventListener("change", e), this.#q.push(() => t.removeEventListener("change", e));
    const n = { passive: !0, capture: !0 };
    this.#k(window, "pointermove", (s) => {
      this.#nt(), this.#At(s);
    }, n), this.#k(window, "pointerdown", () => this.#nt(), n), this.#k(window, "keydown", () => this.#nt(), n), this.#Z();
  }
  stop() {
    if (!this.#d) {
      this.#d = !0, this.#I?.(), this.#I = null, this.#P++, this.#tt(), this.#rt(), this.#T?.disconnect(), this.#T = null, this.#w = null, this.#x?.disconnect(), this.#x = null, this.#h = null, this.#M !== null && clearTimeout(this.#M), this.#M = null, cancelAnimationFrame(this.#S), this.#y !== null && clearTimeout(this.#y), this.#y = null, this.#u !== null && clearTimeout(this.#u), this.#u = null, cancelAnimationFrame(this.#f);
      for (const t of this.#q.splice(0)) t();
      this.#X();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(t, e = !1) {
    if (this.#d) return;
    e && (this.#m = 0);
    const n = qt(t);
    this.#i = n, this.#t.setBooks(n.phrases), this.#z(), this.#ot(), this.#N = e;
    try {
      this.#e.reload({ api: wt(n, this.#n), server: vt(n), quietForced: n.quietForced, locked: n.locked }, e);
    } finally {
      this.#N = !0;
    }
    const s = this.#s;
    s !== null && (this.#Q(s), s.setSize(n.size), s.setCapabilities(this.#_()), s.setItems(this.#Y()), s.setPoke(this.#D()), s.hidden = !this.#B()), this.#c({ type: "tick" });
  }
  crash(t) {
    if (this.#U) return;
    this.#U = !0;
    try {
      this.stop();
    } catch {
    }
    const e = t instanceof Error ? t.message : String(t);
    this.#n.warn(`The mascot stopped after an error: ${e}`), this.#r.crashed();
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
  #k(t, e, n, s) {
    const a = this.#o(n);
    t.addEventListener(e, a, s), this.#q.push(() => t.removeEventListener(e, a, s));
  }
  /**
   * Puts the pack the config names in place. The built-in character is there at once, as it always was. Any other
   * comes from the server: until it has, the character is not drawn, and when it cannot be had (the server says
   * no, the answer is not a pack) the built-in one is drawn instead and the console says why.
   */
  #z() {
    const t = this.#i.pack.url;
    if (t === this.#W) return;
    this.#W = t;
    const e = ++this.#O;
    if (t === null) {
      this.#l(tt);
      return;
    }
    this.#F(t).then(
      this.#o((n) => {
        e === this.#O && this.#l(n);
      }),
      this.#o((n) => {
        e === this.#O && (this.#n.warn(`The pack ${this.#i.pack.id} was not loaded, the built-in one is shown: ${n instanceof Error ? n.message : String(n)}`), this.#l(tt));
      })
    );
  }
  /** The first pack starts the mascot; a later one takes the place of the character that is drawn. */
  #l(t) {
    if (!this.#d) {
      if (this.#X(), this.#j = t, this.#t.setPack(t.manifest.phrases ?? {}), !this.#$) {
        this.#$ = !0, this.#K();
        return;
      }
      this.#b(), this.#A();
    }
  }
  #b() {
    if (this.#s !== null || this.#d) return;
    gs();
    const t = document.createElement("admin-mascot");
    t.onAction = this.#o((e) => this.#kt(e)), t.onSelect = this.#o((e) => this.#yt(e)), t.onError = (e) => this.crash(e), t.onPoke = this.#o(() => this.#c({ type: "poke" })), t.onCardClose = this.#o(() => {
      this.#tt(), this.#rt();
    }), t.onMove = this.#o((e) => this.#e.setCorner(e)), t.hidden = !this.#B(), document.body.append(t), t.mount({
      pack: this.#j,
      corner: this.#e.corner,
      size: this.#i.size,
      prefs: this.#st(),
      capabilities: this.#_(),
      items: this.#Y(),
      labels: {
        open: this.#t.get("menu.open"),
        pause: this.#t.get("menu.pause"),
        quiet: this.#t.get("menu.quiet"),
        dndHour: this.#t.get("menu.dnd-hour"),
        dndDay: this.#t.get("menu.dnd-day"),
        settings: this.#t.get("menu.settings"),
        hide: this.#t.get("menu.hide"),
        show: this.#t.get("menu.show"),
        hint: this.#t.get("menu.hint"),
        ask: this.#t.get("menu.ask"),
        search: this.#t.get("menu.search"),
        support: this.#t.get("menu.support")
      }
    }), this.#s = t, t.setLifeOffsets(this.#C() * kt, this.#C() * kt), t.setPoke(this.#D()), t.setDraggable(this.#e.canMove), t.render(this.#a.state, this.#a.modifiers), t.setConcern(st(this.#a));
  }
  /** Puts the character in the corner in force and lets it be taken from there only where the person may move it. */
  #Q(t) {
    t.setCorner(this.#e.corner), t.setDraggable(this.#e.canMove), this.#A();
  }
  #X() {
    this.#s?.destroy(), this.#s = null;
  }
  #B() {
    return this.#i.showOnLogin || this.#n.page !== null && this.#n.page !== "login";
  }
  #c(t) {
    if (this.#d) return;
    const e = this.#a, n = pe(e, t, Date.now(), this.#J());
    if (this.#a = n.state, t.type === "event" && t.name === "auth:change" && !n.state.authenticated && (this.#i = { ...this.#i, menu: { items: [], dropped: 0 }, help: Kt, api: null, screen: null }), this.#s !== null) {
      t.type === "event" && t.name === "page:enter" && (this.#s.hidden = !this.#B(), this.#at(), this.#s.setCapabilities(this.#_())), t.type === "event" && t.name === "auth:change" && (this.#at(), this.#s.setItems(this.#Y()), this.#s.setCapabilities(this.#_())), (n.state.state !== e.state || !Rs(n.state, e)) && this.#s.render(n.state.state, n.state.modifiers);
      const s = st(n.state);
      s !== st(e) && this.#s.setConcern(s);
    }
    t.type === "event" && t.name === "toast" && this.#G();
    for (const s of n.effects) this.#V(s);
    this.#u !== null && clearTimeout(this.#u), this.#u = null, n.wakeAt !== null && (this.#u = setTimeout(
      this.#o(() => this.#c({ type: "tick" })),
      Math.max(0, n.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #G() {
    if (typeof ResizeObserver > "u") return;
    const t = document.querySelector(Ss);
    t === null || t === this.#w || (this.#T?.disconnect(), this.#w = t, this.#T = new ResizeObserver(this.#o(() => this.#A())), this.#T.observe(t), this.#A());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #Z() {
    if (typeof MutationObserver > "u") return;
    const t = this.#o(() => {
      this.#M = null;
      const a = document.querySelector(Cs);
      a !== this.#h && (this.#x?.disconnect(), this.#x = null, this.#h = a, a !== null && typeof ResizeObserver < "u" && (this.#x = new ResizeObserver(this.#o(() => this.#A())), this.#x.observe(a))), this.#A();
    }), e = () => {
      this.#M === null && (this.#M = setTimeout(t, qs));
    }, n = new MutationObserver(this.#o(e));
    n.observe(document.body, { childList: !0, subtree: !0 }), this.#q.push(() => n.disconnect());
    const s = () => {
      this.#h === null || this.#S !== 0 || (this.#S = requestAnimationFrame(this.#o(() => {
        this.#S = 0, this.#A();
      })));
    };
    this.#k(window, "scroll", s, { passive: !0, capture: !0 }), this.#k(window, "resize", s, { passive: !0 }), e();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #A() {
    const t = this.#s;
    if (t === null) return;
    const e = t.naturalBox(), n = [];
    for (const s of [this.#w, this.#h]) {
      if (s === null || !s.isConnected) continue;
      const a = s.getBoundingClientRect();
      n.push({ left: a.left, right: a.right, top: a.top, height: a.height });
    }
    t.setLift(e === null ? 0 : Es(n, e, Ls));
  }
  #V(t) {
    if (t.type === "persist") {
      vs(t.lastWelcomeAt);
      return;
    }
    if (t.type === "seen") {
      this.#e.markSeen(t.hint);
      return;
    }
    if (t.type === "move") {
      this.#s?.move(t.move);
      return;
    }
    if (t.type === "lens") {
      this.#s?.say(ue(this.#t, this.#n.locale, t.ms, t.timing), Os, !0);
      return;
    }
    const e = (this.#n.user?.name ?? "").trim().split(/\s+/)[0] ?? "", n = this.#t.get(t.phrase, { name: e, key: Ps() }, this.#H() !== "plain");
    this.#s?.say(n, void 0, t.phrase.startsWith("grumble."));
  }
  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #H() {
    const t = this.#i.director.profile;
    return t === "lively" && !this.#t.native("grumble.wait") ? "calm" : t;
  }
  #J() {
    return { ...this.#i.director, profile: this.#H() };
  }
  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #D() {
    return this.#H() === "lively" && !this.#i.director.disabled.includes("poke");
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #Y() {
    return this.#a.authenticated ? jt(this.#i.menu.items, this.#n.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #_() {
    const t = this.#a.authenticated && this.#e.remote, e = this.#i.screen, n = t && e !== null ? q(`${this.#n.base}/screens/${e}`, location.href) : null, s = this.#i.help, a = this.#a.authenticated;
    return {
      quiet: this.#e.canQuiet,
      dnd: t,
      settingsHref: n,
      hint: this.#it(),
      ask: a && s.ask && s.api !== null,
      // The core before 1.86 has no `ctx.search`: there is nothing to open, so the item is not offered.
      search: a && s.search && this.#n.search !== void 0,
      support: a && s.support !== null ? te(s.support, this.#n.locale, this.#t.get("menu.support")) : null
    };
  }
  /** The key of the screen the person is on, from the address of the page. */
  #v() {
    return Gt(location.pathname, this.#n.base);
  }
  #it() {
    const t = this.#v();
    return this.#a.authenticated && this.#i.help.api !== null && t !== null && this.#i.help.keys.includes(t);
  }
  /** The text of a hint is asked for only now, by the person's choice: the wiki changes between loads and the server checks the access each time. */
  #ct() {
    const t = this.#i.help.api, e = this.#v();
    if (t === null || e === null || !this.#it()) return;
    const n = ++this.#P;
    Zt(t, e, this.#n.locale).then(
      this.#o((s) => {
        n === this.#P && !this.#d && this.#ut(s);
      })
    );
  }
  /** A hint that cannot be had (gone, closed, the network) is told as no hint: the card never says which. */
  #ut(t) {
    const e = this.#s;
    if (e === null) return;
    const n = t?.url ?? null;
    e.showCard({
      title: t?.title ?? this.#t.get("menu.hint"),
      text: t?.text ?? this.#t.get("help.none"),
      ...n === null ? {} : { link: { href: n, label: this.#t.get("help.more"), external: Mt(n) } },
      closeLabel: this.#t.get("help.close")
    });
    const s = t?.point ?? null;
    s !== null && this.#ht(s);
  }
  /** The ring follows the element while the card is open: it goes when the element is out of sight and comes back with it. */
  #ht(t) {
    this.#tt();
    const e = ot(t);
    if (e === null) return;
    this.#s?.setRing(e);
    const n = this.#o(() => {
      this.#p === 0 && (this.#p = requestAnimationFrame(
        this.#o(() => {
          this.#p = 0, this.#s?.setRing(ot(t));
        })
      ));
    }), s = { passive: !0, capture: !0 };
    window.addEventListener("scroll", n, s), window.addEventListener("resize", n, s), this.#R = () => {
      window.removeEventListener("scroll", n, s), window.removeEventListener("resize", n, s), cancelAnimationFrame(this.#p), this.#p = 0;
    };
  }
  #tt() {
    this.#R?.(), this.#R = null;
  }
  #at() {
    this.#P++, this.#s?.closeCard();
  }
  #dt() {
    return {
      screen: this.#t.get("help.screen"),
      language: this.#t.get("help.language"),
      version: this.#t.get("help.version"),
      subject: this.#t.get("help.subject")
    };
  }
  /** The window of the consent: it lists what can go along before the person chooses, and nothing goes to a server of the package. */
  #ft() {
    const t = this.#i.help.support;
    if (t === null || !this.#a.authenticated) return;
    const e = this.#dt(), n = { screen: this.#v(), locale: this.#n.locale, version: this.#i.help.version }, s = Jt(t, n, e);
    s !== null && this.#s?.showCard({
      title: this.#t.get("help.support-title"),
      consent: {
        text: this.#t.get("help.support-text"),
        details: St(n, e),
        attach: { href: s.attach, label: this.#t.get("help.attach") },
        plain: { href: s.plain, label: this.#t.get("help.plain") },
        external: s.external
      },
      closeLabel: this.#t.get("help.close")
    });
  }
  /** The card of a question: a field to type in. Nothing is asked until the person sends it. */
  #mt() {
    const t = this.#i.help;
    !this.#a.authenticated || !t.ask || t.api === null || this.#s?.showCard({
      title: this.#t.get("ask.title"),
      ask: {
        label: this.#t.get("ask.label"),
        placeholder: this.#t.get("ask.placeholder"),
        send: this.#t.get("ask.send"),
        privacy: this.#t.get("ask.privacy"),
        onSend: (e) => this.#pt(e)
      },
      closeLabel: this.#t.get("help.close")
    });
  }
  /**
   * One question at a time. The Director is told that the mascot is waiting, so that the character thinks with the
   * person and the lens keeps quiet about the mascot's own request. The text is passed to the call and kept nowhere.
   */
  #pt(t) {
    const e = this.#i.help.api;
    if (e === null || this.#g !== null || !this.#a.authenticated || !this.#i.help.ask) return;
    const n = new AbortController();
    this.#g = n, this.#c({ type: "asking", on: !0 }), this.#s?.showAsk({ kind: "busy", text: this.#t.get("ask.sending") }), le(e, t, this.#v(), this.#n.locale, n.signal).then(
      this.#o((s) => {
        this.#g === n && (this.#g = null, this.#c({ type: "asking", on: !1 }), this.#s?.showAsk(this.#gt(s)));
      })
    );
  }
  #gt(t) {
    if (t.kind === "answer")
      return {
        kind: "answer",
        text: t.answer,
        note: this.#t.get("ask.note"),
        sourcesLabel: this.#t.get("ask.sources"),
        sources: t.sources
      };
    const e = this.#_(), n = [];
    t.kind !== "limit" && (e.search === !0 && n.push({ id: "search", label: this.#t.get("menu.search") }), e.support != null && n.push({ id: "support", label: e.support }));
    const s = t.kind === "none" ? "ask.none" : t.kind === "limit" ? "ask.limit" : "ask.unavailable";
    return { kind: "failure", text: this.#t.get(s), actions: n };
  }
  /** Takes the question back: nothing waits for its answer any more. */
  #rt() {
    const t = this.#g;
    t !== null && (this.#g = null, t.abort(), this.#c({ type: "asking", on: !1 }));
  }
  /** The panel's own search opens; what is typed there is not known to the mascot (ADR-004). */
  #bt() {
    this.#a.authenticated && this.#i.help.search && this.#n.search?.open();
  }
  #ot() {
    this.#i.menu.dropped > 0 && this.#n.warn(`${this.#i.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #yt(t) {
    window.dispatchEvent(new CustomEvent(Rt, { detail: { id: t } }));
  }
  #kt(t) {
    t === "pause" ? this.#e.toggle("paused") : t === "quiet" ? this.#e.toggle("quiet") : t === "hide" ? this.#e.setHidden(!0) : t === "show" ? this.#vt() : t === "hint" ? this.#ct() : t === "ask" ? this.#mt() : t === "search" ? this.#bt() : t === "support" ? this.#ft() : this.#wt(t === "dnd-hour" ? Date.now() + Ts : Is());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #vt() {
    this.#m > 0 && (this.#m = 0, this.#e.suspendUntil(null), this.#et()), this.#e.view().hidden && this.#e.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #wt(t) {
    this.#e.suspendUntil(t), this.#m = t, this.#et();
  }
  #et() {
    this.#y !== null && clearTimeout(this.#y), this.#y = null;
    const t = this.#m - Date.now();
    t > 0 ? this.#y = setTimeout(
      this.#o(() => {
        this.#m = 0, this.#et();
      }),
      t
    ) : this.#m = 0, this.#s?.setPrefs(this.#st());
  }
  #st(t = this.#e.view()) {
    return this.#m > 0 ? { ...t, hidden: !0 } : t;
  }
  #xt(t) {
    this.#d || (this.#s?.setPrefs(this.#st(t)), this.#s?.setCapabilities(this.#_()), this.#s !== null && this.#Q(this.#s), this.#c({ type: "quiet", on: t.quiet, announce: this.#N && this.#e.canQuiet }), this.#lt());
  }
  #lt() {
    this.#c({ type: "hidden", on: document.hidden }), this.#c({ type: "modifier", name: "paused", on: this.#e.view().paused || document.hidden });
  }
  #nt() {
    const t = Date.now();
    t - this.#E < Ms || (this.#E = t, this.#c({ type: "activity" }));
  }
  #At(t) {
    this.#L = { x: t.clientX, y: t.clientY }, !(this.#f !== 0 || this.#a.modifiers.reduced) && (this.#f = requestAnimationFrame(
      this.#o(() => {
        this.#f = 0;
        const e = this.#L, n = this.#s?.center() ?? null;
        if (e === null || n === null) return;
        const s = e.x - n.x, a = e.y - n.y, r = Math.hypot(s, a);
        if (r < 1) return this.#s?.look(0, 0);
        const o = Math.min(1, r / 160);
        this.#s?.look(s / r * o, a / r * o);
      })
    ));
  }
}
function Is() {
  const i = /* @__PURE__ */ new Date();
  return i.setHours(24, 0, 0, 0), i.getTime();
}
function st(i) {
  return i.modifiers.concern ? me(i) : null;
}
function Rs(i, t) {
  return Object.keys(i.modifiers).every((n) => i.modifiers[n] === t.modifiers[n]);
}
function zs(i, t, e, n = {}) {
  const s = new _s(i, qt(t), e, n);
  try {
    s.start();
  } catch (a) {
    s.crash(a);
  }
  return { stop: () => s.stop(), apply: (a, r) => s.apply(a, r) };
}
export {
  zs as start
};
