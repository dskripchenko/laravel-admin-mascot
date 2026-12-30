const $ = "(min-width: 768px)";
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
  let s = u(e.config), c = null, l = null, i = null, o = null, a = null, h = !1, f = !1, p = !1;
  const g = matchMedia($), R = () => e.session.authenticated ? s : { ...s, api: null, screen: null, menu: null, hidden_until: null, paused: !1, seen: [] }, d = () => {
    l?.stop(), l = null;
  }, A = {
    crashed() {
      f = !0, d();
    }
  }, E = () => {
    c !== null || i !== null || (i = k(() => {
      t().then(
        (n) => {
          i = null, c = n, r();
        },
        (n) => {
          i = null, f = !0, e.warn(`The mascot could not be loaded: ${n instanceof Error ? n.message : String(n)}`);
        }
      );
    }));
  };
  function r() {
    if (p || f) return;
    o !== null && clearTimeout(o), o = null;
    const n = R(), m = typeof n.hidden_until == "number" ? n.hidden_until : 0, w = h;
    if (h = !1, !(n.enabled === !0 && g.matches && (e.session.authenticated || n.show_on_login === !0))) return d();
    const T = m - Date.now();
    if (T > 0) {
      d(), o = setTimeout(r, Math.min(T, 2147483647));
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
        const m = await fetch(n, {
          credentials: "same-origin",
          headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", "X-Admin-Locale": e.locale }
        });
        if (!m.ok || p) return;
        const w = u(u(u(await m.json()).payload).prefs);
        s = { ...s, ...w }, h = !0, r();
      } catch {
      }
  }, M = () => {
    const n = s.screen;
    return typeof n == "string" && location.pathname.replace(/\/+$/, "") === `${e.base}/screens/${n}`;
  }, b = (n) => {
    !n.ok || !M() || (a !== null && clearTimeout(a), a = setTimeout(() => {
      I();
    }, 400));
  }, L = () => {
    s = u(e.config), r();
  }, N = [
    e.events.on("auth:change", r),
    e.events.on("config:change", L),
    e.events.on("request:end", b)
  ];
  return g.addEventListener("change", r), r(), () => {
    p = !0;
    for (const n of N) n();
    g.removeEventListener("change", r), o !== null && clearTimeout(o), a !== null && clearTimeout(a), i?.(), d();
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
