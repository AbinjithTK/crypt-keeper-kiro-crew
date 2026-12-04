import { jsxs as s, Fragment as _, jsx as e } from "react/jsx-runtime";
import { useAppApi as V, useNotify as z, useChatLauncher as Q } from "@kirocrew/app-sdk";
import { PageHeader as le, Card as T, CardTitle as S, Input as L, Btn as h, EmptyState as oe, StatCard as $, Badge as B } from "@kirocrew/app-sdk/ui";
import { useState as p, useMemo as ce, useCallback as de, useEffect as H } from "react";
const I = (a) => `${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
function K({ text: a, label: n = "Copy" }) {
  const [c, l] = p(!1);
  return /* @__PURE__ */ e(h, { onClick: () => {
    navigator.clipboard.writeText(a).then(() => {
      l(!0), setTimeout(() => l(!1), 1500);
    });
  }, children: c ? "Copied" : n });
}
function me({ repo: a, busy: n, run: c }) {
  const l = V(), m = z(), { openChat: y } = Q(), [o, C] = p(null), [N, R] = p("angle"), [w, A] = p("voice"), j = (r) => c("kit", async () => {
    C(await l.get(`${f}/demo${D(a)}&style=${N}${r ? "&draft=1" : ""}`));
  });
  return H(() => {
    C(null);
  }, [a]), /* @__PURE__ */ s(T, { children: [
    /* @__PURE__ */ s("div", { className: "flex items-center justify-between gap-2 mb-2 flex-wrap", children: [
      /* @__PURE__ */ e(S, { children: "Demo kit" }),
      /* @__PURE__ */ s("div", { className: "flex gap-2 flex-wrap items-center", children: [
        /* @__PURE__ */ s("label", { className: "text-xs text-muted flex items-center gap-1", children: [
          "Tags",
          /* @__PURE__ */ s(
            "select",
            {
              value: N,
              onChange: (r) => R(r.target.value),
              className: "rounded-md border border-border bg-bg px-2 py-1 text-sm text-text",
              children: [
                /* @__PURE__ */ e("option", { value: "angle", children: "<warm>" }),
                /* @__PURE__ */ e("option", { value: "square", children: "[warm]" }),
                /* @__PURE__ */ e("option", { value: "plain", children: "None" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ e(h, { busy: n === "kit", onClick: () => j(!1), children: o ? "Reload" : "Make the kit" }),
        /* @__PURE__ */ e(h, { onClick: () => y({
          agent: "crypt-keeper",
          message: `Write the demo kit for ${a} with ${N} expression tags: a voice-over under 3 minutes, a thumbnail prompt, and a motion graphics scene list. Start from the draft, make it sound human, show it to me, then save it.`
        }), children: "Write with the Keeper" }),
        /* @__PURE__ */ e(h, { primary: !0, busy: n === "kitwrite", disabled: !o, onClick: () => c("kitwrite", async () => {
          const r = await l.post(`${f}/demo/write`, { repo: a, style: N });
          m(`Wrote ${r.written.length} files to docs/demo`, { type: "success" });
        }), children: "Save to docs/demo" })
      ] })
    ] }),
    /* @__PURE__ */ e("p", { className: "text-sm text-muted mb-3", children: "A voice-over with expression tags ready for a voice model, a thumbnail prompt, and the scene list for the motion graphics. The draft comes from your README and .kiro. The Keeper rewrites it so it sounds like you." }),
    o ? /* @__PURE__ */ s(_, { children: [
      /* @__PURE__ */ s("div", { className: "flex items-center gap-2 mb-3 flex-wrap", children: [
        /* @__PURE__ */ e("div", { role: "tablist", className: "flex gap-1", children: [["voice", "Voice-over"], ["thumb", "Thumbnail"], ["scenes", "Motion scenes"]].map(([r, d]) => /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": w === r,
            onClick: () => A(r),
            className: `rounded-md px-3 py-1.5 text-sm ${w === r ? "bg-bg-hover text-text font-medium" : "text-muted hover:text-text"}`,
            children: d
          },
          r
        )) }),
        /* @__PURE__ */ s(B, { variant: o.total_seconds <= 180 ? "ok" : "err", children: [
          I(o.total_seconds),
          " long"
        ] }),
        /* @__PURE__ */ e(B, { variant: "muted", children: o.source === "keeper" ? "Written by the Keeper" : "Draft" }),
        o.source === "keeper" && /* @__PURE__ */ e(h, { onClick: () => j(!0), children: "Show the draft" })
      ] }),
      w === "voice" && /* @__PURE__ */ s("div", { className: "space-y-2", children: [
        /* @__PURE__ */ e("p", { className: "text-xs text-muted", children: o.voice_direction }),
        /* @__PURE__ */ e("pre", { className: "max-h-96 overflow-auto rounded-lg border border-border bg-bg p-3 text-sm whitespace-pre-wrap text-text", children: o.voiceover }),
        /* @__PURE__ */ s("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ e(K, { text: o.voiceover, label: "Copy with tags" }),
          /* @__PURE__ */ e(K, { text: o.voiceover_plain, label: "Copy as captions" })
        ] })
      ] }),
      w === "thumb" && /* @__PURE__ */ s("div", { className: "space-y-3 text-sm", children: [
        /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Prompt" }),
          /* @__PURE__ */ e("pre", { className: "rounded-lg border border-border bg-bg p-3 whitespace-pre-wrap text-text", children: o.thumbnail_prompt })
        ] }),
        /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Leave out" }),
          /* @__PURE__ */ e("div", { className: "text-muted", children: o.thumbnail_negative })
        ] }),
        /* @__PURE__ */ s("div", { children: [
          /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Title on top" }),
          /* @__PURE__ */ e("div", { className: "text-text font-semibold tracking-wide", children: o.thumbnail_text })
        ] }),
        /* @__PURE__ */ s("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ e(K, { text: o.thumbnail_prompt, label: "Copy prompt" }),
          /* @__PURE__ */ e(K, { text: o.thumbnail_negative, label: "Copy leave out" })
        ] })
      ] }),
      w === "scenes" && /* @__PURE__ */ s(_, { children: [
        /* @__PURE__ */ e("div", { className: "flex h-3 rounded overflow-hidden mb-3", "aria-label": "Timeline", children: o.scenes.map((r, d) => /* @__PURE__ */ e(
          "div",
          {
            title: `${r.onscreen_text} ${r.seconds} s`,
            style: { flexGrow: r.seconds },
            className: `${d % 2 ? "bg-accent" : "bg-accent/60"} border-r border-bg last:border-r-0`
          },
          d
        )) }),
        /* @__PURE__ */ e("ol", { className: "space-y-3", children: o.scenes.map((r, d) => /* @__PURE__ */ s("li", { className: "rounded-lg border border-border p-3 text-sm", children: [
          /* @__PURE__ */ s("div", { className: "flex justify-between gap-2 mb-1", children: [
            /* @__PURE__ */ s("span", { className: "font-medium text-text", children: [
              d + 1,
              ". ",
              r.onscreen_text
            ] }),
            /* @__PURE__ */ s("span", { className: "text-xs text-muted", children: [
              I(r.start),
              " · ",
              r.seconds,
              " s · ",
              r.expression
            ] })
          ] }),
          /* @__PURE__ */ e("div", { className: "text-text mb-1", children: r.voiceover }),
          /* @__PURE__ */ s("div", { className: "text-muted", children: [
            /* @__PURE__ */ e("span", { className: "text-text", children: "Visual:" }),
            " ",
            r.visual
          ] }),
          /* @__PURE__ */ s("div", { className: "text-muted", children: [
            /* @__PURE__ */ e("span", { className: "text-text", children: "Motion:" }),
            " ",
            r.motion
          ] }),
          /* @__PURE__ */ s("div", { className: "text-muted", children: [
            /* @__PURE__ */ e("span", { className: "text-text", children: "Out:" }),
            " ",
            r.transition
          ] })
        ] }, d)) }),
        /* @__PURE__ */ e("div", { className: "mt-2", children: /* @__PURE__ */ e(K, { text: JSON.stringify(o.scenes, null, 2), label: "Copy scenes as JSON" }) })
      ] })
    ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Press Make the kit." })
  ] });
}
const f = "/api/apps/crypt-keeper", D = (a) => `?repo=${encodeURIComponent(a)}`, X = { pass: "At rest", warn: "Restless", fail: "Risen" }, Y = { pass: "ok", warn: "warn", fail: "err" };
function O(a) {
  const n = a == null ? void 0 : a.body;
  if (n)
    try {
      return JSON.parse(n).error ?? n;
    } catch {
      return n;
    }
  return a instanceof Error ? a.message : String(a);
}
function pe(a) {
  return a.map((n) => [n.date, n.title, n.note].filter(Boolean).join(" | ")).join(`
`);
}
function he(a) {
  return a.split(`
`).map((n) => n.trim()).filter(Boolean).map((n) => {
    const c = n.split("|").map((m) => m.trim());
    return c.length === 1 ? { date: "", title: c[0], note: "" } : /^\d{4}-\d{2}-\d{2}/.test(c[0]) ? { date: c[0], title: c[1] ?? "", note: c.slice(2).join(" | ") } : { date: "", title: c[0], note: c.slice(1).join(" | ") };
  });
}
function ue({ grave: a, active: n, onPick: c }) {
  const l = a.last, m = l ? l.counts.fail ? "fail" : l.counts.warn ? "warn" : "pass" : "warn";
  return /* @__PURE__ */ s(
    "button",
    {
      type: "button",
      onClick: c,
      "aria-pressed": n,
      className: `text-left rounded-t-[40px] rounded-b-lg border px-4 pt-5 pb-3 min-h-[120px] transition-colors ${n ? "border-accent bg-bg-hover" : "border-border hover:bg-bg-hover"}`,
      children: [
        /* @__PURE__ */ e("div", { className: "text-xs text-muted mb-1", children: "Here lies" }),
        /* @__PURE__ */ e("div", { className: "font-semibold text-text truncate", children: (l == null ? void 0 : l.name) ?? a.repo.split(/[\\/]/).pop() }),
        /* @__PURE__ */ e("div", { className: "text-xs text-muted truncate mb-2", title: a.repo, children: a.repo }),
        /* @__PURE__ */ e(B, { variant: Y[m], children: l ? X[m] : "Not checked" })
      ]
    }
  );
}
function xe({ rite: a }) {
  const [n, c] = p(a.status !== "pass"), l = a.details.length > 0 || !!a.fix;
  return /* @__PURE__ */ e("li", { className: "border-b border-border last:border-b-0 py-3", children: /* @__PURE__ */ s("div", { className: "flex items-start gap-3", children: [
    /* @__PURE__ */ e(B, { variant: Y[a.status], children: X[a.status] }),
    /* @__PURE__ */ s("div", { className: "flex-1 min-w-0", children: [
      /* @__PURE__ */ e("div", { className: "font-medium text-text", children: a.title }),
      /* @__PURE__ */ e("div", { className: "text-sm text-muted", children: a.summary }),
      n && l && /* @__PURE__ */ s("div", { className: "mt-2 text-sm", children: [
        a.details.map((m, y) => /* @__PURE__ */ e("div", { className: "text-muted font-mono text-xs break-all", children: m }, y)),
        a.fix && /* @__PURE__ */ s("div", { className: "mt-1 text-text", children: [
          "What to do: ",
          a.fix
        ] })
      ] })
    ] }),
    l && /* @__PURE__ */ e(h, { onClick: () => c((m) => !m), "aria-expanded": n, children: n ? "Hide" : "Details" })
  ] }) });
}
function ye() {
  const a = V(), n = z(), { openChat: c } = Q(), [l, m] = p(null), [y, o] = p(null), [C, N] = p(""), [R, w] = p("2026-10-30T09:00-07:00"), [A, j] = p("2026-12-04T14:00-08:00"), [v, E] = p(null), [M, r] = p(null), [d, G] = p(null), [U, J] = p(""), [W, q] = p(null), i = ce(() => (l == null ? void 0 : l.find((t) => t.repo === y)) ?? null, [l, y]), F = de(async () => {
    try {
      const t = await a.get(`${f}/graves`);
      m(t.graves), o((x) => {
        var g;
        return x ?? ((g = t.graves[0]) == null ? void 0 : g.repo) ?? null;
      }), r(null);
    } catch (t) {
      m([]), r(`The crypt did not answer: ${O(t)}`);
    }
  }, [a]);
  H(() => {
    F();
  }, [F]), H(() => {
    G(null), q(null), i && (J(pe(i.sessions ?? [])), a.get(`${f}/ledger${D(i.repo)}`).then(G).catch((t) => r(O(t))));
  }, [a, i == null ? void 0 : i.repo]);
  const P = (t) => m((x) => {
    const g = (x ?? []).filter((ie) => ie.repo !== t.repo);
    return [t, ...g];
  });
  async function k(t, x) {
    E(t), r(null);
    try {
      return await x();
    } catch (g) {
      r(O(g));
      return;
    } finally {
      E(null);
    }
  }
  const Z = () => k("bury", async () => {
    var x;
    const t = await a.post(`${f}/graves`, { path: C, since: R || null, until: A || null });
    P(t), o(t.repo), N(""), n(`${((x = t.last) == null ? void 0 : x.name) ?? "Repo"} is in the crypt`, { type: "success" });
  }), ee = () => i && k("rite", async () => {
    const t = await a.post(`${f}/rite`, { repo: i.repo });
    P(t);
  }), te = () => i && k("forget", async () => {
    await a.del(`${f}/graves${D(i.repo)}`), m((t) => (t ?? []).filter((x) => x.repo !== i.repo)), o(null);
  }), se = () => i && k("sessions", async () => {
    const t = await a.post(`${f}/sessions`, { repo: i.repo, sessions: he(U) });
    P(t), n("Sessions saved", { type: "success" });
  }), ae = () => i && k("preview", async () => {
    q(await a.get(`${f}/epitaph${D(i.repo)}`));
  }), re = () => i && k("write", async () => {
    const t = await a.post(`${f}/epitaph`, { repo: i.repo });
    n(`Written to ${t.written}`, { type: "success" });
  }), ne = () => i && c({
    agent: "crypt-keeper",
    message: `Run the rites on ${i.repo}` + (i.since ? ` for the window ${i.since} to ${i.until ?? "now"}` : "") + ". Then list my Kiro Crew sessions that built it, record them, and show me the proof file before writing it."
  }), u = (i == null ? void 0 : i.last) ?? null, b = d == null ? void 0 : d.inventory;
  return /* @__PURE__ */ s(_, { children: [
    /* @__PURE__ */ e(
      le,
      {
        title: "Crypt Keeper",
        subtitle: "Checks a repo before you hand it in, and writes the proof of how Kiro built it."
      }
    ),
    /* @__PURE__ */ s("div", { className: "px-6 pb-10 overflow-y-auto flex-1 min-h-0 space-y-5", children: [
      /* @__PURE__ */ s(T, { children: [
        /* @__PURE__ */ e(S, { children: "Bring a repo to the crypt" }),
        /* @__PURE__ */ e("p", { className: "text-sm text-muted mb-3", children: "Give the folder of a git repo. Dates are the event window; every commit is checked against them. Nothing in the repo changes until you press Write the proof." }),
        /* @__PURE__ */ s("div", { className: "grid gap-2 md:grid-cols-[2fr_1fr_1fr_auto] items-end", children: [
          /* @__PURE__ */ s("label", { className: "text-xs text-muted", children: [
            "Repo folder",
            /* @__PURE__ */ e(L, { value: C, onChange: (t) => N(t.target.value), placeholder: "F:\\\\work\\\\my-app" })
          ] }),
          /* @__PURE__ */ s("label", { className: "text-xs text-muted", children: [
            "Window opens",
            /* @__PURE__ */ e(L, { value: R, onChange: (t) => w(t.target.value), placeholder: "2026-10-30T09:00-07:00" })
          ] }),
          /* @__PURE__ */ s("label", { className: "text-xs text-muted", children: [
            "Window closes",
            /* @__PURE__ */ e(L, { value: A, onChange: (t) => j(t.target.value), placeholder: "2026-12-04T14:00-08:00" })
          ] }),
          /* @__PURE__ */ e(h, { primary: !0, busy: v === "bury", disabled: !C.trim(), onClick: Z, children: "Run the rites" })
        ] })
      ] }),
      M && /* @__PURE__ */ e("div", { role: "alert", className: "rounded-lg border border-danger px-4 py-3 text-sm text-danger", children: M }),
      l === null ? /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Opening the crypt..." }) : l.length === 0 ? /* @__PURE__ */ e(
        oe,
        {
          icon: /* @__PURE__ */ e("span", { "aria-hidden": !0, children: "🪦" }),
          title: "The crypt is empty",
          subtitle: "Add a repo above. The Keeper checks secrets, the .kiro folder, the license, the dates and what judges will see."
        }
      ) : /* @__PURE__ */ e("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(180px,1fr))]", children: l.map((t) => /* @__PURE__ */ e(ue, { grave: t, active: t.repo === y, onPick: () => o(t.repo) }, t.repo)) }),
      i && /* @__PURE__ */ s(_, { children: [
        /* @__PURE__ */ s("div", { className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(140px,1fr))]", children: [
          /* @__PURE__ */ e($, { label: "At rest", value: (u == null ? void 0 : u.counts.pass) ?? "-", accent: !0 }),
          /* @__PURE__ */ e($, { label: "Restless", value: (u == null ? void 0 : u.counts.warn) ?? "-" }),
          /* @__PURE__ */ e($, { label: "Risen", value: (u == null ? void 0 : u.counts.fail) ?? "-" }),
          /* @__PURE__ */ e($, { label: "Specs", value: (b == null ? void 0 : b.specs.length) ?? "-" }),
          /* @__PURE__ */ e($, { label: "Hooks", value: (b == null ? void 0 : b.hooks.length) ?? "-" }),
          /* @__PURE__ */ e($, { label: "Commits", value: (d == null ? void 0 : d.total_commits) ?? "-" })
        ] }),
        /* @__PURE__ */ s(T, { children: [
          /* @__PURE__ */ s("div", { className: "flex items-center justify-between gap-2 mb-1 flex-wrap", children: [
            /* @__PURE__ */ e(S, { children: "The rites" }),
            /* @__PURE__ */ s("div", { className: "flex gap-2", children: [
              /* @__PURE__ */ e(h, { busy: v === "rite", onClick: ee, children: "Check again" }),
              /* @__PURE__ */ e(h, { onClick: ne, children: "Ask the Keeper" }),
              /* @__PURE__ */ e(h, { danger: !0, busy: v === "forget", onClick: te, children: "Remove from crypt" })
            ] })
          ] }),
          u ? /* @__PURE__ */ s(_, { children: [
            /* @__PURE__ */ s("p", { className: "text-xs text-muted mb-2", children: [
              "Checked ",
              new Date(u.checked_at).toLocaleString()
            ] }),
            /* @__PURE__ */ e("ul", { children: u.rites.map((t) => /* @__PURE__ */ e(xe, { rite: t }, t.id)) })
          ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Not checked yet. Press Check again." })
        ] }),
        /* @__PURE__ */ s(T, { children: [
          /* @__PURE__ */ e(S, { children: "What .kiro says" }),
          d ? /* @__PURE__ */ s("div", { className: "grid gap-4 md:grid-cols-2 text-sm", children: [
            /* @__PURE__ */ s("div", { children: [
              /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Specs" }),
              b.specs.length === 0 && /* @__PURE__ */ e("div", { className: "text-muted", children: "No specs." }),
              b.specs.map((t) => /* @__PURE__ */ s("div", { className: "flex justify-between gap-2 py-0.5", children: [
                /* @__PURE__ */ e("span", { className: "font-mono text-xs truncate", children: t.name }),
                /* @__PURE__ */ e("span", { className: "text-muted text-xs", children: t.tasks_total ? `${t.tasks_done}/${t.tasks_total} tasks` : t.docs.join(", ") })
              ] }, t.name))
            ] }),
            /* @__PURE__ */ s("div", { className: "space-y-3", children: [
              /* @__PURE__ */ s("div", { children: [
                /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Steering" }),
                b.steering.map((t) => /* @__PURE__ */ e("div", { className: "text-muted", children: t.title }, t.name))
              ] }),
              /* @__PURE__ */ s("div", { children: [
                /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Hooks" }),
                b.hooks.map((t) => /* @__PURE__ */ e("div", { className: "text-muted font-mono text-xs", children: t.name }, t.name))
              ] }),
              /* @__PURE__ */ s("div", { children: [
                /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Commits by day" }),
                /* @__PURE__ */ e("div", { className: "flex items-end gap-1 h-16", "aria-label": "Commits by day", children: d.days.map((t) => {
                  const x = Math.max(...d.days.map((g) => g.commits));
                  return /* @__PURE__ */ e(
                    "div",
                    {
                      title: `${t.day}: ${t.commits}`,
                      className: "flex-1 min-w-[6px] rounded-t bg-accent",
                      style: { height: `${Math.max(6, t.commits / x * 100)}%` }
                    },
                    t.day
                  );
                }) })
              ] })
            ] })
          ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Reading the .kiro folder..." })
        ] }),
        /* @__PURE__ */ s(T, { children: [
          /* @__PURE__ */ e(S, { children: "Kiro Crew sessions that built it" }),
          /* @__PURE__ */ e("p", { className: "text-sm text-muted mb-2", children: "One per line: date | title | what it built. Only titles and dates go into the proof, never chat text. Ask the Keeper to fill this from your session history." }),
          /* @__PURE__ */ e(
            "textarea",
            {
              value: U,
              onChange: (t) => J(t.target.value),
              rows: 6,
              "aria-label": "Kiro Crew sessions",
              className: "w-full rounded-lg border border-border bg-bg p-3 font-mono text-xs text-text",
              placeholder: "2026-12-04 | Haunted hour | timeline dial, ghost trails"
            }
          ),
          /* @__PURE__ */ e("div", { className: "mt-2", children: /* @__PURE__ */ e(h, { busy: v === "sessions", onClick: se, children: "Save sessions" }) })
        ] }),
        /* @__PURE__ */ e(me, { repo: i.repo, busy: v, run: k }),
        /* @__PURE__ */ s(T, { children: [
          /* @__PURE__ */ s("div", { className: "flex items-center justify-between gap-2 mb-2 flex-wrap", children: [
            /* @__PURE__ */ e(S, { children: "The proof" }),
            /* @__PURE__ */ s("div", { className: "flex gap-2", children: [
              /* @__PURE__ */ e(h, { busy: v === "preview", onClick: ae, children: "Preview" }),
              /* @__PURE__ */ e(h, { primary: !0, busy: v === "write", disabled: !W, onClick: re, children: "Write the proof" })
            ] })
          ] }),
          W ? /* @__PURE__ */ s(_, { children: [
            /* @__PURE__ */ s("p", { className: "text-xs text-muted mb-2", children: [
              "Will be written to ",
              W.target
            ] }),
            /* @__PURE__ */ e("pre", { className: "max-h-96 overflow-auto rounded-lg border border-border bg-bg p-3 text-xs whitespace-pre-wrap text-text", children: W.markdown })
          ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Preview it first. Write is only enabled after you have read it." })
        ] })
      ] })
    ] })
  ] });
}
export {
  ye as default
};
