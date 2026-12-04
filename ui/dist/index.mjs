import { jsxs as a, Fragment as T, jsx as t } from "react/jsx-runtime";
import { useAppApi as se, useNotify as ae, useChatLauncher as re } from "@kirocrew/app-sdk";
import { PageHeader as ne, Card as N, CardTitle as k, Input as A, Btn as f, EmptyState as ie, StatCard as y, Badge as M } from "@kirocrew/app-sdk/ui";
import { useState as m, useMemo as le, useCallback as oe, useEffect as G } from "react";
const x = "/api/apps/crypt-keeper", j = (s) => `?repo=${encodeURIComponent(s)}`, F = { pass: "At rest", warn: "Restless", fail: "Risen" }, I = { pass: "ok", warn: "warn", fail: "err" };
function K(s) {
  const n = s == null ? void 0 : s.body;
  if (n)
    try {
      return JSON.parse(n).error ?? n;
    } catch {
      return n;
    }
  return s instanceof Error ? s.message : String(s);
}
function ce(s) {
  return s.map((n) => [n.date, n.title, n.note].filter(Boolean).join(" | ")).join(`
`);
}
function de(s) {
  return s.split(`
`).map((n) => n.trim()).filter(Boolean).map((n) => {
    const l = n.split("|").map((o) => o.trim());
    return l.length === 1 ? { date: "", title: l[0], note: "" } : /^\d{4}-\d{2}-\d{2}/.test(l[0]) ? { date: l[0], title: l[1] ?? "", note: l.slice(2).join(" | ") } : { date: "", title: l[0], note: l.slice(1).join(" | ") };
  });
}
function me({ grave: s, active: n, onPick: l }) {
  const i = s.last, o = i ? i.counts.fail ? "fail" : i.counts.warn ? "warn" : "pass" : "warn";
  return /* @__PURE__ */ a(
    "button",
    {
      type: "button",
      onClick: l,
      "aria-pressed": n,
      className: `text-left rounded-t-[40px] rounded-b-lg border px-4 pt-5 pb-3 min-h-[120px] transition-colors ${n ? "border-accent bg-bg-hover" : "border-border hover:bg-bg-hover"}`,
      children: [
        /* @__PURE__ */ t("div", { className: "text-xs text-muted mb-1", children: "Here lies" }),
        /* @__PURE__ */ t("div", { className: "font-semibold text-text truncate", children: (i == null ? void 0 : i.name) ?? s.repo.split(/[\\/]/).pop() }),
        /* @__PURE__ */ t("div", { className: "text-xs text-muted truncate mb-2", title: s.repo, children: s.repo }),
        /* @__PURE__ */ t(M, { variant: I[o], children: i ? F[o] : "Not checked" })
      ]
    }
  );
}
function pe({ rite: s }) {
  const [n, l] = m(s.status !== "pass"), i = s.details.length > 0 || !!s.fix;
  return /* @__PURE__ */ t("li", { className: "border-b border-border last:border-b-0 py-3", children: /* @__PURE__ */ a("div", { className: "flex items-start gap-3", children: [
    /* @__PURE__ */ t(M, { variant: I[s.status], children: F[s.status] }),
    /* @__PURE__ */ a("div", { className: "flex-1 min-w-0", children: [
      /* @__PURE__ */ t("div", { className: "font-medium text-text", children: s.title }),
      /* @__PURE__ */ t("div", { className: "text-sm text-muted", children: s.summary }),
      n && i && /* @__PURE__ */ a("div", { className: "mt-2 text-sm", children: [
        s.details.map((o, v) => /* @__PURE__ */ t("div", { className: "text-muted font-mono text-xs break-all", children: o }, v)),
        s.fix && /* @__PURE__ */ a("div", { className: "mt-1 text-text", children: [
          "What to do: ",
          s.fix
        ] })
      ] })
    ] }),
    i && /* @__PURE__ */ t(f, { onClick: () => l((o) => !o), "aria-expanded": n, children: n ? "Hide" : "Details" })
  ] }) });
}
function be() {
  const s = se(), n = ae(), { openChat: l } = re(), [i, o] = m(null), [v, C] = m(null), [S, _] = m(""), [B, q] = m("2026-10-30T09:00-07:00"), [W, J] = m("2026-12-04T14:00-08:00"), [b, E] = m(null), [H, w] = m(null), [h, L] = m(null), [P, D] = m(""), [$, O] = m(null), r = le(() => (i == null ? void 0 : i.find((e) => e.repo === v)) ?? null, [i, v]), U = oe(async () => {
    try {
      const e = await s.get(`${x}/graves`);
      o(e.graves), C((d) => {
        var u;
        return d ?? ((u = e.graves[0]) == null ? void 0 : u.repo) ?? null;
      }), w(null);
    } catch (e) {
      o([]), w(`The crypt did not answer: ${K(e)}`);
    }
  }, [s]);
  G(() => {
    U();
  }, [U]), G(() => {
    L(null), O(null), r && (D(ce(r.sessions ?? [])), s.get(`${x}/ledger${j(r.repo)}`).then(L).catch((e) => w(K(e))));
  }, [s, r == null ? void 0 : r.repo]);
  const R = (e) => o((d) => {
    const u = (d ?? []).filter((te) => te.repo !== e.repo);
    return [e, ...u];
  });
  async function g(e, d) {
    E(e), w(null);
    try {
      return await d();
    } catch (u) {
      w(K(u));
      return;
    } finally {
      E(null);
    }
  }
  const z = () => g("bury", async () => {
    var d;
    const e = await s.post(`${x}/graves`, { path: S, since: B || null, until: W || null });
    R(e), C(e.repo), _(""), n(`${((d = e.last) == null ? void 0 : d.name) ?? "Repo"} is in the crypt`, { type: "success" });
  }), Q = () => r && g("rite", async () => {
    const e = await s.post(`${x}/rite`, { repo: r.repo });
    R(e);
  }), V = () => r && g("forget", async () => {
    await s.del(`${x}/graves${j(r.repo)}`), o((e) => (e ?? []).filter((d) => d.repo !== r.repo)), C(null);
  }), X = () => r && g("sessions", async () => {
    const e = await s.post(`${x}/sessions`, { repo: r.repo, sessions: de(P) });
    R(e), n("Sessions saved", { type: "success" });
  }), Y = () => r && g("preview", async () => {
    O(await s.get(`${x}/epitaph${j(r.repo)}`));
  }), Z = () => r && g("write", async () => {
    const e = await s.post(`${x}/epitaph`, { repo: r.repo });
    n(`Written to ${e.written}`, { type: "success" });
  }), ee = () => r && l({
    agent: "crypt-keeper",
    message: `Run the rites on ${r.repo}` + (r.since ? ` for the window ${r.since} to ${r.until ?? "now"}` : "") + ". Then list my Kiro Crew sessions that built it, record them, and show me the proof file before writing it."
  }), c = (r == null ? void 0 : r.last) ?? null, p = h == null ? void 0 : h.inventory;
  return /* @__PURE__ */ a(T, { children: [
    /* @__PURE__ */ t(
      ne,
      {
        title: "Crypt Keeper",
        subtitle: "Checks a repo before you hand it in, and writes the proof of how Kiro built it."
      }
    ),
    /* @__PURE__ */ a("div", { className: "px-6 pb-10 overflow-y-auto flex-1 min-h-0 space-y-5", children: [
      /* @__PURE__ */ a(N, { children: [
        /* @__PURE__ */ t(k, { children: "Bring a repo to the crypt" }),
        /* @__PURE__ */ t("p", { className: "text-sm text-muted mb-3", children: "Give the folder of a git repo. Dates are the event window; every commit is checked against them. Nothing in the repo changes until you press Write the proof." }),
        /* @__PURE__ */ a("div", { className: "grid gap-2 md:grid-cols-[2fr_1fr_1fr_auto] items-end", children: [
          /* @__PURE__ */ a("label", { className: "text-xs text-muted", children: [
            "Repo folder",
            /* @__PURE__ */ t(A, { value: S, onChange: (e) => _(e.target.value), placeholder: "F:\\\\work\\\\my-app" })
          ] }),
          /* @__PURE__ */ a("label", { className: "text-xs text-muted", children: [
            "Window opens",
            /* @__PURE__ */ t(A, { value: B, onChange: (e) => q(e.target.value), placeholder: "2026-10-30T09:00-07:00" })
          ] }),
          /* @__PURE__ */ a("label", { className: "text-xs text-muted", children: [
            "Window closes",
            /* @__PURE__ */ t(A, { value: W, onChange: (e) => J(e.target.value), placeholder: "2026-12-04T14:00-08:00" })
          ] }),
          /* @__PURE__ */ t(f, { primary: !0, busy: b === "bury", disabled: !S.trim(), onClick: z, children: "Run the rites" })
        ] })
      ] }),
      H && /* @__PURE__ */ t("div", { role: "alert", className: "rounded-lg border border-danger px-4 py-3 text-sm text-danger", children: H }),
      i === null ? /* @__PURE__ */ t("p", { className: "text-sm text-muted", children: "Opening the crypt..." }) : i.length === 0 ? /* @__PURE__ */ t(
        ie,
        {
          icon: /* @__PURE__ */ t("span", { "aria-hidden": !0, children: "🪦" }),
          title: "The crypt is empty",
          subtitle: "Add a repo above. The Keeper checks secrets, the .kiro folder, the license, the dates and what judges will see."
        }
      ) : /* @__PURE__ */ t("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(180px,1fr))]", children: i.map((e) => /* @__PURE__ */ t(me, { grave: e, active: e.repo === v, onPick: () => C(e.repo) }, e.repo)) }),
      r && /* @__PURE__ */ a(T, { children: [
        /* @__PURE__ */ a("div", { className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(140px,1fr))]", children: [
          /* @__PURE__ */ t(y, { label: "At rest", value: (c == null ? void 0 : c.counts.pass) ?? "-", accent: !0 }),
          /* @__PURE__ */ t(y, { label: "Restless", value: (c == null ? void 0 : c.counts.warn) ?? "-" }),
          /* @__PURE__ */ t(y, { label: "Risen", value: (c == null ? void 0 : c.counts.fail) ?? "-" }),
          /* @__PURE__ */ t(y, { label: "Specs", value: (p == null ? void 0 : p.specs.length) ?? "-" }),
          /* @__PURE__ */ t(y, { label: "Hooks", value: (p == null ? void 0 : p.hooks.length) ?? "-" }),
          /* @__PURE__ */ t(y, { label: "Commits", value: (h == null ? void 0 : h.total_commits) ?? "-" })
        ] }),
        /* @__PURE__ */ a(N, { children: [
          /* @__PURE__ */ a("div", { className: "flex items-center justify-between gap-2 mb-1 flex-wrap", children: [
            /* @__PURE__ */ t(k, { children: "The rites" }),
            /* @__PURE__ */ a("div", { className: "flex gap-2", children: [
              /* @__PURE__ */ t(f, { busy: b === "rite", onClick: Q, children: "Check again" }),
              /* @__PURE__ */ t(f, { onClick: ee, children: "Ask the Keeper" }),
              /* @__PURE__ */ t(f, { danger: !0, busy: b === "forget", onClick: V, children: "Remove from crypt" })
            ] })
          ] }),
          c ? /* @__PURE__ */ a(T, { children: [
            /* @__PURE__ */ a("p", { className: "text-xs text-muted mb-2", children: [
              "Checked ",
              new Date(c.checked_at).toLocaleString()
            ] }),
            /* @__PURE__ */ t("ul", { children: c.rites.map((e) => /* @__PURE__ */ t(pe, { rite: e }, e.id)) })
          ] }) : /* @__PURE__ */ t("p", { className: "text-sm text-muted", children: "Not checked yet. Press Check again." })
        ] }),
        /* @__PURE__ */ a(N, { children: [
          /* @__PURE__ */ t(k, { children: "What .kiro says" }),
          h ? /* @__PURE__ */ a("div", { className: "grid gap-4 md:grid-cols-2 text-sm", children: [
            /* @__PURE__ */ a("div", { children: [
              /* @__PURE__ */ t("div", { className: "font-medium text-text mb-1", children: "Specs" }),
              p.specs.length === 0 && /* @__PURE__ */ t("div", { className: "text-muted", children: "No specs." }),
              p.specs.map((e) => /* @__PURE__ */ a("div", { className: "flex justify-between gap-2 py-0.5", children: [
                /* @__PURE__ */ t("span", { className: "font-mono text-xs truncate", children: e.name }),
                /* @__PURE__ */ t("span", { className: "text-muted text-xs", children: e.tasks_total ? `${e.tasks_done}/${e.tasks_total} tasks` : e.docs.join(", ") })
              ] }, e.name))
            ] }),
            /* @__PURE__ */ a("div", { className: "space-y-3", children: [
              /* @__PURE__ */ a("div", { children: [
                /* @__PURE__ */ t("div", { className: "font-medium text-text mb-1", children: "Steering" }),
                p.steering.map((e) => /* @__PURE__ */ t("div", { className: "text-muted", children: e.title }, e.name))
              ] }),
              /* @__PURE__ */ a("div", { children: [
                /* @__PURE__ */ t("div", { className: "font-medium text-text mb-1", children: "Hooks" }),
                p.hooks.map((e) => /* @__PURE__ */ t("div", { className: "text-muted font-mono text-xs", children: e.name }, e.name))
              ] }),
              /* @__PURE__ */ a("div", { children: [
                /* @__PURE__ */ t("div", { className: "font-medium text-text mb-1", children: "Commits by day" }),
                /* @__PURE__ */ t("div", { className: "flex items-end gap-1 h-16", "aria-label": "Commits by day", children: h.days.map((e) => {
                  const d = Math.max(...h.days.map((u) => u.commits));
                  return /* @__PURE__ */ t(
                    "div",
                    {
                      title: `${e.day}: ${e.commits}`,
                      className: "flex-1 min-w-[6px] rounded-t bg-accent",
                      style: { height: `${Math.max(6, e.commits / d * 100)}%` }
                    },
                    e.day
                  );
                }) })
              ] })
            ] })
          ] }) : /* @__PURE__ */ t("p", { className: "text-sm text-muted", children: "Reading the .kiro folder..." })
        ] }),
        /* @__PURE__ */ a(N, { children: [
          /* @__PURE__ */ t(k, { children: "Kiro Crew sessions that built it" }),
          /* @__PURE__ */ t("p", { className: "text-sm text-muted mb-2", children: "One per line: date | title | what it built. Only titles and dates go into the proof, never chat text. Ask the Keeper to fill this from your session history." }),
          /* @__PURE__ */ t(
            "textarea",
            {
              value: P,
              onChange: (e) => D(e.target.value),
              rows: 6,
              "aria-label": "Kiro Crew sessions",
              className: "w-full rounded-lg border border-border bg-bg p-3 font-mono text-xs text-text",
              placeholder: "2026-12-04 | Haunted hour | timeline dial, ghost trails"
            }
          ),
          /* @__PURE__ */ t("div", { className: "mt-2", children: /* @__PURE__ */ t(f, { busy: b === "sessions", onClick: X, children: "Save sessions" }) })
        ] }),
        /* @__PURE__ */ a(N, { children: [
          /* @__PURE__ */ a("div", { className: "flex items-center justify-between gap-2 mb-2 flex-wrap", children: [
            /* @__PURE__ */ t(k, { children: "The proof" }),
            /* @__PURE__ */ a("div", { className: "flex gap-2", children: [
              /* @__PURE__ */ t(f, { busy: b === "preview", onClick: Y, children: "Preview" }),
              /* @__PURE__ */ t(f, { primary: !0, busy: b === "write", disabled: !$, onClick: Z, children: "Write the proof" })
            ] })
          ] }),
          $ ? /* @__PURE__ */ a(T, { children: [
            /* @__PURE__ */ a("p", { className: "text-xs text-muted mb-2", children: [
              "Will be written to ",
              $.target
            ] }),
            /* @__PURE__ */ t("pre", { className: "max-h-96 overflow-auto rounded-lg border border-border bg-bg p-3 text-xs whitespace-pre-wrap text-text", children: $.markdown })
          ] }) : /* @__PURE__ */ t("p", { className: "text-sm text-muted", children: "Preview it first. Write is only enabled after you have read it." })
        ] })
      ] })
    ] })
  ] });
}
export {
  be as default
};
