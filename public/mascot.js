const N = "(min-width: 768px)";
const v = /^mascot(-[a-z0-9_-]{1,62})?$/, S = /^\/(?!\/)[^\s\\\x00-\x1f\x7f]*$/;
function u(e) {
  return typeof e == "object" && e !== null && !Array.isArray(e) ? e : {};
}
function k(e) {
  if (typeof requestIdleCallback == "function") {
    const s = requestIdleCallback(e, { timeout: 2e3 });
    return () => cancelIdleCallback(s);
  }
  const t = setTimeout(e, 200);
  return () => clearTimeout(t);
}
function q(e, t) {
  let s = u(e.config), c = null, l = null, i = null, r = null, a = null, m = !1, f = !1, p = !1;
  const g = matchMedia(N), R = () => e.session.authenticated ? s : { ...s, api: null, screen: null, menu: null, help: null, notes: null, hidden_until: null, paused: !1, seen: [] }, d = () => {
    l?.stop(), l = null;
  }, A = {
    crashed() {
      f = !0, d();
    }
  }, E = () => {
    c !== null || i !== null || (i = k(() => {
      t().then(
        (n) => {
          i = null, c = n, o();
        },
        (n) => {
          i = null, f = !0, e.warn(`The mascot could not be loaded: ${n instanceof Error ? n.message : String(n)}`);
        }
      );
    }));
  };
  function o() {
    if (p || f) return;
    r !== null && clearTimeout(r), r = null;
    const n = R(), h = typeof n.hidden_until == "number" ? n.hidden_until : 0, w = m;
    if (m = !1, !(n.enabled === !0 && g.matches && (e.session.authenticated || n.show_on_login === !0))) return d();
    const T = h - Date.now();
    if (T > 0) {
      d(), r = setTimeout(o, Math.min(T, 2147483647));
      return;
    }
    if (l !== null) return l.apply(n, w);
    if (c === null) return E();
    try {
      l = c.start(e, n, A);
    } catch (_) {
      f = !0, e.warn(`The mascot stopped after an error: ${_ instanceof Error ? _.message : String(_)}`);
    }
  }
  const I = async () => {
    const n = s.api;
    if (!(typeof n != "string" || !S.test(n) || !e.session.authenticated))
      try {
        const h = await fetch(`${n}/show`, {
          credentials: "same-origin",
          headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", "X-Admin-Locale": e.locale }
        });
        if (!h.ok || p) return;
        const w = u(u(u(await h.json()).payload).prefs);
        s = { ...s, ...w }, m = !0, o();
      } catch {
      }
  }, M = () => {
    const n = s.screen;
    return typeof n == "string" && location.pathname.replace(/\/+$/, "") === `${e.base}/screens/${n}`;
  }, $ = (n) => {
    !n.ok || !M() || (a !== null && clearTimeout(a), a = setTimeout(() => {
      I();
    }, 400));
  }, b = () => {
    s = u(e.config), o();
  }, L = [
    e.events.on("auth:change", o),
    e.events.on("config:change", b),
    e.events.on("request:end", $)
  ];
  return g.addEventListener("change", o), o(), () => {
    p = !0;
    for (const n of L) n();
    g.removeEventListener("change", o), r !== null && clearTimeout(r), a !== null && clearTimeout(a), i?.(), d();
  };
}
function P(e, t) {
  return { name: t, api: 1, install: (s) => q(s, e) };
}
function j(e) {
  try {
    const t = new URL(e).searchParams.get("plugin");
    return t !== null && v.test(t) ? t : "mascot";
  } catch {
    return "mascot";
  }
}
function D(e) {
  const t = new URL(e);
  return new URL(`mascot-runtime.js${t.search}`, t).href;
}
const y = import.meta.url;
(window.__ADMIN_PLUGINS__ ??= []).push(
  P(() => import(
    /* @vite-ignore */
    D(y)
  ), j(y))
);
export {
  P as makePlugin,
  j as pluginName,
  D as runtimeUrl
};
