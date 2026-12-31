function d(t, o = {}, ...s) {
  const i = document.createElement(t);
  for (const [a, m] of Object.entries(o)) i.setAttribute(a, m);
  return i.append(...s.filter((a) => a !== !1 && a !== null && a !== "")), i;
}
const $ = (t) => String(t).padStart(2, "0");
function Y(t) {
  const o = new Date(t);
  return `${o.getFullYear()}-${$(o.getMonth() + 1)}-${$(o.getDate())}T${$(o.getHours())}:${$(o.getMinutes())}`;
}
function F(t) {
  const o = t === "" ? NaN : new Date(t).getTime();
  return Number.isNaN(o) ? null : new Date(o).toISOString();
}
function q(t, o) {
  try {
    return new Intl.DateTimeFormat(o, { dateStyle: "short", timeStyle: "short" }).format(t);
  } catch {
    return new Date(t).toLocaleString();
  }
}
function K(t, o) {
  const s = new Date(o);
  return t === "10m" ? s.setTime(o + 10 * 6e4) : t === "1h" ? s.setTime(o + 60 * 6e4) : (s.setDate(s.getDate() + 1), s.setHours(9, 0, 0, 0)), s.toISOString();
}
const I = (t) => typeof t == "string" ? t : null, G = (t, o) => typeof t == "number" && t > 0 ? t : o, U = (t) => [...t].length;
function H(t) {
  if (typeof t != "object" || t === null) return null;
  const o = t;
  return typeof o.id != "number" ? null : {
    id: o.id,
    title: I(o.title),
    text: I(o.text),
    remind_at: I(o.remind_at),
    reminded: o.reminded === !0,
    unreadable: o.unreadable === !0
  };
}
function X(t, o) {
  let s = null, i = [], a = { limit: 20, textMax: 300 }, m = "", k = !1, y = 0, E = [];
  const L = (n, u, p = !1) => {
    const b = d("button", { type: "button", class: "note-btn", "data-testid": u }, n);
    return p && b.setAttribute("data-primary", ""), b;
  }, T = (n) => (n.disabled = k, E.push(n), n), O = (n = "") => d("p", { class: "note-error", role: "alert", "data-testid": "mascot-notes-error" }, n);
  function A(n) {
    const u = n.payload, p = typeof u?.message == "string" ? u.message : "";
    if (n.status === 429) return t.t("error.throttle");
    if (n.status === 403 && u?.errorKey === "demo_readonly") {
      k = !0;
      for (const b of E) b.disabled = !0;
      return p || t.t("error.save");
    }
    return n.status === 422 && p !== "" ? p : t.t("error.save");
  }
  function j(n) {
    if (n.remind_at === null) return "";
    const u = Date.parse(n.remind_at);
    return n.reminded || u <= t.now() ? t.t("time_passed") : t.t("remind_at", { time: q(u, t.kit.locale()) });
  }
  function C(n = !1) {
    if (s === null) return;
    E = [];
    const u = d("input", {
      type: "search",
      class: "note-input",
      "data-testid": "mascot-notes-filter",
      "aria-label": t.t("filter"),
      placeholder: t.t("filter")
    });
    u.value = m, u.hidden = i.length === 0;
    const p = d("ul", { class: "notes", "aria-label": t.t("list"), "data-testid": "mascot-notes-list" }), b = d("p", { class: "note-muted", "data-testid": "mascot-notes-empty" }), g = () => {
      const r = m.trim().toLowerCase(), l = i.filter((c) => r === "" || `${c.title ?? ""}
${c.text ?? ""}`.toLowerCase().includes(r));
      p.replaceChildren(
        ...l.map((c) => {
          const v = d(
            "button",
            { type: "button", class: "note", "data-testid": "mascot-notes-item", "data-id": String(c.id) },
            d("span", { class: "note-title" }, c.unreadable ? t.t("unreadable") : c.title ?? ""),
            d("span", { class: "note-muted" }, c.unreadable ? "" : j(c))
          );
          return v.addEventListener("click", t.kit.safe(() => M(c))), d("li", {}, v);
        })
      ), p.hidden = l.length === 0, b.hidden = l.length > 0, b.textContent = i.length === 0 ? t.t("empty") : t.t("nothing_found");
    };
    u.addEventListener("input", t.kit.safe(() => {
      m = u.value, g();
    }));
    const e = T(L(t.t("new"), "mascot-notes-new", !0));
    i.length >= a.limit && (e.disabled = !0), e.addEventListener("click", t.kit.safe(() => M(null))), s.replaceChildren(
      u,
      p,
      b,
      d("div", { class: "note-row" }, e, d("span", { class: "note-muted" }, t.t("count", { n: i.length, max: a.limit }))),
      d("p", { class: "note-muted", "data-testid": "mascot-notes-footer" }, t.t("footer"))
    ), g(), n && e.focus();
  }
  function M(n) {
    if (s === null) return;
    E = [];
    const u = s, p = O(), b = n?.unreadable === !0, g = [];
    let e = null, r = null, l = "";
    if (b)
      g.push(d("p", { class: "note-muted" }, t.t("unreadable")));
    else {
      const f = d("textarea", { class: "note-input", rows: "5", "aria-describedby": "note-hint note-count", "data-testid": "mascot-notes-text" });
      f.value = n?.text ?? "";
      const x = d("p", { id: "note-count", class: "note-muted", "data-testid": "mascot-notes-count" }), S = () => {
        const P = U(f.value.trim());
        x.textContent = t.t("counter", { n: P, max: a.textMax }), x.toggleAttribute("data-over", P > a.textMax);
      };
      f.addEventListener("input", t.kit.safe(() => {
        S(), p.textContent = "";
      })), S();
      const D = d("input", { type: "datetime-local", class: "note-input", "data-testid": "mascot-notes-remind" });
      D.value = n !== null && n.remind_at !== null ? Y(Date.parse(n.remind_at)) : "", l = D.value;
      const R = L(t.t("remind_clear"), "mascot-notes-remind-clear");
      R.addEventListener("click", t.kit.safe(() => {
        D.value = "", D.focus();
      })), e = f, r = D, g.push(
        d("label", { class: "note-field" }, t.t("text"), f),
        d("p", { id: "note-hint", class: "note-muted", "data-testid": "mascot-notes-privacy" }, t.t("text_hint")),
        x,
        d("label", { class: "note-field" }, t.t("remind"), D),
        d("div", { class: "note-row" }, R)
      );
    }
    const c = b ? null : T(L(t.t("save"), "mascot-notes-save", !0)), v = L(t.t("cancel"), "mascot-notes-cancel"), _ = n === null ? null : T(L(t.t("delete"), "mascot-notes-delete")), w = (f) => {
      for (const x of E) x.disabled = f || k;
    }, h = () => s !== u;
    c?.addEventListener("click", t.kit.safe(() => {
      if (e === null || r === null) return;
      const f = { text: e.value };
      n === null ? f.remind_at = F(r.value) : (f.id = n.id, r.value !== l && (f.remind_at = F(r.value))), w(!0), t.run(
        t.call(n === null ? "POST" : "PUT", n === null ? "store" : "update", f).then((x) => {
          if (h()) return;
          const S = x.status === 200 ? H(x.payload?.note) : null;
          if (S === null) {
            w(!1), p.textContent = A(x);
            return;
          }
          i = [S, ...i.filter((D) => D.id !== S.id)], o(i), C(!0);
        })
      );
    }));
    let N = !1;
    if (_ !== null && n !== null) {
      const f = n.id;
      _.addEventListener("click", t.kit.safe(() => {
        if (!N) {
          N = !0, _.setAttribute("data-confirm", ""), p.textContent = t.t("delete_confirm");
          return;
        }
        w(!0), t.run(
          t.call("DELETE", "destroy", { id: f }).then((x) => {
            if (!h()) {
              if (x.status !== 200 && x.status !== 404) {
                w(!1), p.textContent = A(x);
                return;
              }
              i = i.filter((S) => S.id !== f), o(i), C(!0);
            }
          })
        );
      }));
    }
    v.addEventListener("click", t.kit.safe(() => C(!0))), u.replaceChildren(...g, p, d("div", { class: "note-row" }, ...[c, v, _].filter((f) => f !== null))), (e ?? v).focus();
  }
  async function z(n, u) {
    const p = await t.call("GET", "index");
    if (n !== y || s === null) return;
    const b = p.payload;
    if (p.status !== 200 || b === null) {
      s.replaceChildren(O(p.status === 429 ? t.t("error.throttle") : t.t("error.load")));
      return;
    }
    t.adopt(b.texts), a = { limit: G(b.limit, 20), textMax: G(b.text_max, 300) }, i = Array.isArray(b.notes) ? b.notes.map(H).filter((e) => e !== null) : [], o(i);
    const g = u === void 0 ? void 0 : i.find((e) => e.id === u);
    g === void 0 ? C() : M(g);
  }
  return {
    open(n) {
      const u = t.kit.card({
        title: t.kit.labels.title,
        closeLabel: t.kit.labels.close,
        onClose: () => {
          s === u && (s = null, i = [], m = "", y++);
        }
      });
      if (s = u, u === null) return;
      const p = ++y;
      u.append(d("p", { class: "note-muted" }, "…")), t.run(z(p, n));
    },
    stop() {
      y++, s !== null && t.kit.closeCard(), s = null;
    }
  };
}
const Z = `
.card[data-own] { width: min(340px, calc(100vw - 32px)); }
.card-body { display: flex; flex-direction: column; gap: 8px; }
.note-field { display: flex; flex-direction: column; gap: 4px; font-weight: 500; }
.note-input {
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
.note-input:focus-visible,
.note:focus-visible,
.note-btn:focus-visible {
  outline: 2px solid var(--uid-color-focus-ring, var(--uid-color-primary, #0d9488));
  outline-offset: 2px;
}
.notes {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 240px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.note {
  all: unset;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-md, 6px);
  cursor: pointer;
}
.note:hover { background: var(--uid-color-surface-hover, rgb(0 0 0 / 0.05)); }
.note-title { font-weight: 500; overflow-wrap: anywhere; }
.note-muted { margin: 0; font-size: 0.9em; color: var(--uid-color-text-secondary, #52525b); }
.note-muted[data-over] { color: var(--uid-color-danger, #dc2626); }
.note-error { margin: 0; color: var(--uid-color-danger, #dc2626); overflow-wrap: anywhere; }
.note-error:empty { display: none; }
.note-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.note-btn {
  all: unset;
  box-sizing: border-box;
  display: inline-block;
  padding: 5px 10px;
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-md, 6px);
  cursor: pointer;
}
.note-btn:hover { background: var(--uid-color-surface-hover, rgb(0 0 0 / 0.05)); }
.note-btn[data-primary] {
  border-color: transparent;
  background: var(--uid-color-primary, #0d9488);
  color: var(--uid-color-primary-contrast, #fff);
}
.note-btn[data-confirm] { border-color: var(--uid-color-danger, #dc2626); color: var(--uid-color-danger, #dc2626); }
.note-btn:disabled { opacity: 0.5; cursor: default; }

/* A reminder stands beside the character, not over it: the card of the notes and the bubble keep their places. */
.reminders {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(300px, calc(100vw - 32px));
  pointer-events: none;
}
:host([data-corner^="bottom"]) .reminders { bottom: 0; }
:host([data-corner^="top"]) .reminders { top: 0; }
:host([data-corner$="right"]) .reminders { right: calc(100% + 8px); }
:host([data-corner$="left"]) .reminders { left: calc(100% + 8px); }
.reminder {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  background: var(--uid-color-surface-raised, #fff);
  border: 1px solid var(--uid-color-border, #e4e4e7);
  border-radius: var(--uid-radius-lg, 10px);
  box-shadow: var(--uid-shadow-md, 0 4px 12px rgb(0 0 0 / 0.08));
  pointer-events: auto;
}
.reminder-title { font-weight: 600; overflow-wrap: anywhere; }
`;
function B(t) {
  let o = 0, s = {};
  const i = {
    title: t.labels.title,
    close: t.labels.close,
    "error.load": t.labels.unavailable,
    "error.save": t.labels.unavailable,
    "error.throttle": t.labels.unavailable
  };
  return {
    kit: t,
    call: (a, m, k) => t.call(a, m, k),
    now: () => Date.now() + o,
    clock(a) {
      const m = typeof a == "string" ? Date.parse(a) : NaN;
      Number.isNaN(m) || (o = m - Date.now());
    },
    adopt(a) {
      if (typeof a != "object" || a === null) return;
      const m = {};
      for (const [k, y] of Object.entries(a)) typeof y == "string" && (m[k] = y);
      Object.keys(m).length > 0 && (s = m);
    },
    t: (a, m = {}) => (s[a] ?? i[a] ?? "").replace(/:(\w+)/g, (k, y) => y in m ? String(m[y]) : k),
    run(a) {
      a.catch(
        t.safe((m) => {
          throw m;
        })
      );
    }
  };
}
const J = 2 ** 31 - 1, Q = 3e3, V = 3e4, W = [
  ["10m", "reminder.snooze_10", "mascot-reminder-snooze-10m"],
  ["1h", "reminder.snooze_hour", "mascot-reminder-snooze-1h"],
  ["tomorrow", "reminder.snooze_tomorrow", "mascot-reminder-snooze-tomorrow"]
];
function tt(t, o) {
  let s = [], i = null, a = !1, m = !1, k = !1;
  const y = /* @__PURE__ */ new Set(), E = (e) => {
    i !== null && clearTimeout(i), i = setTimeout(t.kit.safe(O), Math.min(Math.max(0, e), J));
  }, L = () => {
    i !== null && clearTimeout(i), i = null;
    const e = s[0];
    !a && e !== void 0 && E(e.at - t.now());
  }, T = (e) => {
    s = e.sort((r, l) => r.at - l.at || r.id - l.id), L();
  };
  function O() {
    i = null, document.hidden || A();
  }
  function A() {
    if (a || k) return;
    const e = t.now(), r = s.filter((l) => l.at <= e);
    if (r.length === 0) return L();
    if (!t.kit.canNotify()) return E(Q);
    k = !0, t.run(j(r));
  }
  async function j(e) {
    const r = e.map((h) => h.id), l = await t.call("POST", "claim", { ids: r });
    if (k = !1, a) return;
    const c = l.status === 200 ? l.payload?.claimed : null, v = Array.isArray(c) ? c : null;
    if (v === null && (l.status === 0 || l.status === 429 || l.status >= 500)) return E(V);
    if (s = s.filter((h) => !r.includes(h.id)), L(), v === null) return;
    const _ = new Set(e.filter((h) => h.late).map((h) => h.id));
    let w = 0;
    for (const h of v) {
      const N = typeof h == "object" && h !== null ? h : {}, f = N.id;
      typeof f == "number" && (_.has(f) ? w++ : u(f, typeof N.title == "string" ? N.title : null));
    }
    w > 0 && p(w);
  }
  function C(e) {
    const r = t.kit.layer();
    return r === null ? !1 : (r.append(e), y.add(e), !0);
  }
  const M = (e) => e.contains(e.getRootNode().activeElement), z = (e, r = M(e)) => {
    e.remove(), y.delete(e), r && t.kit.refocus();
  }, n = (e, r, l) => {
    const c = d("button", { type: "button", class: "note-btn", "data-testid": r }, e);
    return c.addEventListener("click", t.kit.safe(l)), c;
  };
  function u(e, r) {
    const l = d("p", { class: "note-error" }), c = d(
      "div",
      { class: "reminder", "data-testid": "mascot-reminder", "data-id": String(e) },
      r !== null && d("div", { class: "note-muted" }, t.t("reminder.title")),
      d("div", { class: "reminder-title", "data-testid": "mascot-reminder-title" }, r ?? t.t("reminder.title")),
      l
    ), v = W.map(
      ([_, w, h]) => n(t.t(w), h, () => {
        const N = M(c);
        for (const x of v) x.disabled = !0;
        const f = K(_, t.now());
        t.run(
          t.call("POST", "snooze", { id: e, at: f }).then((x) => {
            if (!a) {
              if (x.status === 200) {
                z(c, N), T([...s.filter((S) => S.id !== e), { id: e, at: Date.parse(f), late: !1 }]);
                return;
              }
              for (const S of v) S.disabled = !1;
              l.textContent = x.status === 429 ? t.t("error.throttle") : t.t("error.save");
            }
          })
        );
      })
    );
    c.append(
      d("div", { class: "note-row" }, ...v),
      d(
        "div",
        { class: "note-row" },
        n(t.t("reminder.open"), "mascot-reminder-open", () => {
          z(c), o(e);
        }),
        n(t.t("reminder.close"), "mascot-reminder-close", () => z(c))
      )
    ), C(c);
  }
  function p(e) {
    const r = d("div", { class: "reminder", "data-testid": "mascot-reminder-summary" }, d("div", { class: "reminder-title" }, t.t("missed.text", { n: e })));
    r.append(
      d(
        "div",
        { class: "note-row" },
        n(t.t("missed.open"), "mascot-reminder-open", () => {
          z(r), o();
        }),
        n(t.t("missed.close"), "mascot-reminder-close", () => z(r))
      )
    ), C(r);
  }
  async function b() {
    const e = await t.call("GET", "due"), r = e.payload;
    if (a || e.status !== 200 || r === null || !Array.isArray(r.reminders)) return;
    m = !0, t.adopt(r.texts), t.clock(r.now);
    const l = t.now(), c = [];
    for (const v of r.reminders) {
      const _ = typeof v == "object" && v !== null ? v : {}, w = typeof _.at == "string" ? Date.parse(_.at) : NaN;
      typeof _.id == "number" && !Number.isNaN(w) && c.push({ id: _.id, at: w, late: w <= l });
    }
    T(c);
  }
  const g = () => {
    document.hidden || a || (m ? A() : t.run(b()));
  };
  return document.addEventListener("visibilitychange", g), window.addEventListener("focus", g), t.run(b()), {
    replace(e) {
      const r = new Map(s.map((l) => [l.id, l.late]));
      T(
        e.filter((l) => l.remind_at !== null && !l.reminded).map((l) => ({ id: l.id, at: Date.parse(l.remind_at ?? ""), late: r.get(l.id) ?? !1 })).filter((l) => !Number.isNaN(l.at))
      );
    },
    stop() {
      a = !0, i !== null && clearTimeout(i), i = null, document.removeEventListener("visibilitychange", g), window.removeEventListener("focus", g);
      for (const e of y) e.remove();
      y.clear();
    }
  };
}
function et(t) {
  const o = B(t);
  t.styles(Z);
  const s = tt(o, (a) => i.open(a)), i = X(o, (a) => s.replace(a));
  return {
    open: (a) => i.open(a),
    stop() {
      s.stop(), i.stop();
    }
  };
}
export {
  et as start
};
