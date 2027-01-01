const Ht = "admin-mascot:select", Wt = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
function et(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
const Xt = /[\s\\\x00-\x1f\x7f]/;
function R(i, t) {
  if (i === "" || Xt.test(i) || i.startsWith("//")) return null;
  try {
    const e = new URL(i, t);
    if (e.protocol !== "http:" && e.protocol !== "https:" || i.startsWith("/") && e.origin !== new URL(t).origin) return null;
  } catch {
    return null;
  }
  return i.startsWith("/") || /^https?:\/\//i.test(i) ? i : null;
}
function X(i, t = location.href) {
  return typeof i != "string" || !i.startsWith("/") ? null : R(i, t);
}
function Yt(i, t) {
  const e = et(i), n = Array.isArray(e.items) ? e.items : [], s = [], a = /* @__PURE__ */ new Set();
  for (const o of n) {
    const l = et(o), u = l.id;
    if (typeof u != "string" || !Wt.test(u) || a.has(u)) continue;
    const p = {};
    for (const [h, f] of Object.entries(et(l.label)))
      typeof f == "string" && f.trim() !== "" && (p[h] = f);
    if (Object.keys(p).length !== 0) {
      if (l.kind === "link") {
        const h = typeof l.url == "string" ? R(l.url, t) : null;
        if (h === null) continue;
        s.push({ id: u, labels: p, kind: "link", url: h, newTab: l.new_tab === !0 });
      } else if (l.kind === "event")
        s.push({ id: u, labels: p, kind: "event", url: null, newTab: !1 });
      else
        continue;
      a.add(u);
    }
  }
  const r = e.dropped;
  return { items: s, dropped: typeof r == "number" && Number.isInteger(r) && r > 0 ? r : 0 };
}
function qt(i, t, e) {
  const n = t.split(/[-_]/)[0] ?? t;
  return i[t] ?? i[n] ?? i.en ?? Object.values(i)[0] ?? e;
}
function Bt(i, t) {
  return i.map((e) => ({
    id: e.id,
    label: qt(e.labels, t, e.id),
    kind: e.kind,
    href: e.url,
    newTab: e.newTab
  }));
}
const Nt = /^(?:dashboard|(?:r|screens|settings)\/[A-Za-z0-9][A-Za-z0-9_.-]{0,62})$/, Ot = /^[a-z0-9][a-z0-9_.:-]{0,63}$/, Kt = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,}$/, Qt = /^[A-Za-z0-9._+-]{1,40}$/, Vt = 200, Gt = 80, Zt = 280, Jt = 80, te = /\{(screen|locale|version)\}/g, ee = { api: null, keys: [], search: !1, ask: !1, support: null, version: null };
function B(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function se(i, t) {
  const e = B(i), n = e.target;
  if (typeof n != "string") return null;
  if (e.type === "link") {
    if (!/^https?:\/\//i.test(n) || R(n, t) === null) return null;
  } else if (e.type !== "mail" || !Kt.test(n))
    return null;
  const s = {};
  for (const [a, r] of Object.entries(B(e.label)))
    typeof r == "string" && r.trim() !== "" && (s[a] = r.trim().slice(0, Jt));
  return { type: e.type, target: n, labels: s };
}
function ne(i, t) {
  const e = B(i), n = Array.isArray(e.keys) ? [...new Set(e.keys.filter((a) => typeof a == "string" && Nt.test(a)))].slice(0, Vt) : [], s = e.version;
  return {
    api: X(e.api, t),
    keys: n,
    search: e.search === !0,
    ask: e.ask === !0,
    support: se(e.support, t),
    version: typeof s == "string" && Qt.test(s) ? s : null
  };
}
function ie(i, t) {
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
  return Nt.test(l) ? l : null;
}
function Z(i, t) {
  return i.length > t ? `${i.slice(0, t - 1).trimEnd()}…` : i;
}
async function ae(i, t, e) {
  try {
    const n = await fetch(`${i}/hint?key=${encodeURIComponent(t)}`, {
      credentials: "same-origin",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", "X-Admin-Locale": e }
    });
    if (!n.ok) return null;
    const s = B(B(await n.json()).payload), a = typeof s.title == "string" ? s.title.trim() : "";
    if (a === "") return null;
    const r = typeof s.text == "string" ? s.text.trim() : "", o = typeof s.url == "string" ? R(s.url, location.href) : null, l = typeof s.point == "string" && Ot.test(s.point) ? s.point : null;
    return { title: Z(a, Gt), text: Z(r, Zt), url: o, point: l };
  } catch {
    return null;
  }
}
function Rt(i) {
  try {
    return new URL(i, location.href).origin !== location.origin;
  } catch {
    return !0;
  }
}
function ft(i) {
  if (!Ot.test(i)) return null;
  for (const t of Array.from(document.querySelectorAll(`[data-testid="${i}"]`))) {
    const e = t.getBoundingClientRect();
    if (!(e.width <= 0 || e.height <= 0) && getComputedStyle(t).visibility !== "hidden" && !(e.bottom <= 0 || e.right <= 0 || e.top >= window.innerHeight || e.left >= window.innerWidth))
      return { left: e.left, top: e.top, width: e.width, height: e.height };
  }
  return null;
}
function Pt(i, t) {
  const e = [];
  return i.screen !== null && e.push({ label: t.screen, value: i.screen }), e.push({ label: t.language, value: i.locale }), i.version !== null && e.push({ label: t.version, value: i.version }), e;
}
function re(i, t, e, n = location.href) {
  if (i.type === "mail") {
    const o = `mailto:${i.target}?subject=${encodeURIComponent(e.subject)}`, l = Pt(t, e).map((u) => `${u.label}: ${u.value}`).join(`\r
`);
    return { attach: `${o}&body=${encodeURIComponent(l)}`, plain: o, external: !1 };
  }
  const s = (o) => i.target.replace(te, (l, u) => encodeURIComponent(o[u] ?? "")), a = s({ screen: t.screen ?? "", locale: t.locale, version: t.version ?? "" }), r = s({});
  return R(a, n) === null || R(r, n) === null ? null : { attach: a, plain: r, external: !0 };
}
function oe(i, t, e) {
  return qt(i.labels, t, e);
}
function le(i) {
  for (const t of document.cookie.split("; ")) {
    const e = t.indexOf("=");
    if (e > 0 && t.slice(0, e) === i) return t.slice(e + 1);
  }
  return null;
}
function ut() {
  const i = le("XSRF-TOKEN");
  if (i !== null)
    try {
      return { "X-XSRF-TOKEN": decodeURIComponent(i) };
    } catch {
      return {};
    }
  const t = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
  return t ? { "X-CSRF-TOKEN": t } : {};
}
class ce {
  constructor(t, e) {
    this.base = t, this.locale = e;
  }
  base;
  locale;
  get() {
    return this.#s("GET", "show");
  }
  put(t) {
    return this.#s("PUT", "update", t);
  }
  async #s(t, e, n) {
    try {
      const s = await fetch(`${this.base}/${e}`, {
        method: t,
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Admin-Locale": this.locale(),
          ...n === void 0 ? {} : { "Content-Type": "application/json", ...ut() }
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
const mt = 3, ue = 500, he = 2e3, de = 120, fe = 6;
function ct(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function me(i) {
  if (!Array.isArray(i)) return [];
  const t = [];
  for (const e of i) {
    const n = ct(e), s = typeof n.title == "string" ? n.title.trim() : "";
    if (s === "") continue;
    const a = typeof n.url == "string" ? R(n.url, location.href) : null;
    if (t.push({ title: Z(s, de), href: a, external: a !== null && Rt(a) }), t.length >= fe) break;
  }
  return t;
}
async function pe(i, t, e, n, s) {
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
        ...ut()
      },
      body: JSON.stringify(e === null ? { question: t } : { question: t, key: e })
    });
    if (a.status === 429) return { kind: "limit" };
    if (!a.ok) return { kind: "unavailable" };
    const r = ct(ct(await a.json()).payload), o = typeof r.answer == "string" ? r.answer.trim() : "";
    return o !== "" ? { kind: "answer", answer: Z(o, he), sources: me(r.sources) } : r.reason === "no_sources" ? { kind: "none" } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
function Q(i) {
  return typeof i == "number" && Number.isFinite(i) && i >= 0 ? i : null;
}
function ge(i) {
  if (typeof i != "object" || i === null || Array.isArray(i)) return null;
  const t = i, e = Q(t.total);
  if (e === null) return null;
  const n = { total: e }, s = Q(t.db);
  if (s !== null) {
    n.db = s;
    const r = Q(t.dbCount);
    r !== null && Number.isInteger(r) && (n.dbCount = r);
  }
  const a = Q(t.http);
  return a !== null && (n.http = a), n;
}
function pt(i, t) {
  const e = { minimumFractionDigits: t, maximumFractionDigits: t };
  try {
    return new Intl.NumberFormat(i, e);
  } catch {
    return new Intl.NumberFormat("en", e);
  }
}
function ye(i, t, e, n) {
  const s = pt(t, 1), a = pt(t, 0), r = (u) => u < 1e3 ? i.get("lens.millis", { n: a.format(u) }) : i.get("lens.seconds", { n: s.format(u / 1e3) }), o = [];
  n.db !== void 0 && o.push(
    n.dbCount === void 0 ? i.get("lens.db", { time: r(n.db) }) : i.get("lens.db-count", { time: r(n.db), count: a.format(n.dbCount) })
  ), n.http !== void 0 && n.http > 0 && o.push(i.get("lens.http", { time: r(n.http) }));
  const l = { total: r(e), server: r(n.total) };
  return o.length === 0 ? i.get("lens.short", l) : i.get("lens.line", { ...l, parts: o.join(/^zh(?:[-_]|$)/i.test(t) ? "，" : ", ") });
}
const be = ["plain", "calm", "lively"], j = /* @__PURE__ */ new Set(["privacy", "danger", "offline", "error", "blocked", "lost"]), I = {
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
}, ke = {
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
}, Y = {
  profile: "plain",
  character: ke,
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
function ve(i) {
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
function we(i) {
  let t = null;
  for (const e of i.concern.values()) {
    if (e === "error") return "error";
    t = "warning";
  }
  return t;
}
const gt = -1;
function q(i, t) {
  return i.name === t ? i.payload : null;
}
function xe(i, t, e, n = Y) {
  const s = {
    ...i,
    modifiers: { ...i.modifiers },
    requests: { ...i.requests },
    cooldownUntil: { ...i.cooldownUntil },
    concern: new Map(i.concern)
  }, a = [];
  let r = null, o = !1, l = !1, u = !1, p = !1, h = !1, f = null, g = !1;
  s.moment !== null && e >= s.moment.until && (s.moment = null);
  const c = (d) => n.disabled.includes(d), y = (d) => s.quiet || e < s.cooldownUntil.speak ? !1 : (s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "speak", phrase: d }), !0), w = (d) => s.moment !== null && I[s.moment.kind] < I[d] ? !1 : (s.moment = { kind: d, until: e + n.momentMs[d] }, !0);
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
      s.asking = t.on, t.on ? s.requests[gt] = { at: e, background: !1 } : (delete s.requests[gt], Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1, s.longWaitLine = !1));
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
      const d = q(t, "page:enter");
      if (d !== null && (d.kind === "forbidden" && !c("blocked") && w("blocked"), d.kind === "notFound" && !c("lost") && w("lost"), s.authenticated && d.kind !== "login" && !s.hintSeen && !s.hintPlanned && (s.hintPlanned = !0, s.hintAt = e + n.hintDelayMs), s.authenticated && !s.greeted && d.kind !== "login" && (s.greeted = !0, (s.lastWelcomeAt === null || e - s.lastWelcomeAt >= n.welcomeEveryMs) && !c("welcome") && w("welcome")))) {
        s.lastWelcomeAt = e, a.push({ type: "persist", lastWelcomeAt: e });
        const K = m();
        K === null ? y("welcome") : y(K) && !s.modifiers.paused && !s.modifiers.reduced && a.push({ type: "move", move: "nod" });
      }
      const z = q(t, "request:start");
      z !== null && (s.requests[z.id] = { at: e, background: z.background });
      const C = q(t, "request:end");
      if (C !== null) {
        const _ = s.requests[C.id];
        delete s.requests[C.id];
        const K = s.longWaitLine;
        if (Object.keys(s.requests).length === 0 && (s.longWaitSpoken = !1, s.longWaitLine = !1), C.ok) {
          if (s.networkDown = !1, u = _?.background !== !0, _ !== void 0 && !_.background && C.ms >= n.lensMs) {
            const tt = ge(C.timing);
            tt !== null && tt.total <= C.ms && (f = { ms: C.ms, timing: tt }, g = K);
          }
        } else C.error === "network" ? s.networkDown = !0 : C.error === "server" && _?.background !== !0 && v();
      }
      const P = q(t, "toast");
      P?.level === "success" && x(), P?.level === "error" && v();
      const L = q(t, "notifications:change");
      L !== null && L.added > 0 && !s.hidden && !c("notifications") && (L.level === "success" && x(), L.level === "error" && v(!1), L.level === "warning" && (p = !0));
      const E = q(t, "status:change");
      if (E !== null && typeof E.key == "string") {
        const _ = s.concern.get(E.key);
        E.status === "warning" || E.status === "error" ? (s.concern.set(E.key, E.status), E.status === "error" && _ !== "error" && (h = !0)) : s.concern.delete(E.key);
      }
      q(t, "confirm:open")?.destructive === !0 && !s.danger && !c("danger") && (s.danger = !0, y("danger")), t.name === "confirm:close" && (s.danger = !1), t.name === "reveal:open" && (s.reveal = !0), t.name === "reveal:close" && (s.reveal = !1);
      const k = q(t, "field:focus");
      k !== null && (s.field = k.sensitive), t.name === "field:blur" && (s.field = !1), t.name === "search:open" && (s.search = !0), t.name === "search:close" && (s.search = !1), q(t, "search:results")?.empty === !0 && s.search && !c("shrug") && w("shrug");
      const T = q(t, "auth:change");
      T !== null && (s.authenticated = T.authenticated, T.authenticated || (s.greeted = !1, s.concern.clear()), s.modifiers.disguise = T.impersonating || T.rolePreview);
      const dt = q(t, "theme:change");
      dt !== null && (s.modifiers.dark = dt.theme === "dark");
      break;
    }
  }
  function m() {
    const d = n.season;
    return d === null || !d.today || n.profile !== "lively" || c("seasons") || s.hidden || j.has(i.state) || e < s.silentUntil ? null : `season.${d.id}.greeting`;
  }
  function v(d = !0) {
    c("error") || e < s.cooldownUntil.error || (s.cooldownUntil.error = e + n.cooldownMs.error, w("error") && d && y("error"));
  }
  function x() {
    c("success") || e < s.cooldownUntil.success || (s.cooldownUntil.success = e + n.cooldownMs.success, w("success"));
  }
  s.modifiers.concern = s.concern.size > 0 && !c("concern");
  const N = e - s.lastActivityAt >= n.sleepMs, D = Ae(s), S = D === null ? 0 : e - D;
  let A = N ? "sleep" : "idle";
  const b = (d) => {
    I[d] < I[A] && (A = d);
  };
  return (s.field || s.reveal) && !c("privacy") && b("privacy"), s.danger && b("danger"), (s.browserOffline || s.networkDown) && !c("offline") && b("offline"), S >= n.longWaitMs && !c("long-wait") ? b("long-wait") : S >= n.thinkingMs && !c("thinking") && b("thinking"), s.search && !c("search") && b("search"), s.moment !== null && I[s.moment.kind] <= I[A] && (A = s.moment.kind), s.state = A, S >= n.longWaitMs && !s.longWaitSpoken && (s.longWaitSpoken = !0, c("long-wait") || (s.longWaitLine = y("long-wait"))), Ft(), jt(), Ut(), s.hintAt !== null && e >= s.hintAt && (s.hintAt = null, !s.quiet && !c("search") && (A === "idle" || A === "sleep") && (s.hintSeen = !0, s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "speak", phrase: "hint.search" }, { type: "seen", hint: "search" }))), { state: s, effects: a, wakeAt: Ee(s, e, n, D) };
  function jt() {
    !n.signalPhrases || s.hidden || j.has(A) || e < s.silentUntil || (p && y("notification"), h && !c("concern") && e >= s.concernLineNextAt && y("concern") && (s.concernLineNextAt = e + n.concernEveryMs));
  }
  function Ut() {
    f === null || !n.lens || c("lens") || !s.authenticated || s.asking || s.quiet || s.hidden || s.modifiers.paused || j.has(A) || e < s.silentUntil || e < s.lensNextAt || e < s.cooldownUntil.speak && !g || (s.lensNextAt = e + n.lensEveryMs, s.cooldownUntil.speak = e + n.cooldownMs.speak, a.push({ type: "lens", ms: f.ms, timing: f.timing }));
  }
  function Ft() {
    const d = n.character, z = j.has(A);
    (z || j.has(i.state)) && (s.silentUntil = e + d.silenceAfterMs);
    const C = !z && e >= s.silentUntil && !s.hidden, P = n.profile !== "plain" && C && !s.modifiers.paused && !s.modifiers.reduced, L = n.profile === "lively" && C;
    s.modifiers.life = P && !c("life");
    const E = (k) => {
      P && a.push({ type: "move", move: k });
    }, $ = (k, O, T = !1) => {
      if (s.lines >= d.maxLines || s.quiet && !T) return !1;
      if (O) {
        if (e < s.cooldownUntil.speak) return !1;
        s.cooldownUntil.speak = e + n.cooldownMs.speak;
      }
      return s.lines += 1, a.push({ type: "speak", phrase: k }), !0;
    };
    if (P && !c("life") && !s.yawned && A === "idle") {
      const k = s.lastActivityAt + n.sleepMs;
      e >= k - d.yawnLeadMs && e < k && (s.yawned = !0, E("yawn"));
    }
    if (r !== null) {
      P && !c("life") && E("stretch");
      const k = r >= d.wakeAfterMs && e >= s.wakeNextAt;
      L && !c("grumble") && k && $("grumble.wake", !0) && (s.wakeNextAt = e + d.wakeEveryMs);
    }
    if (D === null)
      u && s.waitLines > 0 && L && !c("grumble") && $("grumble.relief", !0), s.waitLines > 0 && (s.waitCooldownUntil = e + d.waitCooldownMs), s.waitStep = 0, s.waitLines = 0;
    else if (L && !c("grumble")) {
      const k = (O, T) => {
        e >= s.waitCooldownUntil && $(O, !0) && (s.waitLines += 1, E(T));
      };
      s.waitStep < 2 && S >= d.waitStepsMs[1] ? (s.waitStep = 2, k("grumble.wait-long", "huff")) : s.waitStep < 1 && S >= d.waitStepsMs[0] && (s.waitStep = 1, k("grumble.wait", "squint"));
    }
    if (o && L && !c("poke") && e >= s.pokeQuietUntil) {
      const k = s.pokeStep > 0 && e - s.pokeAt <= d.pokeStepMs ? Math.min(3, s.pokeStep + 1) : 1, O = c("seasons") ? null : n.season, T = O === null ? `grumble.poke.${k}` : `season.${O.id}.poke`;
      $(T, !1) && (s.pokeAt = e, s.pokeStep = k, k === 3 && (s.pokeStep = 0, s.pokeQuietUntil = e + d.pokeQuietMs), E(O === null ? "huff" : "nod"));
    }
    l && L && !c("grumble") && e >= s.quietLineNextAt && $("grumble.quiet", !1, !0) && (s.quietLineNextAt = e + d.quietEveryMs, E("nod"));
  }
}
function Ae(i) {
  let t = null;
  for (const e of Object.values(i.requests))
    e.background || (t === null || e.at < t) && (t = e.at);
  return t;
}
function Ee(i, t, e, n) {
  const s = [];
  i.moment !== null && s.push(i.moment.until), n !== null && s.push(n + e.thinkingMs, n + e.longWaitMs), s.push(i.lastActivityAt + e.sleepMs), i.hintAt !== null && s.push(i.hintAt), e.profile !== "plain" && (i.yawned || s.push(i.lastActivityAt + e.sleepMs - e.character.yawnLeadMs), s.push(i.silentUntil)), e.profile === "lively" && n !== null && s.push(n + e.character.waitStepsMs[0], n + e.character.waitStepsMs[1]);
  const a = s.filter((r) => r > t);
  return a.length === 0 ? null : Math.min(...a);
}
const Me = {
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
  "menu.notes": "Notes",
  "menu.notes-unavailable": "Notes are not available right now",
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
function _t(i) {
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
function Se(i) {
  return typeof i == "string" ? [i] : i;
}
class Ce {
  constructor(t, e, n = Math.random) {
    this.books = t, this.locale = e, this.random = n;
  }
  books;
  locale;
  random;
  #s = /* @__PURE__ */ new Map();
  /** What the pack in use says in its own voice: in each language it has, it comes before the package's own (I18-04). */
  #o = {};
  /** A newer set of books (the panel read the config again); what was said last is kept. */
  setBooks(t) {
    this.books = t;
  }
  /** The phrases of the pack now shown; an empty set when the pack has none. */
  setPack(t) {
    this.#o = t;
  }
  /**
   * Whether the book of the panel's own language has this phrase: the English
   * one that stands in for a missing translation does not count. The remarks of
   * the character show only in a language that has them (CHR-09).
   */
  native(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e;
    return [e, n].some((s) => this.#o[s]?.[t] !== void 0 || this.books[s]?.[t] !== void 0);
  }
  /** `vary` false always gives the first variant: the plain profile speaks as the first release did. */
  get(t, e = {}, n = !0) {
    const s = Se(this.#i(t)), a = n ? this.#t(t, s.length) : 0;
    return (s[a] ?? s[0] ?? "").replace(/:([a-z]+)/g, (o, l) => e[l] ?? o);
  }
  #i(t) {
    const e = this.locale(), n = e.split(/[-_]/)[0] ?? e, s = (a) => this.#o[a]?.[t] ?? this.books[a]?.[t];
    return s(e) ?? s(n) ?? s("en") ?? Me[t];
  }
  #t(t, e) {
    if (e <= 1) return 0;
    const n = this.#s.get(t), s = n !== void 0 && n < e, a = s ? e - 1 : e;
    let r = Math.min(a - 1, Math.max(0, Math.floor(this.random() * a)));
    return s && r >= n && (r += 1), this.#s.set(t, r), r;
  }
}
const Le = [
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
  "seasons",
  "notes"
], Te = ["search"];
function yt(i, t) {
  return Array.isArray(t) ? i.filter((e) => t.includes(e)) : [];
}
const st = "ball", qe = ["bottom-right", "bottom-left", "top-right", "top-left"], Ne = ["s", "m", "l"], Oe = /^[a-z0-9][a-z0-9_-]{0,63}$/, Re = /^[a-z0-9][a-z0-9-]{1,31}$/, Pe = /^[a-z0-9][a-z0-9-]{0,31}$/;
function ht(i) {
  return qe.find((t) => t === i) ?? null;
}
function F(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function nt(i, t) {
  return typeof i == "number" && Number.isFinite(i) && i > 0 ? i : t;
}
function It(i, t = location.href) {
  const e = F(i), n = F(e.thresholds), s = F(e.pack), a = typeof s.id == "string" && Re.test(s.id) ? s.id : st, r = a === st ? null : X(s.url, t), o = F(s.renderer), l = typeof o.id == "string" && Pe.test(o.id) && o.id !== "svg" ? o.id : null, u = r === null ? { id: st, url: null, renderer: null } : { id: a, url: r, renderer: l === null ? null : { id: l, module: X(o.module, t) } }, p = ht(e.corner) ?? "bottom-right", h = Ne.find((w) => w === e.size) ?? "m", f = be.find((w) => w === e.personality) ?? "plain", g = typeof e.screen == "string" && Oe.test(e.screen) ? e.screen : null, c = F(e.notes), y = X(c.api, t);
  return {
    corner: p,
    size: h,
    showOnLogin: e.show_on_login === !0,
    enabled: e.enabled === !0,
    quiet: e.quiet === !0,
    quietForced: e.quiet_forced === !0,
    personality: f,
    paused: e.paused === !0,
    locked: e.locked === !0,
    api: e.locked === !0 ? null : X(e.api, t),
    screen: g,
    seen: yt(Te, e.seen),
    pack: u,
    phrases: _t(e.phrases),
    menu: Yt(e.menu, t),
    help: ne(e.help, t),
    notes: y === null ? null : { api: y, pending: c.pending === !0 },
    director: {
      ...Y,
      thinkingMs: nt(n.thinking_ms, Y.thinkingMs),
      longWaitMs: nt(n.long_wait_ms, Y.longWaitMs),
      sleepMs: nt(n.sleep_ms, Y.sleepMs),
      disabled: yt(Le, e.disabled_reactions),
      signalPhrases: e.signal_phrases === !0,
      lens: e.lens === !0,
      profile: f
    }
  };
}
function V(i, t, e = "card-text") {
  const n = document.createElement("p");
  return n.className = e, n.setAttribute("data-testid", t), n.textContent = i, n;
}
function _e(i, t) {
  const e = document.createElement("label");
  e.className = "card-ask-label", e.htmlFor = "mascot-ask-input", e.textContent = i.label;
  const n = document.createElement("textarea");
  n.id = "mascot-ask-input", n.className = "card-ask-input", n.rows = 3, n.maxLength = ue, n.placeholder = i.placeholder, n.setAttribute("data-testid", "mascot-ask-input"), n.setAttribute("aria-describedby", "mascot-ask-privacy");
  const s = V(i.privacy, "mascot-ask-privacy", "card-text card-ask-privacy");
  s.id = "mascot-ask-privacy";
  const a = document.createElement("div");
  a.className = "card-ask-answer", a.setAttribute("data-testid", "mascot-ask-answer"), a.setAttribute("aria-live", "polite"), a.setAttribute("aria-busy", "false");
  const r = document.createElement("button");
  r.type = "button", r.className = "card-ask-send", r.setAttribute("data-testid", "mascot-ask-send"), r.textContent = i.send, r.disabled = !0;
  let o = !1;
  const l = () => {
    r.disabled = o || n.value.trim().length < mt;
  }, u = () => {
    const h = n.value.trim();
    o || h.length < mt || i.onSend(h);
  };
  return n.addEventListener("input", t.safe(l)), n.addEventListener(
    "keydown",
    t.safe((h) => {
      h.key !== "Enter" || h.shiftKey || h.isComposing || (h.preventDefault(), u());
    })
  ), r.addEventListener("click", t.safe(u)), { nodes: [e, n, s, a], send: r, focus: () => n.focus(), show: (h) => {
    if (o = h.kind === "busy", a.setAttribute("aria-busy", String(o)), a.replaceChildren(), l(), a.append(V(h.text, "mascot-ask-text", "card-text card-ask-text")), h.kind === "answer" && (a.append(V(h.note, "mascot-ask-note", "card-text card-ask-note")), h.sources.length > 0)) {
      a.append(V(h.sourcesLabel, "mascot-ask-sources-label", "card-text card-ask-sources-label"));
      const f = document.createElement("ul");
      f.className = "card-ask-sources";
      for (const g of h.sources) {
        const c = document.createElement("li");
        c.setAttribute("data-testid", "mascot-ask-source"), g.href === null ? c.textContent = g.title : c.append(t.link(g.href, g.title, "mascot-ask-source-link", g.external)), f.append(c);
      }
      a.append(f);
    }
    if (h.kind === "failure" && h.actions.length > 0) {
      const f = document.createElement("div");
      f.className = "card-actions";
      for (const g of h.actions) {
        const c = document.createElement("button");
        c.type = "button", c.className = "card-ask-action", c.setAttribute("data-testid", `mascot-ask-${g.id}`), c.textContent = g.label, c.addEventListener("click", t.safe(() => t.action(g.id))), f.append(c);
      }
      a.append(f);
    }
  } };
}
const Ie = `
:host {
  --mascot-gap: 16px;
  --mascot-size: 72px;
  --mascot-focus: var(--uid-color-focus-ring, var(--uid-color-primary, #0d9488));
  --mascot-focus-glow: var(--uid-focus-glow, 0 0 0 3px color-mix(in srgb, var(--mascot-focus) 24%, transparent), 0 0 14px 3px color-mix(in srgb, var(--mascot-focus) 34%, transparent));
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
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow: var(--mascot-focus-glow);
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
`, De = `/*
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
`, ze = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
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
`, $e = 1, je = "ball", Ue = { en: "Ball", ru: "Шарик" }, Fe = "0.2.0", He = "Denis Skripchenko", We = "MIT", Xe = "svg", Ye = { image: "ball.svg", styles: "ball.css" }, Be = { width: 96, height: 96 }, Ke = { x: 0.5, y: 0.2 }, Qe = { group: "eyes", radius: 3 }, Ve = { idle: {}, sleep: {}, welcome: { duration: 2500 }, thinking: {}, "long-wait": {}, search: {}, shrug: { duration: 1500 }, success: { duration: 1200 }, error: { duration: 1500 }, danger: {}, privacy: {}, blocked: { duration: 2e3 }, lost: { duration: 2e3 }, offline: {} }, Ge = ["new-year", "valentines-day", "defenders-day", "womens-day", "programmers-day", "halloween"], Ze = { yawn: { duration: 1500 }, stretch: { duration: 1400 }, squint: { duration: 900 }, huff: { duration: 900 }, nod: { duration: 900 } }, Je = { light: { "--mascot-body": "#18181b", "--mascot-outline": "#18181b", "--mascot-sclera": "#ffffff", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#0d9488", "--mascot-danger": "#e11d48", "--mascot-warn": "#d97706", "--mascot-muted": "#a1a1aa", "--mascot-ground": "#18181b" }, dark: { "--mascot-body": "#3f3f46", "--mascot-outline": "#71717a", "--mascot-sclera": "#fafafa", "--mascot-pupil": "#18181b", "--mascot-face": "#fafafa", "--mascot-accent": "#2dd4bf", "--mascot-danger": "#fb7185", "--mascot-warn": "#fbbf24", "--mascot-muted": "#71717a", "--mascot-ground": "#000000" } }, ts = {
  schema: $e,
  id: je,
  name: Ue,
  version: Fe,
  author: He,
  license: We,
  renderer: Xe,
  files: Ye,
  size: Be,
  anchor: Ke,
  look: Qe,
  states: Ve,
  seasons: Ge,
  moves: Ze,
  variables: Je
}, es = ["new-year", "valentines-day", "defenders-day", "womens-day", "programmers-day", "halloween"], ss = 3, ns = 864e5;
function H(i, t, e) {
  return Math.round(Date.UTC(i, t, e) / ns);
}
function it(i) {
  const t = i.getFullYear(), e = i.getMonth(), n = i.getDate();
  if (e === 11 && n >= 20 || e === 0 && n <= 10)
    return { id: "new-year", today: e === 11 && n === 31 || e === 0 && n === 1 };
  if (e === 9 && n >= 24) return { id: "halloween", today: n === 31 };
  const s = H(t, e, n), a = [
    ["valentines-day", H(t, 1, 14)],
    ["defenders-day", H(t, 1, 23)],
    ["womens-day", H(t, 2, 8)],
    ["programmers-day", H(t, 0, 1) + 255]
  ];
  for (const [r, o] of a)
    if (Math.abs(s - o) <= ss) return { id: r, today: s === o };
  return null;
}
const bt = "svg", is = {
  "long-wait": ["thinking", "idle"],
  shrug: ["search", "idle"],
  celebrate: ["success", "idle"],
  blocked: ["error", "idle"],
  offline: ["error", "idle"],
  lost: ["shrug", "search", "idle"]
}, at = [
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
], as = ["yawn", "stretch", "squint", "huff", "nod"], rs = /^[a-z0-9][a-z0-9-]{1,31}$/, os = /^[a-z0-9][a-z0-9-]{0,31}$/, ls = /^--mascot-[a-z0-9]+(?:-[a-z0-9]+)*$/, kt = 15e4, cs = 1e6, us = 100, hs = 5e3, W = {
  manifest: ts,
  svg: ze,
  css: De
};
function Dt(i, t) {
  const e = (n) => t.states[n] !== void 0;
  if (e(i)) return i;
  for (const n of t.fallbacks?.[i] ?? is[i] ?? ["idle"])
    if (e(n)) return n;
  return null;
}
function M(i) {
  return typeof i == "object" && i !== null && !Array.isArray(i) ? i : {};
}
function rt(i) {
  return typeof i == "string" ? i : "";
}
function vt(i) {
  return typeof i == "number" && Number.isFinite(i) ? i : 0;
}
function wt(i) {
  const t = Object.entries(M(i)).filter(
    (e) => ls.test(e[0]) && typeof e[1] == "string" && e[1].length <= us && !/url\(/i.test(e[1])
  );
  return t.length === 0 ? void 0 : Object.fromEntries(t);
}
function ds(i) {
  return Object.fromEntries(
    Object.entries(_t(i)).map(([t, e]) => [
      t,
      Object.fromEntries(Object.entries(e).filter(([n]) => !n.startsWith("menu.") && !n.startsWith("help.")))
    ])
  );
}
function fs(i) {
  const t = new DOMParser().parseFromString(i, "image/svg+xml");
  if (t.documentElement.localName !== "svg" || t.querySelector("parsererror") !== null)
    throw new Error("the drawing is not a readable SVG");
  for (const e of Array.from(t.querySelectorAll("*"))) {
    if (e.localName === "script" || e.localName === "foreignObject") throw new Error(`the drawing holds <${e.localName}>`);
    if (Array.from(e.attributes).some((n) => /^on/i.test(n.name))) throw new Error("the drawing holds an event handler");
  }
}
function ms(i) {
  const t = M(i), e = M(t.manifest);
  if (e.schema !== 1) throw new Error("the pack is of a schema this version does not read");
  const n = e.id;
  if (typeof n != "string" || !rs.test(n)) throw new Error("the pack has no valid id");
  const s = e.renderer;
  if (typeof s != "string" || !os.test(s)) throw new Error("the pack names no valid renderer");
  let a = "", r = "", o;
  if (s === bt) {
    const m = t.svg, v = t.css;
    if (typeof m != "string" || typeof v != "string" || m === "" || m.length > kt || v.length > kt)
      throw new Error("the drawing or the stylesheet is missing or too big");
    a = m, r = v, fs(a);
  } else if (o = t.data, typeof o != "object" || o === null || JSON.stringify(o).length > cs)
    throw new Error(`the pack of the renderer ${s} has no data, or too much`);
  const l = {};
  for (const [m, v] of Object.entries(M(e.states))) {
    if (!at.includes(m)) continue;
    const x = M(v).duration;
    l[m] = typeof x == "number" && x > 0 ? { duration: x } : {};
  }
  if (l.idle === void 0) throw new Error("the pack does not draw the idle state");
  const u = {};
  for (const [m, v] of Object.entries(M(e.moves))) {
    const x = M(v).duration;
    as.includes(m) && typeof x == "number" && x > 0 && (u[m] = { duration: x });
  }
  const p = {};
  for (const [m, v] of Object.entries(M(e.fallbacks)))
    !at.includes(m) || !Array.isArray(v) || (p[m] = v.filter((x) => typeof x == "string" && at.includes(x)));
  const h = M(e.look), f = M(e.files), g = M(e.size), c = M(e.variables), y = Object.entries(M(e.name)).filter((m) => typeof m[1] == "string"), w = Array.isArray(e.seasons) ? es.filter((m) => e.seasons.includes(m)) : [];
  return {
    manifest: {
      schema: 1,
      id: n,
      name: Object.fromEntries(y),
      version: rt(e.version),
      author: rt(e.author),
      license: rt(e.license),
      renderer: s,
      files: Object.fromEntries(Object.entries(f).filter((m) => typeof m[1] == "string")),
      size: { width: vt(g.width), height: vt(g.height) },
      ...typeof h.group == "string" && typeof h.radius == "number" ? { look: { group: h.group, radius: h.radius } } : {},
      states: l,
      ...w.length > 0 ? { seasons: w } : {},
      moves: u,
      fallbacks: p,
      variables: { light: wt(c.light), dark: wt(c.dark) },
      phrases: ds(e.phrases)
    },
    svg: a,
    css: r,
    ...s === bt ? {} : { data: o }
  };
}
async function ps(i, t = fetch, e = hs) {
  const n = new AbortController(), s = setTimeout(() => n.abort(), e);
  try {
    const a = await t(i, { credentials: "omit", headers: { Accept: "application/json" }, signal: n.signal });
    if (!a.ok) throw new Error(`the server answered ${a.status}`);
    return ms(M(M(await a.json()).payload));
  } finally {
    clearTimeout(s);
  }
}
function gs(i, t) {
  return (t.dark ? i.variables?.dark : i.variables?.light) ?? {};
}
const ys = 2e3, bs = 150;
class U {
  capabilities = { look: !0, moves: !0, seasons: !0, variables: !0 };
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
    const e = Dt(t, this.pack.manifest);
    e === null || e === this.current || (this.current = e, this.endMove(), this.svg.setAttribute("data-state", e));
  }
  /**
   * A short pose of the character, on the root as `data-move`. A pose the pack
   * did not declare is skipped, there is no stand-in for it.
   */
  move(t) {
    const e = this.pack?.manifest.moves?.[t]?.duration;
    this.svg === null || typeof e != "number" || !(e > 0) || (this.endMove(), this.svg.setAttribute("data-move", t), this.moveTimer = setTimeout(() => this.endMove(), Math.min(e, ys) + bs));
  }
  endMove() {
    this.moveTimer !== null && clearTimeout(this.moveTimer), this.moveTimer = null, this.svg?.removeAttribute("data-move");
  }
  setModifiers(t) {
    if (this.svg === null || this.pack === null) return;
    const e = Object.keys(t).filter((n) => t[n]).sort();
    this.svg.setAttribute("data-modifiers", e.join(" ")), (t.paused || t.reduced) && this.endMove();
    for (const [n, s] of Object.entries(gs(this.pack.manifest, t)))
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
  /** The look of a season, as `data-season` on the root; the pack's CSS draws it. */
  setSeason(t) {
    this.svg !== null && (t === null ? this.svg.removeAttribute("data-season") : this.svg.setAttribute("data-season", t));
  }
  destroy() {
    this.endMove(), this.svg?.remove(), this.svg = null, this.pack = null, this.current = null;
  }
}
const xt = "admin-mascot", ks = 1500, vs = 3, ws = 6, xs = 200, G = 4, As = 8, Es = /* @__PURE__ */ new Set(["hide", "dnd-hour", "dnd-day", "hint", "ask", "search", "support", "notes"]);
function At(i, t, e) {
  return Math.min(Math.max(i, t), Math.max(t, e));
}
function Ms(i, t) {
  const e = document.documentElement, n = t >= e.clientHeight / 2, s = i >= e.clientWidth / 2;
  return n ? s ? "bottom-right" : "bottom-left" : s ? "top-right" : "top-left";
}
function Et(i, t) {
  if ("adoptedStyleSheets" in i && typeof CSSStyleSheet < "u" && "replaceSync" in CSSStyleSheet.prototype) {
    i.adoptedStyleSheets = [
      ...i.adoptedStyleSheets,
      ...t.map((e) => {
        const n = new CSSStyleSheet();
        return n.replaceSync(e), n;
      })
    ];
    return;
  }
  for (const e of t) {
    const n = document.createElement("style");
    n.textContent = e, i.append(n);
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
  #s = new U();
  #o = null;
  #i = null;
  #t = null;
  #n = "bottom-right";
  #r = !1;
  #e = null;
  /** The click that ends a drag is not a press of the button, so the menu does not open on it. */
  #u = !1;
  #w = null;
  /**
   * The character often stands over a link or an image of the page, and the browser then starts its own drag of that
   * link on the first move and cancels the pointer. A press on the character must not hand the pointer over to it.
   */
  #m = (t) => t.preventDefault();
  #J = null;
  #M = null;
  /** The two lines of the bubble: one a reader of the screen announces, one it does not (ACC-03). */
  #O = null;
  #R = null;
  #g = [];
  #P = !1;
  #c = null;
  #x = null;
  #j = null;
  #p = null;
  #y = null;
  #f = null;
  #_ = null;
  #A = null;
  #I = null;
  #U = null;
  #Y = null;
  #D = null;
  #B = null;
  #K = null;
  #b = null;
  #S = !1;
  #C = null;
  #z = null;
  #F = "idle";
  #H = !1;
  #k = null;
  #L = null;
  constructor() {
    super(), this.attachShadow({ mode: "open" });
  }
  mount(t) {
    const e = this.shadowRoot;
    e.replaceChildren(), "adoptedStyleSheets" in e && (e.adoptedStyleSheets = []), Et(e, [Ie, t.pack.css, ...t.styles ?? []]), t.renderer !== void 0 && (this.#s = t.renderer), this.#o = t.pack, this.setAttribute("data-testid", "mascot"), this.setCorner(t.corner), this.setAttribute("data-size", t.size), this.setAttribute("data-state", "idle"), this.setAttribute("data-modifiers", "");
    const n = document.createElement("div");
    n.className = "root";
    const s = document.createElement("div");
    s.className = "bubble", s.setAttribute("data-testid", "mascot-bubble");
    const a = document.createElement("span");
    a.setAttribute("role", "status"), a.setAttribute("aria-live", "polite"), a.setAttribute("data-testid", "mascot-bubble-notice");
    const r = document.createElement("span");
    r.setAttribute("aria-hidden", "true"), r.setAttribute("data-testid", "mascot-bubble-chatter"), s.append(a, r);
    const o = document.createElement("button");
    o.type = "button", o.className = "trigger", o.setAttribute("data-testid", "mascot-menu-button"), o.setAttribute("aria-haspopup", "menu"), o.setAttribute("aria-expanded", "false"), o.setAttribute("aria-label", t.labels.open), o.addEventListener("click", this.#l((b) => this.#E(b))), o.addEventListener("pointerdown", this.#l((b) => this.#tt(b))), o.addEventListener("pointermove", this.#l((b) => this.#at(b))), o.addEventListener("pointerup", this.#l((b) => this.#Q(b, !0))), o.addEventListener("pointercancel", this.#l((b) => this.#Q(b, !1)));
    const l = document.createElement("div");
    l.className = "character", l.setAttribute("data-testid", "mascot-character"), o.append(l);
    const u = document.createElement("div");
    u.className = "menu", u.setAttribute("role", "menu"), u.setAttribute("data-testid", "mascot-menu"), u.hidden = !0, u.addEventListener("keydown", this.#l((b) => this.#st(b)));
    const p = this.#d(t.labels.hint, "mascot-menu-hint", "menuitem", "hint"), h = this.#d(t.labels.ask, "mascot-menu-ask", "menuitem", "ask"), f = this.#d(t.labels.search, "mascot-menu-search", "menuitem", "search"), g = this.#d(t.labels.support, "mascot-menu-support", "menuitem", "support"), c = this.#d(t.labels.notes, "mascot-menu-notes", "menuitem", "notes"), y = document.createElement("div");
    y.className = "separator", y.setAttribute("role", "separator"), y.setAttribute("data-testid", "mascot-menu-separator-help");
    const w = this.#d(t.labels.pause, "mascot-menu-pause", "menuitemcheckbox", "pause"), m = this.#d(t.labels.quiet, "mascot-menu-quiet", "menuitemcheckbox", "quiet"), v = this.#d(t.labels.dndHour, "mascot-menu-dnd-hour", "menuitem", "dnd-hour"), x = this.#d(t.labels.dndDay, "mascot-menu-dnd-day", "menuitem", "dnd-day"), N = document.createElement("a");
    N.className = "item", N.setAttribute("role", "menuitem"), N.setAttribute("data-testid", "mascot-menu-settings"), N.textContent = t.labels.settings, N.addEventListener("click", this.#l(() => this.closeMenu()));
    const D = this.#d(t.labels.hide, "mascot-menu-hide", "menuitem", "hide");
    u.append(p, h, f, g, c, y, w, m, v, x, N, D);
    const S = document.createElement("button");
    S.type = "button", S.className = "restore", S.hidden = !0, S.setAttribute("data-testid", "mascot-restore"), S.setAttribute("aria-label", t.labels.show), S.addEventListener("click", this.#l(() => this.onAction?.("show")));
    const A = document.createElement("span");
    A.className = "badge", A.setAttribute("aria-hidden", "true"), A.setAttribute("data-testid", "mascot-concern"), n.append(s, o, A, u, S), e.append(n), this.#i = n, this.#t = o, this.#J = l, this.#M = s, this.#O = a, this.#R = r, this.#c = u, this.#x = S, this.#j = w, this.#p = m, this.#y = v, this.#f = x, this.#_ = N, this.#A = p, this.#I = h, this.#Y = f, this.#D = g, this.#B = c, this.#K = y, this.#s.mount(l, t.pack), this.setPrefs(t.prefs), this.setCapabilities(t.capabilities ?? { quiet: !0, dnd: !1, settingsHref: null }), this.setItems(t.items ?? []), requestAnimationFrame(() => n.setAttribute("data-ready", ""));
  }
  render(t, e) {
    this.#F = t;
    const n = Object.keys(e).filter((s) => e[s]).sort();
    this.setAttribute("data-modifiers", n.join(" ")), this.#$(), this.#s.setModifiers(e);
  }
  /** What is drawn: the Director's state, or the pointing while a ring stands and nothing more urgent is going on. */
  #$() {
    const t = this.#H && I[this.#F] >= As ? "point-at" : this.#F;
    this.setAttribute("data-state", t);
    const e = this.#o === null ? t : Dt(t, this.#o.manifest);
    e !== null && this.#s.play(e);
  }
  /** The worst status behind the `concern` modifier, for the colour of the badge; null takes it away. */
  setConcern(t) {
    t === null ? this.removeAttribute("data-concern") : this.setAttribute("data-concern", t);
  }
  setCorner(t) {
    this.#n = t, this.setAttribute("data-corner", t);
  }
  setSize(t) {
    this.setAttribute("data-size", t);
  }
  /** Whether the person may take the character by the pointer and drop it in another corner. */
  setDraggable(t) {
    this.#r = t, this.toggleAttribute("data-draggable", t), t || this.#V(!1);
  }
  /** Shows the built-in items this person can use and hides the others. */
  setCapabilities(t) {
    if (this.#p !== null && (this.#p.hidden = !t.quiet), this.#y !== null && (this.#y.hidden = !t.dnd), this.#f !== null && (this.#f.hidden = !t.dnd), this.#_ !== null) {
      const n = t.settingsHref;
      this.#_.hidden = n === null, n === null ? this.#_.removeAttribute("href") : this.#_.href = n;
    }
    this.#A !== null && (this.#A.hidden = t.hint !== !0), this.#I !== null && (this.#I.hidden = t.ask !== !0), this.#Y !== null && (this.#Y.hidden = t.search !== !0);
    const e = t.support ?? null;
    this.#D !== null && (this.#D.hidden = e === null, e !== null && (this.#D.textContent = e)), this.#B !== null && (this.#B.hidden = t.notes !== !0), this.#K !== null && (this.#K.hidden = t.hint !== !0 && t.ask !== !0 && t.search !== !0 && e === null && t.notes !== !0);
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
  /** The renderer is asked only for what it claimed (PCK-13): the three methods below and `setSeason` do nothing otherwise. */
  look(t, e) {
    this.#s.capabilities.look === !0 && this.#s.look?.(t, e);
  }
  /** A short pose of the character; the pack skips one it does not draw. */
  move(t) {
    this.#s.capabilities.moves === !0 && this.#s.move?.(t);
  }
  /** Puts this person's idle life out of step with everybody else's. */
  setLifeOffsets(t, e) {
    this.#s.capabilities.moves === !0 && this.#s.setLifeOffsets?.(t, e);
  }
  /** The look of a season; null takes it away. Mirrored on the host as `data-season`, for the tests and the page's own CSS. */
  setSeason(t) {
    this.#s.capabilities.seasons === !0 && (t === null ? this.removeAttribute("data-season") : this.setAttribute("data-season", t), this.#s.setSeason?.(t));
  }
  /**
   * Whether a series of three clicks is counted and told to `onPoke`. With it
   * off a click only opens and closes the menu, as in the first release.
   */
  setPoke(t) {
    this.#P = t, t || (this.#g = []);
  }
  /** The middle of the character on the screen, for the gaze. */
  center() {
    const t = this.#J?.getBoundingClientRect();
    return t === void 0 || t.width === 0 && t.height === 0 ? null : { x: t.left + t.width / 2, y: t.top + t.height / 2 };
  }
  /** Replaces the project's items; an empty list takes them and the divider away. */
  setItems(t) {
    const e = this.#c;
    if (e === null) return;
    for (const s of Array.from(e.querySelectorAll("[data-custom]"))) s.remove();
    if (t.length === 0) return;
    const n = document.createElement("div");
    n.className = "separator", n.setAttribute("role", "separator"), n.setAttribute("data-custom", ""), n.setAttribute("data-testid", "mascot-menu-separator"), e.prepend(...t.map((s) => this.#it(s)), n);
  }
  setPrefs(t) {
    this.#j?.setAttribute("aria-checked", String(t.paused)), this.#p?.setAttribute("aria-checked", String(t.quiet)), this.toggleAttribute("data-hidden", t.hidden), this.#t !== null && (this.#t.hidden = t.hidden), this.#x !== null && (this.#x.hidden = !t.hidden), t.hidden && (this.closeMenu(), this.closeCard(), this.#N());
  }
  /**
   * One bubble at a time; the text is set as text, never as markup. A
   * `decorative` line (a remark of the character) is not announced by a screen
   * reader, a plain one is.
   */
  say(t, e = 4500, n = !1) {
    this.#M === null || this.#O === null || this.#R === null || this.hasAttribute("data-hidden") || this.#b === null && (this.#k !== null && clearTimeout(this.#k), this.#O.textContent = n ? "" : t, this.#R.textContent = n ? t : "", this.#M.toggleAttribute("data-decorative", n), this.#M.setAttribute("data-visible", ""), this.#k = setTimeout(() => this.#N(), e));
  }
  closeMenu(t = !1) {
    this.#c === null || this.#c.hidden || (this.#c.hidden = !0, this.#t?.setAttribute("aria-expanded", "false"), this.#L !== null && document.removeEventListener("pointerdown", this.#L, !0), this.#L = null, t && this.#t?.focus());
  }
  /**
   * Shows a card over the character's corner and takes the focus into it. Not a modal window: the page behind keeps
   * working, Esc closes the card and gives the focus back to the character's button.
   */
  showCard(t) {
    const e = this.#i;
    if (e === null || this.hasAttribute("data-hidden")) return;
    this.closeCard(), this.closeMenu(), this.#N();
    const n = document.createElement("div");
    n.className = "card", n.tabIndex = -1, n.setAttribute("role", "dialog"), n.setAttribute("aria-modal", "false"), n.setAttribute("aria-labelledby", "mascot-card-title"), n.setAttribute("data-testid", "mascot-card"), n.addEventListener(
      "keydown",
      this.#l((l) => {
        l.key === "Escape" && (l.preventDefault(), this.closeCard(!0));
      })
    );
    const s = document.createElement("div");
    if (s.id = "mascot-card-title", s.className = "card-title", s.setAttribute("data-testid", "mascot-card-title"), s.textContent = t.title, n.append(s), t.text !== void 0 && t.text !== "" && n.append(this.#q(t.text, "mascot-card-text")), t.body !== void 0) {
      const l = document.createElement("div");
      l.className = "card-body", l.setAttribute("data-testid", "mascot-card-body"), t.body(l), n.append(l);
    }
    t.own === !0 && n.setAttribute("data-own", "");
    const a = document.createElement("div");
    a.className = "card-actions";
    let r = null;
    if (t.ask !== void 0 && (n.setAttribute("data-ask", ""), r = _e(t.ask, {
      link: (l, u, p, h) => this.#v(l, u, p, h, !1),
      safe: (l) => this.#l(l),
      // The card goes first: an action may open a card of its own, which this one must not take away.
      action: (l) => {
        this.closeCard(), this.onAction?.(l);
      }
    }), n.append(...r.nodes), a.append(r.send)), t.link !== void 0 && a.append(this.#v(t.link.href, t.link.label, "mascot-card-link", t.link.external, !1)), t.consent !== void 0) {
      const l = t.consent;
      n.append(this.#q(l.text, "mascot-support-text"));
      const u = document.createElement("ul");
      u.className = "card-details", u.setAttribute("data-testid", "mascot-support-details");
      for (const p of l.details) {
        const h = document.createElement("li");
        h.textContent = `${p.label}: ${p.value}`, u.append(h);
      }
      n.append(u), a.append(
        this.#v(l.attach.href, l.attach.label, "mascot-support-attach", l.external, !0),
        this.#v(l.plain.href, l.plain.label, "mascot-support-plain", l.external, !1)
      );
    }
    const o = document.createElement("button");
    o.type = "button", o.className = "card-close", o.setAttribute("data-testid", "mascot-card-close"), o.textContent = t.closeLabel, o.addEventListener("click", this.#l(() => this.closeCard(!0))), a.append(o), n.append(a), e.append(n), this.#b = n, this.#S = t.own === !0, this.#U = r, r === null ? n.focus() : r.focus();
  }
  /** What the card of a question shows: the wait, the answer or the failure. Nothing when no such card is open. */
  showAsk(t) {
    this.#U?.show(t);
  }
  /** Whether the open card is a person's own work place (the notes), which a new page does not take away. */
  ownCardOpen() {
    return this.#b !== null && this.#S;
  }
  /** Whether the mascot is in the middle of something a reminder must not break: the menu, a card of the help, or no character at all. */
  busy() {
    return this.hidden || this.hasAttribute("data-hidden") || this.#c !== null && !this.#c.hidden || this.#b !== null && !this.#S;
  }
  /** Puts the focus on the open card, or on the character's button when there is none; Escape works from both. */
  focusHome() {
    (this.#b ?? this.#t)?.focus();
  }
  /** The layer reminders are drawn in: a live region of its own, over the card, that takes no focus (ADR-010, item 15). */
  layer() {
    if (this.#i === null) return null;
    if (this.#C === null) {
      const t = document.createElement("div");
      t.className = "reminders", t.setAttribute("role", "status"), t.setAttribute("aria-live", "polite"), t.setAttribute("data-testid", "mascot-reminders"), this.#i.append(t), this.#C = t;
    }
    return this.#C;
  }
  /** Adds a stylesheet to the shadow root; a later mount does not know it, so the caller passes it in `styles` as well. */
  addStyles(t) {
    this.shadowRoot !== null && Et(this.shadowRoot, [t]);
  }
  /** Takes the card and its ring away; `restoreFocus` gives the focus back to the character's button. */
  closeCard(t = !1) {
    const e = this.#b;
    e !== null && (this.#b = null, this.#S = !1, this.#U = null, e.remove(), this.setRing(null), t && this.#t?.focus(), this.onCardClose?.());
  }
  /**
   * A ring around a place of the page, drawn in a layer of its own that takes no clicks, and the character points
   * while it stands. It belongs to the card: with no card there is no ring. The box is the element's, in the window's
   * coordinates; null takes the ring away.
   */
  setRing(t) {
    if (t === null || this.#b === null) {
      this.#z?.remove(), this.#z = null, this.#T(!1);
      return;
    }
    let e = this.#z;
    e === null && (e = document.createElement("div"), e.className = "point-ring", e.setAttribute("aria-hidden", "true"), e.setAttribute("data-testid", "mascot-point-ring"), this.shadowRoot?.append(e), this.#z = e), e.style.setProperty("left", `${t.left - G}px`), e.style.setProperty("top", `${t.top - G}px`), e.style.setProperty("width", `${t.width + G * 2}px`), e.style.setProperty("height", `${t.height + G * 2}px`), this.#T(!0);
  }
  #T(t) {
    this.#H !== t && (this.#H = t, this.#$());
  }
  #q(t, e) {
    const n = document.createElement("p");
    return n.className = "card-text", n.setAttribute("data-testid", e), n.textContent = t, n;
  }
  /** A link that looks like a button; the address was checked by whoever built the card. */
  #v(t, e, n, s, a) {
    const r = document.createElement("a");
    r.className = "card-link", r.href = t, r.textContent = e, r.setAttribute("data-testid", n), a && r.setAttribute("data-primary", ""), s && (r.target = "_blank", r.rel = "noopener noreferrer");
    const o = s || t.startsWith("mailto:");
    return r.addEventListener("click", this.#l(() => setTimeout(() => this.closeCard(o), 0))), r;
  }
  /** Whoever takes the element out of the page, the press and the glide end with it. */
  disconnectedCallback() {
    this.#et();
  }
  destroy() {
    this.#et(), this.closeMenu(), this.closeCard(), this.#N(), this.#s.destroy(), this.remove();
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
  #d(t, e, n, s) {
    const a = document.createElement("button");
    return a.type = "button", a.className = "item", a.setAttribute("role", n), a.setAttribute("data-testid", e), a.textContent = t, a.addEventListener(
      "click",
      this.#l(() => {
        this.onAction?.(s), Es.has(s) && this.closeMenu();
      })
    ), a;
  }
  /** A link when the item has an address, a button that reports its id otherwise. */
  #it(t) {
    const e = document.createElement(t.href !== null ? "a" : "button");
    return e.className = "item", e.setAttribute("role", "menuitem"), e.setAttribute("data-custom", ""), e.setAttribute("data-testid", `mascot-menu-item-${t.id}`), e.textContent = t.label, e instanceof HTMLAnchorElement && t.href !== null ? (e.href = t.href, t.newTab && (e.target = "_blank", e.rel = "noopener noreferrer"), e.addEventListener("click", this.#l(() => this.closeMenu(t.newTab)))) : e instanceof HTMLButtonElement && (e.type = "button", e.addEventListener(
      "click",
      this.#l(() => {
        this.closeMenu(!0), this.onSelect?.(t.id);
      })
    )), e;
  }
  #a() {
    return Array.from(this.#c?.querySelectorAll(".item") ?? []).filter((t) => !t.hidden);
  }
  /**
   * The click on the character opens or closes the menu. The third pointer
   * click of a series ends with the menu shut and answers the series; the
   * keyboard's Enter and Space (a click without a pointer) are never counted.
   */
  #E(t) {
    if (this.#u) {
      this.#u = !1, t.preventDefault();
      return;
    }
    if (this.#P && t.detail > 0) {
      const e = Date.now();
      if (this.#g = [...this.#g.filter((n) => e - n <= ks), e], this.#g.length >= vs) {
        this.#g = [], this.closeMenu(), this.onPoke?.();
        return;
      }
    }
    this.#ot();
  }
  #tt(t) {
    if (!(!this.#r || !t.isPrimary || t.button !== 0 || this.#e !== null)) {
      this.#e = { pointer: t.pointerId, x: t.clientX, y: t.clientY, dragging: !1, box: null, dx: 0, dy: 0 }, document.addEventListener("dragstart", this.#m, !0);
      try {
        this.#t?.setPointerCapture(t.pointerId);
      } catch {
      }
    }
  }
  #at(t) {
    const e = this.#e;
    if (e === null || t.pointerId !== e.pointer) return;
    const n = t.clientX - e.x, s = t.clientY - e.y;
    if (!e.dragging) {
      if (Math.hypot(n, s) < ws) return;
      this.#rt(e);
    }
    const a = e.box, r = this.#i;
    if (a === null || r === null) return;
    const o = document.documentElement;
    e.dx = At(n, -a.left, o.clientWidth - a.right), e.dy = At(s, -a.top, o.clientHeight - a.bottom), r.style.transform = `translate(${e.dx}px, ${e.dy}px)`;
  }
  #rt(t) {
    t.dragging = !0, t.box = this.getBoundingClientRect(), this.#W(), this.closeMenu(), this.#N(), this.setAttribute("data-dragging", "");
  }
  #Q(t, e) {
    this.#e === null || t.pointerId !== this.#e.pointer || this.#V(e);
  }
  /** Ends a press. A drag that was dropped goes to the nearest corner, one that was cancelled goes back to where it stood. */
  #V(t) {
    const e = this.#e;
    if (e === null) return;
    this.#e = null, document.removeEventListener("dragstart", this.#m, !0);
    try {
      this.#t?.releasePointerCapture(e.pointer);
    } catch {
    }
    const n = e.box;
    if (!e.dragging || n === null) return;
    this.removeAttribute("data-dragging"), this.#u = !0, setTimeout(() => {
      this.#u = !1;
    }, 0);
    const s = n.left + e.dx, a = n.top + e.dy, r = t ? Ms(s + n.width / 2, a + n.height / 2) : this.#n;
    r !== this.#n && (this.setCorner(r), this.onMove?.(r));
    const o = this.getBoundingClientRect();
    this.#G(s - o.left, a - o.top);
  }
  #et() {
    this.#e = null, document.removeEventListener("dragstart", this.#m, !0), this.#W();
  }
  /** The character glides from where it was dropped to where its corner is. */
  #G(t, e) {
    const n = this.#i;
    if (n === null) return;
    this.#W();
    const s = (this.getAttribute("data-modifiers") ?? "").split(" ").includes("reduced");
    if (t === 0 && e === 0 || s) {
      n.style.transform = "";
      return;
    }
    n.style.transform = `translate(${t}px, ${e}px)`, n.getBoundingClientRect(), n.setAttribute("data-settling", ""), n.style.transform = "", this.#w = setTimeout(() => this.#W(), xs + 50);
  }
  #W() {
    this.#w !== null && clearTimeout(this.#w), this.#w = null, this.#i?.removeAttribute("data-settling");
  }
  #ot() {
    if (this.#c !== null) {
      if (!this.#c.hidden) {
        this.closeMenu();
        return;
      }
      this.#N(), this.#c.hidden = !1, this.#t?.setAttribute("aria-expanded", "true"), this.#a()[0]?.focus(), this.#L = this.#l((t) => {
        t.composedPath().includes(this) || this.closeMenu();
      }), document.addEventListener("pointerdown", this.#L, !0);
    }
  }
  #st(t) {
    const e = this.#a(), n = this.shadowRoot?.activeElement, s = e.indexOf(n);
    t.key === "Escape" ? (t.preventDefault(), this.closeMenu(!0)) : t.key === "ArrowDown" ? (t.preventDefault(), e[(s + 1) % e.length]?.focus()) : t.key === "ArrowUp" ? (t.preventDefault(), e[(s - 1 + e.length) % e.length]?.focus()) : t.key === "Home" ? (t.preventDefault(), e[0]?.focus()) : t.key === "End" ? (t.preventDefault(), e[e.length - 1]?.focus()) : t.key === " " && n instanceof HTMLAnchorElement ? (t.preventDefault(), n.click()) : t.key === "Tab" && this.closeMenu();
  }
  #N() {
    this.#k !== null && clearTimeout(this.#k), this.#k = null, this.#M?.removeAttribute("data-visible");
  }
}
function Cs() {
  customElements.get(xt) === void 0 && customElements.define(xt, Ss);
}
async function Ls(i, t, e, n, s) {
  try {
    const a = await fetch(`${i}/${n}`, {
      method: e,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
        "X-Admin-Locale": t,
        ...s === void 0 ? {} : { "Content-Type": "application/json", ...ut() }
      },
      ...s === void 0 ? {} : { body: JSON.stringify(s) }
    });
    let r = null;
    try {
      r = await a.json();
    } catch {
    }
    const o = typeof r == "object" && r !== null ? r.payload : null;
    return { status: a.status, payload: typeof o == "object" && o !== null && !Array.isArray(o) ? o : null };
  } catch {
    return { status: 0, payload: null };
  }
}
const zt = "admin-mascot:prefs:v1", $t = "admin-mascot:welcome-at:v1", Mt = { quiet: null, paused: null, hidden: null, corner: null, seen: [] };
function J() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function ot(i) {
  return typeof i == "boolean" ? i : null;
}
function Ts() {
  try {
    const i = JSON.parse(J()?.getItem(zt) ?? "null");
    if (typeof i != "object" || i === null) return { ...Mt };
    const t = i;
    return {
      quiet: ot(t.quiet),
      paused: ot(t.paused),
      hidden: ot(t.hidden),
      corner: ht(t.corner),
      seen: Array.isArray(t.seen) ? t.seen.filter((e) => typeof e == "string") : []
    };
  } catch {
    return { ...Mt };
  }
}
function qs(i) {
  try {
    J()?.setItem(zt, JSON.stringify(i));
  } catch {
  }
}
function Ns() {
  try {
    const i = Number(J()?.getItem($t));
    return Number.isFinite(i) && i > 0 ? i : null;
  } catch {
    return null;
  }
}
function Os(i) {
  try {
    J()?.setItem($t, String(i));
  } catch {
  }
}
function Rs(i, t = !1, e = "bottom-right") {
  return {
    enabled: i.enabled !== !1,
    quiet: typeof i.quiet == "boolean" ? i.quiet : t,
    paused: i.paused === !0,
    corner: ht(i.corner) ?? e,
    seen: Array.isArray(i.seen) ? i.seen.filter((n) => typeof n == "string") : []
  };
}
class Ps {
  #s;
  #o;
  #i;
  #t;
  #n;
  #r;
  #e;
  #u = Promise.resolve();
  constructor(t) {
    this.#s = t.api, this.#o = t.server, this.#i = t.quietForced, this.#t = t.locked, this.#n = { ...t.local, seen: [...t.local.seen] }, this.#r = t.onChange, this.#e = t.save ?? qs;
  }
  view() {
    return {
      quiet: this.#i || (this.canQuiet ? this.#n.quiet ?? this.#o.quiet : this.#o.quiet),
      paused: this.#n.paused ?? this.#o.paused,
      hidden: this.#n.hidden ?? !this.#o.enabled
    };
  }
  /** Whether the person may switch phrases off and on: not when the administrator has silenced them or locked the settings. */
  get canQuiet() {
    return !this.#i && !this.#t;
  }
  /** The corner in force: the person's own drag while it stands, the server's value otherwise. A locked panel has only the administrator's. */
  get corner() {
    return this.#t ? this.#o.corner : this.#n.corner ?? this.#o.corner;
  }
  /** Whether the person may move the mascot: not when the administrator has locked the personal settings. */
  get canMove() {
    return !this.#t;
  }
  /** Whether the choices can be kept on the server, which is also what the do-not-disturb items need. */
  get remote() {
    return this.#s !== null;
  }
  isSeen(t) {
    return this.#o.seen.includes(t) || this.#n.seen.includes(t);
  }
  /**
   * The settings as the server holds them now. `saved` is true right after the person saved them on the screen: a corner
   * chosen there is newer than a drop the server once refused, so the browser lets that one go.
   */
  reload(t, e = !1) {
    e && this.#n.corner !== null && t.server.corner !== this.#o.corner && (this.#n.corner = null, this.#e(this.#n)), this.#s = t.api, this.#o = t.server, this.#i = t.quietForced, this.#t = t.locked, this.#r(this.view());
  }
  toggle(t) {
    t === "quiet" && !this.canQuiet || this.#w(t, !this.view()[t]);
  }
  setHidden(t) {
    this.#w("hidden", t);
  }
  /** Where the person dropped the mascot. Like the other choices: shown at once, kept in the browser until the server has it. */
  setCorner(t) {
    if (!(!this.canMove || t === this.corner)) {
      if (this.#n.corner = t, this.#r(this.view()), this.#s === null) {
        this.#e(this.#n);
        return;
      }
      this.#m({ corner: t }, { key: "corner", value: t });
    }
  }
  /** The hint is kept in the browser at once and on the server when it can be reached; once the server holds it, the browser lets go. */
  markSeen(t) {
    this.isSeen(t) || (this.#n.seen = [...this.#n.seen, t], this.#e(this.#n), this.#s !== null && this.#m({ seen: [t] }, null));
  }
  /** Do not disturb, until this moment (epoch milliseconds), or no longer with null. Only the server keeps it. */
  suspendUntil(t) {
    return this.#s === null ? Promise.resolve() : this.#m({ dnd_until: t }, null);
  }
  /** Resolves when every write sent so far has been answered. */
  settled() {
    return this.#u;
  }
  #w(t, e) {
    if (this.#n[t] = e, this.#r(this.view()), this.#s === null) {
      this.#e(this.#n);
      return;
    }
    const n = t === "hidden" ? { enabled: !e } : { [t]: e };
    this.#m(n, { key: t, value: e });
  }
  #m(t, e) {
    const n = this.#s;
    return this.#u = this.#u.then(async () => {
      const s = n === null ? null : await n.put(t);
      if (s === null) {
        this.#e(this.#n);
        return;
      }
      this.#o = Rs(s, this.#o.quiet, this.#o.corner), e !== null && this.#n[e.key] === e.value && (this.#n[e.key] = null, this.#e(this.#n));
      const a = this.#n.seen.filter((r) => !this.#o.seen.includes(r));
      a.length !== this.#n.seen.length && (this.#n.seen = a, this.#e(this.#n)), this.#r(this.view());
    }), this.#u;
  }
}
const _s = 5e3, Is = (i) => import(
  /* @vite-ignore */
  i
), Ds = [
  ["look", (i) => i.manifest.look !== void 0],
  ["moves", (i) => Object.keys(i.manifest.moves ?? {}).length > 0],
  ["seasons", (i) => (i.manifest.seasons ?? []).length > 0],
  ["variables", (i) => Object.keys(i.manifest.variables?.light ?? {}).length + Object.keys(i.manifest.variables?.dark ?? {}).length > 0]
];
function zs(i) {
  if (typeof i != "object" || i === null) return !1;
  const t = i;
  return typeof t.mount == "function" && typeof t.play == "function" && typeof t.setModifiers == "function" && typeof t.destroy == "function" && typeof t.capabilities == "object" && t.capabilities !== null;
}
async function $s(i, t = _s, e = Is) {
  let n;
  const s = new Promise((a, r) => {
    n = setTimeout(() => r(new Error("the module of the renderer did not arrive in time")), t);
  });
  try {
    const r = (await Promise.race([e(i), s]))?.default;
    if (typeof r != "function") throw new Error("the module of the renderer has no default function");
    const o = r();
    if (!zs(o)) throw new Error("the module of the renderer did not give a renderer");
    return o;
  } finally {
    clearTimeout(n);
  }
}
function js(i, t) {
  for (const [e, n] of Ds)
    if (n(i) && t.capabilities[e] !== !0) return e;
  return null;
}
function Us(i, t, e) {
  return i.height <= 0 || i.right <= t.left || i.left >= t.right || i.top + i.height <= t.top ? 0 : Math.max(0, Math.ceil(t.bottom - (i.top - e)));
}
function Fs(i, t, e) {
  return i.reduce((n, s) => Math.max(n, Us(s, t, e)), 0);
}
const St = "(prefers-reduced-motion: reduce)", Hs = 1e3, Ws = ".uid-toast-list", Xs = '[data-testid="screen-savebar"], [data-testid="form-savebar"]', Ys = 8, Bs = 120, Ks = 3600 * 1e3, Ct = 60, Qs = 7e3, Vs = /* @__PURE__ */ new Set([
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
function Gs() {
  const i = new URL(import.meta.url);
  return new URL(`mascot-notes.js${i.search}`, i).href;
}
function Lt(i) {
  return { enabled: i.enabled, quiet: i.quiet, paused: i.paused, corner: i.corner, seen: i.seen };
}
function Tt(i, t) {
  return i.api === null ? null : new ce(i.api, () => t.locale);
}
function Zs() {
  const i = navigator, t = i.userAgentData?.platform ?? i.platform ?? "";
  return /mac|iphone|ipad/i.test(t) ? "⌘K" : "Ctrl+K";
}
class Js {
  #s;
  #o;
  #i;
  #t;
  #n;
  #r;
  #e = null;
  #u = null;
  #w = 0;
  #m = 0;
  #J = null;
  #M = null;
  #O = [];
  #R = null;
  #g = null;
  #P = null;
  #c = null;
  #x = null;
  #j = 0;
  /** The do-not-disturb the person started in this page (epoch milliseconds), 0 when none. A reload leaves it to the loader. */
  #p = 0;
  #y = null;
  #f = !1;
  #_ = !1;
  /** The pack in the element, or the one about to be: the built-in one until another has come. */
  #A = W;
  /** What draws it: the built-in SVG renderer, or the one an adapter package gave (PCK-13). Never reused after the element is gone. */
  #I = new U();
  /** Whether the first pack has come and the mascot has started. */
  #U = !1;
  /** The pack and the module asked for, as one key; `undefined` before the first look at the config. A failed one is not asked again. */
  #Y = void 0;
  /** Counts the choices of a pack, so that an answer that comes late for an earlier choice is dropped. */
  #D = 0;
  #B;
  #K;
  #b;
  #S;
  /** The season of the person's own calendar day, or null. Read at the start, on a new page and when the tab comes back, never by a timer (PRF-04). */
  #C = null;
  /** The look the element was last told about, so that a renderer is spoken to when it changes and not on every page. */
  #z = null;
  #F;
  /** Whether a change of the quiet mode that arrives now is one the person has just made on this page. */
  #H = !0;
  /** Counts the asks for a hint, so that an answer that comes after the person went elsewhere is dropped. */
  #k = 0;
  /** Takes the listeners of the ring off; null while no ring stands. */
  #L = null;
  #$ = 0;
  /** The question to the model that is in flight; null when none is. The person's text is never kept here, only passed on. */
  #T = null;
  /** The notes module once it has come (NTE-10); null while nobody has needed it. */
  #q = null;
  /** The module has been asked for and has not come: whether the card is to open when it does. */
  #v = null;
  /** The styles the module added to the shadow root, so that a character drawn again gets them too. */
  #l = [];
  /** Tells the module its card is gone; set while the card of the notes is the open one. */
  #d = null;
  constructor(t, e, n, s = {}) {
    const a = s.random ?? Math.random;
    this.#s = t, this.#o = n, this.#i = e, this.#F = a, this.#B = s.loadPack ?? ((o) => ps(o)), this.#K = s.loadRenderer ?? ((o) => $s(o)), this.#b = s.loadNotes ?? (() => import(
      /* @vite-ignore */
      Gs()
    )), this.#S = s.today ?? (() => /* @__PURE__ */ new Date()), this.#C = it(this.#S()), this.#t = new Ce(e.phrases, () => t.locale, a), this.#n = new Ps({
      api: Tt(e, t),
      server: Lt(e),
      quietForced: e.quietForced,
      locked: e.locked,
      local: Ts(),
      onChange: (o) => this.#a(() => this.#Ut(o))()
    });
    const r = this.#n.view();
    this.#r = ve({
      now: Date.now(),
      authenticated: t.session.authenticated,
      lastWelcomeAt: Ns(),
      quiet: r.quiet,
      browserOffline: typeof navigator < "u" && navigator.onLine === !1,
      hintSeen: this.#n.isSeen("search"),
      hidden: document.hidden,
      modifiers: {
        dark: t.theme === "dark",
        disguise: t.session.impersonating || t.session.rolePreview,
        reduced: window.matchMedia(St).matches,
        paused: r.paused || document.hidden
      }
    });
  }
  start() {
    this.#wt(), this.#tt();
  }
  /**
   * Everything after the first pack is in hand: the character is drawn, the Director is fed and the listeners are
   * on. A pack from the server makes this wait for it, so that the greeting does not go to a character that is not
   * there yet.
   */
  #it() {
    this.#V(), this.#h({ type: "tick" }), this.#M = this.#s.events.onAny(
      this.#a((s, a) => {
        Vs.has(s) && this.#h({ type: "event", name: s, payload: a });
      })
    ), this.#s.page !== null && this.#h({ type: "event", name: "page:enter", payload: { kind: this.#s.page } }), this.#E(window, "online", () => this.#h({ type: "online", online: !0 })), this.#E(window, "offline", () => this.#h({ type: "online", online: !1 })), this.#E(document, "visibilitychange", () => {
      this.#xt(), document.hidden || this.#et();
    });
    const t = window.matchMedia(St), e = this.#a(() => this.#h({ type: "modifier", name: "reduced", on: t.matches }));
    t.addEventListener("change", e), this.#O.push(() => t.removeEventListener("change", e));
    const n = { passive: !0, capture: !0 };
    this.#E(window, "pointermove", (s) => {
      this.#gt(), this.#Ft(s);
    }, n), this.#E(window, "pointerdown", () => this.#gt(), n), this.#E(window, "keydown", () => this.#gt(), n), this.#Et(), this.#i.notes?.pending === !0 && this.#dt(!1);
  }
  stop() {
    if (!this.#f) {
      this.#f = !0, this.#ft(), this.#M?.(), this.#M = null, this.#k++, this.#ht(), this.#vt(), this.#g?.disconnect(), this.#g = null, this.#R = null, this.#c?.disconnect(), this.#c = null, this.#P = null, this.#x !== null && clearTimeout(this.#x), this.#x = null, cancelAnimationFrame(this.#j), this.#y !== null && clearTimeout(this.#y), this.#y = null, this.#u !== null && clearTimeout(this.#u), this.#u = null, cancelAnimationFrame(this.#m);
      for (const t of this.#O.splice(0)) t();
      this.#N();
    }
  }
  /** What the person gets in the panel's life after the first config: a newer config of the same person. */
  apply(t, e = !1) {
    if (this.#f) return;
    e && (this.#p = 0);
    const n = It(t);
    this.#i = n, n.notes === null ? this.#ft() : n.notes.pending && this.#U && this.#dt(!1), this.#t.setBooks(n.phrases), this.#tt(), this.#wt(), this.#H = e;
    try {
      this.#n.reload({ api: Tt(n, this.#s), server: Lt(n), quietForced: n.quietForced, locked: n.locked }, e);
    } finally {
      this.#H = !0;
    }
    const s = this.#e;
    s !== null && (this.#st(s), s.setSize(n.size), s.setCapabilities(this.#Z()), s.setItems(this.#ut()), s.setPoke(this.#yt()), s.hidden = !this.#lt(), this.#G()), this.#h({ type: "tick" });
  }
  crash(t) {
    if (this.#_) return;
    this.#_ = !0;
    try {
      this.stop();
    } catch {
    }
    const e = t instanceof Error ? t.message : String(t);
    this.#s.warn(`The mascot stopped after an error: ${e}`), this.#o.crashed();
  }
  /** Every callback the runtime hands out goes through here, so that one failure ends the mascot and not the page. */
  #a(t) {
    return (...e) => {
      try {
        t(...e);
      } catch (n) {
        this.crash(n);
      }
    };
  }
  #E(t, e, n, s) {
    const a = this.#a(n);
    t.addEventListener(e, a, s), this.#O.push(() => t.removeEventListener(e, a, s));
  }
  /**
   * Puts the pack the config names in place. The built-in character is there at once, as it always was. Any other
   * comes from the server: until it has, the character is not drawn, and when it cannot be had (the server says
   * no, the answer is not a pack) the built-in one is drawn instead and the console says why.
   */
  #tt() {
    const t = this.#i.pack, e = t.url === null ? "" : `${t.url}|${t.renderer?.id ?? ""}|${t.renderer?.module ?? ""}`;
    if (e === this.#Y) return;
    this.#Y = e;
    const n = ++this.#D;
    if (t.url === null) {
      this.#Q(W, new U());
      return;
    }
    this.#at(t.url, t.renderer).then(
      this.#a(({ pack: s, renderer: a }) => {
        n === this.#D && this.#Q(s, a);
      }),
      this.#a((s) => {
        n === this.#D && this.#rt(`The pack ${t.id} was not loaded, the built-in one is shown: ${s instanceof Error ? s.message : String(s)}`);
      })
    );
  }
  /**
   * The pack and what draws it. The module of an adapter's renderer comes from the page's config and is fetched with
   * the pack, not after it; it is fetched only for a pack that needs it, and only from a path of this site (SAF-03).
   */
  async #at(t, e) {
    const n = e?.module ?? null, [s, a] = await Promise.all([
      this.#B(t),
      n === null ? Promise.resolve(null) : this.#K(n)
    ]);
    if (s.manifest.renderer === "svg") return { pack: s, renderer: new U() };
    if (e === null || e.id !== s.manifest.renderer)
      throw new Error(`the pack needs the renderer ${s.manifest.renderer}, which the page did not name`);
    if (a === null) throw new Error(`the module of the renderer ${e.id} is not a path of this site`);
    const r = js(s, a);
    if (r !== null) throw new Error(`the renderer ${e.id} does not support ${r}`);
    return { pack: s, renderer: a };
  }
  /** The built-in character stands in for one that cannot be drawn; the console says why, once. */
  #rt(t) {
    this.#s.warn(t), this.#Q(W, new U());
  }
  /** The first pack starts the mascot; a later one takes the place of the character that is drawn. */
  #Q(t, e) {
    if (!this.#f) {
      if (this.#N(), this.#A = t, this.#I = e, this.#t.setPack(t.manifest.phrases ?? {}), !this.#U) {
        this.#U = !0, this.#it();
        return;
      }
      this.#V(), this.#X();
    }
  }
  #V() {
    if (this.#e !== null || this.#f) return;
    Cs();
    const t = document.createElement("admin-mascot");
    t.onAction = this.#a((n) => this.#zt(n)), t.onSelect = this.#a((n) => this.#Dt(n)), t.onError = (n) => this.crash(n), t.onPoke = this.#a(() => this.#h({ type: "poke" })), t.onCardClose = this.#a(() => {
      this.#ht(), this.#vt();
      const n = this.#d;
      this.#d = null, n?.();
    }), t.onMove = this.#a((n) => this.#n.setCorner(n)), t.hidden = !this.#lt(), document.body.append(t);
    const e = {
      pack: this.#A,
      renderer: this.#I,
      corner: this.#n.corner,
      size: this.#i.size,
      prefs: this.#pt(),
      capabilities: this.#Z(),
      items: this.#ut(),
      styles: this.#l,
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
        support: this.#t.get("menu.support"),
        notes: this.#t.get("menu.notes")
      }
    };
    try {
      t.mount(e);
    } catch (n) {
      if (this.#A.manifest.renderer === "svg") throw n;
      try {
        t.destroy();
      } catch {
        t.remove();
      }
      this.#s.warn(`The renderer of the pack ${this.#A.manifest.id} failed, the built-in one is shown: ${n instanceof Error ? n.message : String(n)}`), this.#A = W, this.#I = new U(), this.#t.setPack(W.manifest.phrases ?? {}), this.#V();
      return;
    }
    this.#e = t, this.#z = null, t.setLifeOffsets(this.#F() * Ct, this.#F() * Ct), t.setPoke(this.#yt()), t.setDraggable(this.#n.canMove), t.render(this.#r.state, this.#r.modifiers), t.setConcern(lt(this.#r)), this.#G();
  }
  /** Reads the calendar again and shows what it says. */
  #et() {
    this.#C = it(this.#S()), this.#G();
  }
  #G() {
    const t = this.#W();
    this.#e === null || t === this.#z || (this.#z = t, this.#e.setSeason(t));
  }
  /**
   * R-19: the look of the season of today. The profile is the one the person chose, not the one the language lowers it
   * to: a look has no words, and it shows in every language. A tool is not asked for what it did not claim, and a pack
   * is not asked for a season it does not draw.
   */
  #W() {
    const t = this.#C;
    return t === null || this.#i.director.profile !== "lively" || this.#i.director.disabled.includes("seasons") || this.#I.capabilities.seasons !== !0 || !(this.#A.manifest.seasons ?? []).includes(t.id) ? null : t.id;
  }
  /** The season the festive remarks may be about (R-28): the one shown, in a language that has the remarks written. */
  #ot() {
    const t = this.#C;
    return t !== null && this.#W() === t.id && this.#t.native(`season.${t.id}.poke`) ? t : null;
  }
  /** Puts the character in the corner in force and lets it be taken from there only where the person may move it. */
  #st(t) {
    t.setCorner(this.#n.corner), t.setDraggable(this.#n.canMove), this.#X();
  }
  #N() {
    this.#e?.destroy(), this.#e = null;
  }
  #lt() {
    return this.#i.showOnLogin || this.#s.page !== null && this.#s.page !== "login";
  }
  #h(t) {
    if (this.#f) return;
    t.type === "event" && t.name === "page:enter" && (this.#C = it(this.#S()));
    const e = this.#r, n = xe(e, t, Date.now(), this.#St());
    if (this.#r = n.state, t.type === "event" && t.name === "auth:change" && !n.state.authenticated && (this.#i = { ...this.#i, menu: { items: [], dropped: 0 }, help: ee, api: null, screen: null, notes: null }, this.#ft()), this.#e !== null) {
      t.type === "event" && t.name === "page:enter" && (this.#e.hidden = !this.#lt(), this.#kt(!0), this.#e.setCapabilities(this.#Z()), this.#G()), t.type === "event" && t.name === "auth:change" && (this.#kt(), this.#e.setItems(this.#ut()), this.#e.setCapabilities(this.#Z())), (n.state.state !== e.state || !en(n.state, e)) && this.#e.render(n.state.state, n.state.modifiers);
      const s = lt(n.state);
      s !== lt(e) && this.#e.setConcern(s);
    }
    t.type === "event" && t.name === "toast" && this.#At();
    for (const s of n.effects) this.#Mt(s);
    this.#u !== null && clearTimeout(this.#u), this.#u = null, n.wakeAt !== null && (this.#u = setTimeout(
      this.#a(() => this.#h({ type: "tick" })),
      Math.max(0, n.wakeAt - Date.now()) + 5
    ));
  }
  /** The stack is the kit's; it is looked up when a toast appears and followed while it grows. */
  #At() {
    if (typeof ResizeObserver > "u") return;
    const t = document.querySelector(Ws);
    t === null || t === this.#R || (this.#g?.disconnect(), this.#R = t, this.#g = new ResizeObserver(this.#a(() => this.#X())), this.#g.observe(t), this.#X());
  }
  /**
   * The bar of unsaved changes comes and goes with the person's edits, which
   * the bus does not report: the page is looked at again after a burst of
   * changes, and the bar is followed while it stands (its size, the scroll).
   */
  #Et() {
    if (typeof MutationObserver > "u") return;
    const t = this.#a(() => {
      this.#x = null;
      const a = document.querySelector(Xs);
      a !== this.#P && (this.#c?.disconnect(), this.#c = null, this.#P = a, a !== null && typeof ResizeObserver < "u" && (this.#c = new ResizeObserver(this.#a(() => this.#X())), this.#c.observe(a))), this.#X();
    }), e = () => {
      this.#x === null && (this.#x = setTimeout(t, Bs));
    }, n = new MutationObserver(this.#a(e));
    n.observe(document.body, { childList: !0, subtree: !0 }), this.#O.push(() => n.disconnect());
    const s = () => {
      this.#P === null || this.#j !== 0 || (this.#j = requestAnimationFrame(this.#a(() => {
        this.#j = 0, this.#X();
      })));
    };
    this.#E(window, "scroll", s, { passive: !0, capture: !0 }), this.#E(window, "resize", s, { passive: !0 }), e();
  }
  /** Puts the character above whatever stands over its place: the toast stack, the bar of unsaved changes. */
  #X() {
    const t = this.#e;
    if (t === null) return;
    const e = t.naturalBox(), n = [];
    for (const s of [this.#R, this.#P]) {
      if (s === null || !s.isConnected) continue;
      const a = s.getBoundingClientRect();
      n.push({ left: a.left, right: a.right, top: a.top, height: a.height });
    }
    t.setLift(e === null ? 0 : Fs(n, e, Ys));
  }
  #Mt(t) {
    if (t.type === "persist") {
      Os(t.lastWelcomeAt);
      return;
    }
    if (t.type === "seen") {
      this.#n.markSeen(t.hint);
      return;
    }
    if (t.type === "move") {
      this.#e?.move(t.move);
      return;
    }
    if (t.type === "lens") {
      this.#e?.say(ye(this.#t, this.#s.locale, t.ms, t.timing), Qs, !0);
      return;
    }
    const e = (this.#s.user?.name ?? "").trim().split(/\s+/)[0] ?? "", n = this.#t.get(t.phrase, { name: e, key: Zs() }, this.#ct() !== "plain");
    this.#e?.say(n, void 0, t.phrase.startsWith("grumble.") || t.phrase.startsWith("season."));
  }
  /**
   * The profile in force. The remarks exist in the languages the package has
   * them in; in any other the lively profile is the calm one (CHR-09).
   */
  #ct() {
    const t = this.#i.director.profile;
    return t === "lively" && !this.#t.native("grumble.wait") ? "calm" : t;
  }
  #St() {
    return { ...this.#i.director, profile: this.#ct(), season: this.#ot() };
  }
  /** Whether the series of clicks on the character is counted: only where it can be answered. */
  #yt() {
    return this.#ct() === "lively" && !this.#i.director.disabled.includes("poke");
  }
  /** The project's items, only for a signed-in person: the server sends none to a guest, and a sign-out takes them away. */
  #ut() {
    return this.#r.authenticated ? Bt(this.#i.menu.items, this.#s.locale) : [];
  }
  /** The settings and the do-not-disturb items need the server and a person; the quiet item needs the administrator's leave (not silenced, not locked). */
  #Z() {
    const t = this.#r.authenticated && this.#n.remote, e = this.#i.screen, n = t && e !== null ? R(`${this.#s.base}/screens/${e}`, location.href) : null, s = this.#i.help, a = this.#r.authenticated;
    return {
      quiet: this.#n.canQuiet,
      dnd: t,
      settingsHref: n,
      hint: this.#bt(),
      ask: a && s.ask && s.api !== null,
      // The core before 1.86 has no `ctx.search`: there is nothing to open, so the item is not offered.
      search: a && s.search && this.#s.search !== void 0,
      support: a && s.support !== null ? oe(s.support, this.#s.locale, this.#t.get("menu.support")) : null,
      notes: a && this.#i.notes !== null
    };
  }
  /** The key of the screen the person is on, from the address of the page. */
  #nt() {
    return ie(location.pathname, this.#s.base);
  }
  #bt() {
    const t = this.#nt();
    return this.#r.authenticated && this.#i.help.api !== null && t !== null && this.#i.help.keys.includes(t);
  }
  /** The text of a hint is asked for only now, by the person's choice: the wiki changes between loads and the server checks the access each time. */
  #Ct() {
    const t = this.#i.help.api, e = this.#nt();
    if (t === null || e === null || !this.#bt()) return;
    const n = ++this.#k;
    ae(t, e, this.#s.locale).then(
      this.#a((s) => {
        n === this.#k && !this.#f && this.#Lt(s);
      })
    );
  }
  /** A hint that cannot be had (gone, closed, the network) is told as no hint: the card never says which. */
  #Lt(t) {
    const e = this.#e;
    if (e === null) return;
    const n = t?.url ?? null;
    e.showCard({
      title: t?.title ?? this.#t.get("menu.hint"),
      text: t?.text ?? this.#t.get("help.none"),
      ...n === null ? {} : { link: { href: n, label: this.#t.get("help.more"), external: Rt(n) } },
      closeLabel: this.#t.get("help.close")
    });
    const s = t?.point ?? null;
    s !== null && this.#Tt(s);
  }
  /** The ring follows the element while the card is open: it goes when the element is out of sight and comes back with it. */
  #Tt(t) {
    this.#ht();
    const e = ft(t);
    if (e === null) return;
    this.#e?.setRing(e);
    const n = this.#a(() => {
      this.#$ === 0 && (this.#$ = requestAnimationFrame(
        this.#a(() => {
          this.#$ = 0, this.#e?.setRing(ft(t));
        })
      ));
    }), s = { passive: !0, capture: !0 };
    window.addEventListener("scroll", n, s), window.addEventListener("resize", n, s), this.#L = () => {
      window.removeEventListener("scroll", n, s), window.removeEventListener("resize", n, s), cancelAnimationFrame(this.#$), this.#$ = 0;
    };
  }
  #ht() {
    this.#L?.(), this.#L = null;
  }
  #kt(t = !1) {
    this.#k++, (!t || this.#e?.ownCardOpen() !== !0) && this.#e?.closeCard();
  }
  /** The module of the notes is fetched when it is first needed: the item is chosen, or a reminder waits (NTE-10). */
  #dt(t) {
    if (this.#f || this.#i.notes === null || !this.#r.authenticated) return;
    if (this.#q !== null) {
      t && this.#q.open();
      return;
    }
    if (this.#v !== null) {
      this.#v.open ||= t;
      return;
    }
    const e = { open: t };
    this.#v = e, this.#b().then(
      this.#a((n) => {
        if (this.#v = null, !(this.#f || this.#i.notes === null || !this.#r.authenticated)) {
          if (typeof n.start != "function") throw new Error("the module of the notes has no start function");
          this.#q = n.start(this.#qt()), e.open && this.#q.open();
        }
      }),
      this.#a(() => {
        this.#v = null, e.open && this.#e?.say(this.#t.get("menu.notes-unavailable"));
      })
    );
  }
  #ft() {
    const t = this.#q;
    this.#q = null, this.#v = null, t?.stop();
  }
  /** What the module may use of the runtime. It gets no event, no state and no value of the panel (SAF-13). */
  #qt() {
    return {
      labels: {
        title: this.#t.get("menu.notes"),
        close: this.#t.get("help.close"),
        unavailable: this.#t.get("menu.notes-unavailable")
      },
      locale: () => this.#s.locale,
      call: (t, e, n) => Ls(this.#i.notes?.api ?? "", this.#s.locale, t, e, n),
      safe: (t) => this.#a(t),
      styles: (t) => {
        this.#l.push(t), this.#e?.addStyles(t);
      },
      card: (t) => {
        const e = [];
        this.#e?.showCard({ title: t.title, closeLabel: t.closeLabel, own: !0, body: (s) => e.push(s) });
        const n = e[0] ?? null;
        return n !== null && (this.#d = t.onClose), n;
      },
      closeCard: () => {
        this.#d !== null && this.#e?.closeCard();
      },
      layer: () => this.#e?.layer() ?? null,
      refocus: () => this.#e?.focusHome(),
      canNotify: () => {
        const t = this.#r;
        return t.authenticated && this.#e?.busy() === !1 && !j.has(t.state) && Date.now() >= t.silentUntil;
      }
    };
  }
  #Nt() {
    return {
      screen: this.#t.get("help.screen"),
      language: this.#t.get("help.language"),
      version: this.#t.get("help.version"),
      subject: this.#t.get("help.subject")
    };
  }
  /** The window of the consent: it lists what can go along before the person chooses, and nothing goes to a server of the package. */
  #Ot() {
    const t = this.#i.help.support;
    if (t === null || !this.#r.authenticated) return;
    const e = this.#Nt(), n = { screen: this.#nt(), locale: this.#s.locale, version: this.#i.help.version }, s = re(t, n, e);
    s !== null && this.#e?.showCard({
      title: this.#t.get("help.support-title"),
      consent: {
        text: this.#t.get("help.support-text"),
        details: Pt(n, e),
        attach: { href: s.attach, label: this.#t.get("help.attach") },
        plain: { href: s.plain, label: this.#t.get("help.plain") },
        external: s.external
      },
      closeLabel: this.#t.get("help.close")
    });
  }
  /** The card of a question: a field to type in. Nothing is asked until the person sends it. */
  #Rt() {
    const t = this.#i.help;
    !this.#r.authenticated || !t.ask || t.api === null || this.#e?.showCard({
      title: this.#t.get("ask.title"),
      ask: {
        label: this.#t.get("ask.label"),
        placeholder: this.#t.get("ask.placeholder"),
        send: this.#t.get("ask.send"),
        privacy: this.#t.get("ask.privacy"),
        onSend: (e) => this.#Pt(e)
      },
      closeLabel: this.#t.get("help.close")
    });
  }
  /**
   * One question at a time. The Director is told that the mascot is waiting, so that the character thinks with the
   * person and the lens keeps quiet about the mascot's own request. The text is passed to the call and kept nowhere.
   */
  #Pt(t) {
    const e = this.#i.help.api;
    if (e === null || this.#T !== null || !this.#r.authenticated || !this.#i.help.ask) return;
    const n = new AbortController();
    this.#T = n, this.#h({ type: "asking", on: !0 }), this.#e?.showAsk({ kind: "busy", text: this.#t.get("ask.sending") }), pe(e, t, this.#nt(), this.#s.locale, n.signal).then(
      this.#a((s) => {
        this.#T === n && (this.#T = null, this.#h({ type: "asking", on: !1 }), this.#e?.showAsk(this.#_t(s)));
      })
    );
  }
  #_t(t) {
    if (t.kind === "answer")
      return {
        kind: "answer",
        text: t.answer,
        note: this.#t.get("ask.note"),
        sourcesLabel: this.#t.get("ask.sources"),
        sources: t.sources
      };
    const e = this.#Z(), n = [];
    t.kind !== "limit" && (e.search === !0 && n.push({ id: "search", label: this.#t.get("menu.search") }), e.support != null && n.push({ id: "support", label: e.support }));
    const s = t.kind === "none" ? "ask.none" : t.kind === "limit" ? "ask.limit" : "ask.unavailable";
    return { kind: "failure", text: this.#t.get(s), actions: n };
  }
  /** Takes the question back: nothing waits for its answer any more. */
  #vt() {
    const t = this.#T;
    t !== null && (this.#T = null, t.abort(), this.#h({ type: "asking", on: !1 }));
  }
  /** The panel's own search opens; what is typed there is not known to the mascot (ADR-004). */
  #It() {
    this.#r.authenticated && this.#i.help.search && this.#s.search?.open();
  }
  #wt() {
    this.#i.menu.dropped > 0 && this.#s.warn(`${this.#i.menu.dropped} project menu item(s) were left out: over the limit of the menu.max_items setting.`);
  }
  /** Only the id of the item leaves the mascot; what to do about it is the project's script. */
  #Dt(t) {
    window.dispatchEvent(new CustomEvent(Ht, { detail: { id: t } }));
  }
  #zt(t) {
    t === "pause" ? this.#n.toggle("paused") : t === "quiet" ? this.#n.toggle("quiet") : t === "hide" ? this.#n.setHidden(!0) : t === "show" ? this.#$t() : t === "hint" ? this.#Ct() : t === "ask" ? this.#Rt() : t === "search" ? this.#It() : t === "support" ? this.#Ot() : t === "notes" ? this.#dt(!0) : this.#jt(t === "dnd-hour" ? Date.now() + Ks : tn());
  }
  /** The way back ends a do-not-disturb and a hide, whichever the person chose. */
  #$t() {
    this.#p > 0 && (this.#p = 0, this.#n.suspendUntil(null), this.#mt()), this.#n.view().hidden && this.#n.setHidden(!1);
  }
  /**
   * Do not disturb hides the character like "Hide" does, with the way back, until the time is up. Only the server
   * keeps it: after a reload the loader does not fetch the runtime before then (PRF-01).
   */
  #jt(t) {
    this.#n.suspendUntil(t), this.#p = t, this.#mt();
  }
  #mt() {
    this.#y !== null && clearTimeout(this.#y), this.#y = null;
    const t = this.#p - Date.now();
    t > 0 ? this.#y = setTimeout(
      this.#a(() => {
        this.#p = 0, this.#mt();
      }),
      t
    ) : this.#p = 0, this.#e?.setPrefs(this.#pt());
  }
  #pt(t = this.#n.view()) {
    return this.#p > 0 ? { ...t, hidden: !0 } : t;
  }
  #Ut(t) {
    this.#f || (this.#e?.setPrefs(this.#pt(t)), this.#e?.setCapabilities(this.#Z()), this.#e !== null && this.#st(this.#e), this.#h({ type: "quiet", on: t.quiet, announce: this.#H && this.#n.canQuiet }), this.#xt());
  }
  #xt() {
    this.#h({ type: "hidden", on: document.hidden }), this.#h({ type: "modifier", name: "paused", on: this.#n.view().paused || document.hidden });
  }
  #gt() {
    const t = Date.now();
    t - this.#w < Hs || (this.#w = t, this.#h({ type: "activity" }));
  }
  #Ft(t) {
    this.#J = { x: t.clientX, y: t.clientY }, !(this.#m !== 0 || this.#r.modifiers.reduced) && (this.#m = requestAnimationFrame(
      this.#a(() => {
        this.#m = 0;
        const e = this.#J, n = this.#e?.center() ?? null;
        if (e === null || n === null) return;
        const s = e.x - n.x, a = e.y - n.y, r = Math.hypot(s, a);
        if (r < 1) return this.#e?.look(0, 0);
        const o = Math.min(1, r / 160);
        this.#e?.look(s / r * o, a / r * o);
      })
    ));
  }
}
function tn() {
  const i = /* @__PURE__ */ new Date();
  return i.setHours(24, 0, 0, 0), i.getTime();
}
function lt(i) {
  return i.modifiers.concern ? we(i) : null;
}
function en(i, t) {
  return Object.keys(i.modifiers).every((n) => i.modifiers[n] === t.modifiers[n]);
}
function sn(i, t, e, n = {}) {
  const s = new Js(i, It(t), e, n);
  try {
    s.start();
  } catch (a) {
    s.crash(a);
  }
  return { stop: () => s.stop(), apply: (a, r) => s.apply(a, r) };
}
export {
  sn as start
};
