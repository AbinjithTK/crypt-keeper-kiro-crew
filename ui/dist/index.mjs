import { jsxs as t, Fragment as A, jsx as e } from "react/jsx-runtime";
import { useAppApi as F, useNotify as Q, useChatLauncher as G } from "@kirocrew/app-sdk";
import { PageHeader as ce, Card as K, CardTitle as R, Input as O, Btn as b, EmptyState as oe, StatCard as D, Badge as M } from "@kirocrew/app-sdk/ui";
import { useState as p, useMemo as de, useCallback as X, useEffect as H } from "react";
const z = (a) => `${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
function W({ text: a, label: i = "Copy" }) {
  const [o, r] = p(!1);
  return /* @__PURE__ */ e(b, { onClick: () => {
    navigator.clipboard.writeText(a).then(() => {
      r(!0), setTimeout(() => r(!1), 1500);
    });
  }, children: o ? "Copied" : i });
}
function me({ repo: a, busy: i, run: o }) {
  const r = F(), m = Q(), { openChat: y } = G(), [c, N] = p(null), [C, d] = p("angle"), [$, u] = p("voice"), x = (n) => o("kit", async () => {
    N(await r.get(`${g}/demo${E(a)}&style=${C}${n ? "&draft=1" : ""}`));
  });
  return H(() => {
    N(null);
  }, [a]), /* @__PURE__ */ t(K, { children: [
    /* @__PURE__ */ t("div", { className: "flex items-center justify-between gap-2 mb-2 flex-wrap", children: [
      /* @__PURE__ */ e(R, { children: "Demo kit" }),
      /* @__PURE__ */ t("div", { className: "flex gap-2 flex-wrap items-center", children: [
        /* @__PURE__ */ t("label", { className: "text-xs text-muted flex items-center gap-1", children: [
          "Tags",
          /* @__PURE__ */ t(
            "select",
            {
              value: C,
              onChange: (n) => d(n.target.value),
              className: "rounded-md border border-border bg-bg px-2 py-1 text-sm text-text",
              children: [
                /* @__PURE__ */ e("option", { value: "angle", children: "<warm>" }),
                /* @__PURE__ */ e("option", { value: "square", children: "[warm]" }),
                /* @__PURE__ */ e("option", { value: "plain", children: "None" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ e(b, { busy: i === "kit", onClick: () => x(!1), children: c ? "Reload" : "Make the kit" }),
        /* @__PURE__ */ e(b, { onClick: () => y({
          agent: "crypt-keeper",
          message: `Write the demo kit for ${a} with ${C} expression tags: a voice-over under 3 minutes, a thumbnail prompt, and a motion graphics scene list. Start from the draft, make it sound human, show it to me, then save it.`
        }), children: "Write with the Keeper" }),
        /* @__PURE__ */ e(b, { primary: !0, busy: i === "kitwrite", disabled: !c, onClick: () => o("kitwrite", async () => {
          const n = await r.post(`${g}/demo/write`, { repo: a, style: C });
          m(`Wrote ${n.written.length} files to docs/demo`, { type: "success" });
        }), children: "Save to docs/demo" })
      ] })
    ] }),
    /* @__PURE__ */ e("p", { className: "text-sm text-muted mb-3", children: "A voice-over with expression tags ready for a voice model, a thumbnail prompt, and the scene list for the motion graphics. The draft comes from your README and .kiro. The Keeper rewrites it so it sounds like you." }),
    c ? /* @__PURE__ */ t(A, { children: [
      /* @__PURE__ */ t("div", { className: "flex items-center gap-2 mb-3 flex-wrap", children: [
        /* @__PURE__ */ e("div", { role: "tablist", className: "flex gap-1", children: [["voice", "Voice-over"], ["thumb", "Thumbnail"], ["scenes", "Motion scenes"]].map(([n, h]) => /* @__PURE__ */ e(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": $ === n,
            onClick: () => u(n),
            className: `rounded-md px-3 py-1.5 text-sm ${$ === n ? "bg-bg-hover text-text font-medium" : "text-muted hover:text-text"}`,
            children: h
          },
          n
        )) }),
        /* @__PURE__ */ t(M, { variant: c.total_seconds <= 180 ? "ok" : "err", children: [
          z(c.total_seconds),
          " long"
        ] }),
        /* @__PURE__ */ e(M, { variant: "muted", children: c.source === "keeper" ? "Written by the Keeper" : "Draft" }),
        c.source === "keeper" && /* @__PURE__ */ e(b, { onClick: () => x(!0), children: "Show the draft" })
      ] }),
      $ === "voice" && /* @__PURE__ */ t("div", { className: "space-y-2", children: [
        /* @__PURE__ */ e("p", { className: "text-xs text-muted", children: c.voice_direction }),
        /* @__PURE__ */ e("pre", { className: "max-h-96 overflow-auto rounded-lg border border-border bg-bg p-3 text-sm whitespace-pre-wrap text-text", children: c.voiceover }),
        /* @__PURE__ */ t("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ e(W, { text: c.voiceover, label: "Copy with tags" }),
          /* @__PURE__ */ e(W, { text: c.voiceover_plain, label: "Copy as captions" })
        ] })
      ] }),
      $ === "thumb" && /* @__PURE__ */ t("div", { className: "space-y-3 text-sm", children: [
        /* @__PURE__ */ t("div", { children: [
          /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Prompt" }),
          /* @__PURE__ */ e("pre", { className: "rounded-lg border border-border bg-bg p-3 whitespace-pre-wrap text-text", children: c.thumbnail_prompt })
        ] }),
        /* @__PURE__ */ t("div", { children: [
          /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Leave out" }),
          /* @__PURE__ */ e("div", { className: "text-muted", children: c.thumbnail_negative })
        ] }),
        /* @__PURE__ */ t("div", { children: [
          /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Title on top" }),
          /* @__PURE__ */ e("div", { className: "text-text font-semibold tracking-wide", children: c.thumbnail_text })
        ] }),
        /* @__PURE__ */ t("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ e(W, { text: c.thumbnail_prompt, label: "Copy prompt" }),
          /* @__PURE__ */ e(W, { text: c.thumbnail_negative, label: "Copy leave out" })
        ] })
      ] }),
      $ === "scenes" && /* @__PURE__ */ t(A, { children: [
        /* @__PURE__ */ e("div", { className: "flex h-3 rounded overflow-hidden mb-3", "aria-label": "Timeline", children: c.scenes.map((n, h) => /* @__PURE__ */ e(
          "div",
          {
            title: `${n.onscreen_text} ${n.seconds} s`,
            style: { flexGrow: n.seconds },
            className: `${h % 2 ? "bg-accent" : "bg-accent/60"} border-r border-bg last:border-r-0`
          },
          h
        )) }),
        /* @__PURE__ */ e("ol", { className: "space-y-3", children: c.scenes.map((n, h) => /* @__PURE__ */ t("li", { className: "rounded-lg border border-border p-3 text-sm", children: [
          /* @__PURE__ */ t("div", { className: "flex justify-between gap-2 mb-1", children: [
            /* @__PURE__ */ t("span", { className: "font-medium text-text", children: [
              h + 1,
              ". ",
              n.onscreen_text
            ] }),
            /* @__PURE__ */ t("span", { className: "text-xs text-muted", children: [
              z(n.start),
              " · ",
              n.seconds,
              " s · ",
              n.expression
            ] })
          ] }),
          /* @__PURE__ */ e("div", { className: "text-text mb-1", children: n.voiceover }),
          /* @__PURE__ */ t("div", { className: "text-muted", children: [
            /* @__PURE__ */ e("span", { className: "text-text", children: "Visual:" }),
            " ",
            n.visual
          ] }),
          /* @__PURE__ */ t("div", { className: "text-muted", children: [
            /* @__PURE__ */ e("span", { className: "text-text", children: "Motion:" }),
            " ",
            n.motion
          ] }),
          /* @__PURE__ */ t("div", { className: "text-muted", children: [
            /* @__PURE__ */ e("span", { className: "text-text", children: "Out:" }),
            " ",
            n.transition
          ] })
        ] }, h)) }),
        /* @__PURE__ */ e("div", { className: "mt-2", children: /* @__PURE__ */ e(W, { text: JSON.stringify(c.scenes, null, 2), label: "Copy scenes as JSON" }) })
      ] })
    ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Press Make the kit." })
  ] });
}
function he({ repo: a }) {
  const i = F(), { openChat: o } = G(), [r, m] = p(null), [y, c] = p(null), N = X(() => {
    i.get(`${g}/tribunal${E(a)}`).then((u) => {
      m(u), c(null);
    }).catch((u) => c(B(u)));
  }, [i, a]);
  H(() => {
    N();
  }, [N]);
  const C = () => o({
    agent: "crypt-keeper",
    message: `Hold the tribunal for ${a}. Ask me which hackathon if you cannot tell, fetch its judging criteria, rules and judges with the Devpost MCP, then score it in three blind passes without bias and store the verdict.`
  }), d = r == null ? void 0 : r.verdict, $ = (u) => d == null ? void 0 : d.rows.find((x) => x.criterion === u);
  return /* @__PURE__ */ t(K, { children: [
    /* @__PURE__ */ t("div", { className: "flex items-center justify-between gap-2 mb-2 flex-wrap", children: [
      /* @__PURE__ */ e(R, { children: "The tribunal" }),
      /* @__PURE__ */ t("div", { className: "flex gap-2", children: [
        /* @__PURE__ */ e(b, { onClick: N, children: "Refresh" }),
        /* @__PURE__ */ e(b, { primary: !0, onClick: C, children: "Summon the judges" })
      ] })
    ] }),
    /* @__PURE__ */ e("p", { className: "text-sm text-muted mb-3", children: "Scores the repo against the event's own criteria, fetched from Devpost word for word. Facts come first from the repo; the Keeper then scores in three blind passes and keeps the middle one. Every score must cite evidence and name a gap." }),
    y && /* @__PURE__ */ e("p", { className: "text-sm text-danger", children: y }),
    r ? r.criteria ? /* @__PURE__ */ t(A, { children: [
      /* @__PURE__ */ t("div", { className: "text-xs text-muted mb-3 space-y-1", children: [
        /* @__PURE__ */ t("div", { children: [
          /* @__PURE__ */ e("span", { className: "text-text", children: r.criteria.hackathon }),
          " · scale 0 to ",
          r.criteria.scale,
          " · ",
          r.criteria.source
        ] }),
        r.criteria.judges && /* @__PURE__ */ t("div", { children: [
          "Judges: ",
          r.criteria.judges
        ] }),
        r.criteria.stages && /* @__PURE__ */ t("div", { children: [
          "Stages: ",
          r.criteria.stages
        ] })
      ] }),
      d && /* @__PURE__ */ t("div", { className: "flex items-baseline gap-3 mb-3 flex-wrap", children: [
        /* @__PURE__ */ t("div", { className: "text-3xl font-semibold text-text", children: [
          d.overall,
          /* @__PURE__ */ e("span", { className: "text-base text-muted", children: " / 100" })
        ] }),
        d.stage_one && /* @__PURE__ */ t(M, { variant: /^pass/i.test(d.stage_one) ? "ok" : "err", children: [
          "Stage one: ",
          d.stage_one
        ] })
      ] }),
      (d == null ? void 0 : d.summary) && /* @__PURE__ */ e("p", { className: "text-sm text-text mb-3", children: d.summary }),
      /* @__PURE__ */ e("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]", children: r.criteria.criteria.map((u) => {
        const x = $(u.name), w = r.evidence[u.group] ?? [];
        return /* @__PURE__ */ t("div", { className: "rounded-t-[36px] rounded-b-lg border border-border px-4 pt-5 pb-3", children: [
          /* @__PURE__ */ t("div", { className: "flex justify-between items-baseline gap-2", children: [
            /* @__PURE__ */ e("div", { className: "font-medium text-text", children: u.name }),
            /* @__PURE__ */ t("div", { className: "text-xs text-muted", children: [
              Math.round(u.weight * 100),
              "%"
            ] })
          ] }),
          x ? /* @__PURE__ */ t("div", { className: "my-2", children: [
            /* @__PURE__ */ e("span", { className: "text-2xl font-semibold text-text", children: x.score }),
            /* @__PURE__ */ t("span", { className: "text-muted", children: [
              " / ",
              d.scale
            ] }),
            /* @__PURE__ */ t("span", { className: "text-xs text-muted ml-2", children: [
              "passes ",
              x.passes.join(", "),
              x.spread > 2 ? " · judges disagree" : ""
            ] })
          ] }) : /* @__PURE__ */ e("div", { className: "my-2 text-sm text-muted", children: "Not scored yet" }),
          /* @__PURE__ */ e("ul", { className: "text-xs space-y-0.5 mb-2", children: w.map((S, _) => /* @__PURE__ */ t("li", { className: S.ok ? "text-text" : "text-muted", children: [
            S.ok ? "✓" : "✗",
            " ",
            S.text
          ] }, _)) }),
          x && /* @__PURE__ */ t("div", { className: "text-xs space-y-1", children: [
            x.gaps.map((S, _) => /* @__PURE__ */ t("div", { className: "text-muted", children: [
              "Gap: ",
              S
            ] }, _)),
            x.fix_first && /* @__PURE__ */ t("div", { className: "text-text", children: [
              "Fix first: ",
              x.fix_first
            ] })
          ] })
        ] }, u.name);
      }) })
    ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "No criteria yet. Press Summon the judges." }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Reading the evidence..." })
  ] });
}
const g = "/api/apps/crypt-keeper", E = (a) => `?repo=${encodeURIComponent(a)}`, Y = { pass: "At rest", warn: "Restless", fail: "Risen" }, Z = { pass: "ok", warn: "warn", fail: "err" };
function B(a) {
  const i = a == null ? void 0 : a.body;
  if (i)
    try {
      return JSON.parse(i).error ?? i;
    } catch {
      return i;
    }
  return a instanceof Error ? a.message : String(a);
}
function pe(a) {
  return a.map((i) => [i.date, i.title, i.note].filter(Boolean).join(" | ")).join(`
`);
}
function ue(a) {
  return a.split(`
`).map((i) => i.trim()).filter(Boolean).map((i) => {
    const o = i.split("|").map((m) => m.trim());
    return o.length === 1 ? { date: "", title: o[0], note: "" } : /^\d{4}-\d{2}-\d{2}/.test(o[0]) ? { date: o[0], title: o[1] ?? "", note: o.slice(2).join(" | ") } : { date: "", title: o[0], note: o.slice(1).join(" | ") };
  });
}
function xe({ grave: a, active: i, onPick: o }) {
  const r = a.last, m = r ? r.counts.fail ? "fail" : r.counts.warn ? "warn" : "pass" : "warn";
  return /* @__PURE__ */ t(
    "button",
    {
      type: "button",
      onClick: o,
      "aria-pressed": i,
      className: `text-left rounded-t-[40px] rounded-b-lg border px-4 pt-5 pb-3 min-h-[120px] transition-colors ${i ? "border-accent bg-bg-hover" : "border-border hover:bg-bg-hover"}`,
      children: [
        /* @__PURE__ */ e("div", { className: "text-xs text-muted mb-1", children: "Here lies" }),
        /* @__PURE__ */ e("div", { className: "font-semibold text-text truncate", children: (r == null ? void 0 : r.name) ?? a.repo.split(/[\\/]/).pop() }),
        /* @__PURE__ */ e("div", { className: "text-xs text-muted truncate mb-2", title: a.repo, children: a.repo }),
        /* @__PURE__ */ e(M, { variant: Z[m], children: r ? Y[m] : "Not checked" })
      ]
    }
  );
}
function be({ rite: a }) {
  const [i, o] = p(a.status !== "pass"), r = a.details.length > 0 || !!a.fix;
  return /* @__PURE__ */ e("li", { className: "border-b border-border last:border-b-0 py-3", children: /* @__PURE__ */ t("div", { className: "flex items-start gap-3", children: [
    /* @__PURE__ */ e(M, { variant: Z[a.status], children: Y[a.status] }),
    /* @__PURE__ */ t("div", { className: "flex-1 min-w-0", children: [
      /* @__PURE__ */ e("div", { className: "font-medium text-text", children: a.title }),
      /* @__PURE__ */ e("div", { className: "text-sm text-muted", children: a.summary }),
      i && r && /* @__PURE__ */ t("div", { className: "mt-2 text-sm", children: [
        a.details.map((m, y) => /* @__PURE__ */ e("div", { className: "text-muted font-mono text-xs break-all", children: m }, y)),
        a.fix && /* @__PURE__ */ t("div", { className: "mt-1 text-text", children: [
          "What to do: ",
          a.fix
        ] })
      ] })
    ] }),
    r && /* @__PURE__ */ e(b, { onClick: () => o((m) => !m), "aria-expanded": i, children: i ? "Hide" : "Details" })
  ] }) });
}
function Ne() {
  const a = F(), i = Q(), { openChat: o } = G(), [r, m] = p(null), [y, c] = p(null), [N, C] = p(""), [d, $] = p("2026-10-30T09:00-07:00"), [u, x] = p("2026-12-04T14:00-08:00"), [w, S] = p(null), [_, n] = p(null), [h, J] = p(null), [U, q] = p(""), [P, I] = p(null), l = de(() => (r == null ? void 0 : r.find((s) => s.repo === y)) ?? null, [r, y]), V = X(async () => {
    try {
      const s = await a.get(`${g}/graves`);
      m(s.graves), c((v) => {
        var T;
        return v ?? ((T = s.graves[0]) == null ? void 0 : T.repo) ?? null;
      }), n(null);
    } catch (s) {
      m([]), n(`The crypt did not answer: ${B(s)}`);
    }
  }, [a]);
  H(() => {
    V();
  }, [V]), H(() => {
    J(null), I(null), l && (q(pe(l.sessions ?? [])), a.get(`${g}/ledger${E(l.repo)}`).then(J).catch((s) => n(B(s))));
  }, [a, l == null ? void 0 : l.repo]);
  const L = (s) => m((v) => {
    const T = (v ?? []).filter((le) => le.repo !== s.repo);
    return [s, ...T];
  });
  async function j(s, v) {
    S(s), n(null);
    try {
      return await v();
    } catch (T) {
      n(B(T));
      return;
    } finally {
      S(null);
    }
  }
  const ee = () => j("bury", async () => {
    var v;
    const s = await a.post(`${g}/graves`, { path: N, since: d || null, until: u || null });
    L(s), c(s.repo), C(""), i(`${((v = s.last) == null ? void 0 : v.name) ?? "Repo"} is in the crypt`, { type: "success" });
  }), te = () => l && j("rite", async () => {
    const s = await a.post(`${g}/rite`, { repo: l.repo });
    L(s);
  }), se = () => l && j("forget", async () => {
    await a.del(`${g}/graves${E(l.repo)}`), m((s) => (s ?? []).filter((v) => v.repo !== l.repo)), c(null);
  }), ae = () => l && j("sessions", async () => {
    const s = await a.post(`${g}/sessions`, { repo: l.repo, sessions: ue(U) });
    L(s), i("Sessions saved", { type: "success" });
  }), re = () => l && j("preview", async () => {
    I(await a.get(`${g}/epitaph${E(l.repo)}`));
  }), ie = () => l && j("write", async () => {
    const s = await a.post(`${g}/epitaph`, { repo: l.repo });
    i(`Written to ${s.written}`, { type: "success" });
  }), ne = () => l && o({
    agent: "crypt-keeper",
    message: `Run the rites on ${l.repo}` + (l.since ? ` for the window ${l.since} to ${l.until ?? "now"}` : "") + ". Then list my Kiro Crew sessions that built it, record them, and show me the proof file before writing it."
  }), f = (l == null ? void 0 : l.last) ?? null, k = h == null ? void 0 : h.inventory;
  return /* @__PURE__ */ t(A, { children: [
    /* @__PURE__ */ e(
      ce,
      {
        title: "Crypt Keeper",
        subtitle: "Checks a repo before you hand it in, and writes the proof of how Kiro built it."
      }
    ),
    /* @__PURE__ */ t("div", { className: "px-6 pb-10 overflow-y-auto flex-1 min-h-0 space-y-5", children: [
      /* @__PURE__ */ t(K, { children: [
        /* @__PURE__ */ e(R, { children: "Bring a repo to the crypt" }),
        /* @__PURE__ */ e("p", { className: "text-sm text-muted mb-3", children: "Give the folder of a git repo. Dates are the event window; every commit is checked against them. Nothing in the repo changes until you press Write the proof." }),
        /* @__PURE__ */ t("div", { className: "grid gap-2 md:grid-cols-[2fr_1fr_1fr_auto] items-end", children: [
          /* @__PURE__ */ t("label", { className: "text-xs text-muted", children: [
            "Repo folder",
            /* @__PURE__ */ e(O, { value: N, onChange: (s) => C(s.target.value), placeholder: "F:\\\\work\\\\my-app" })
          ] }),
          /* @__PURE__ */ t("label", { className: "text-xs text-muted", children: [
            "Window opens",
            /* @__PURE__ */ e(O, { value: d, onChange: (s) => $(s.target.value), placeholder: "2026-10-30T09:00-07:00" })
          ] }),
          /* @__PURE__ */ t("label", { className: "text-xs text-muted", children: [
            "Window closes",
            /* @__PURE__ */ e(O, { value: u, onChange: (s) => x(s.target.value), placeholder: "2026-12-04T14:00-08:00" })
          ] }),
          /* @__PURE__ */ e(b, { primary: !0, busy: w === "bury", disabled: !N.trim(), onClick: ee, children: "Run the rites" })
        ] })
      ] }),
      _ && /* @__PURE__ */ e("div", { role: "alert", className: "rounded-lg border border-danger px-4 py-3 text-sm text-danger", children: _ }),
      r === null ? /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Opening the crypt..." }) : r.length === 0 ? /* @__PURE__ */ e(
        oe,
        {
          icon: /* @__PURE__ */ e("span", { "aria-hidden": !0, children: "🪦" }),
          title: "The crypt is empty",
          subtitle: "Add a repo above. The Keeper checks secrets, the .kiro folder, the license, the dates and what judges will see."
        }
      ) : /* @__PURE__ */ e("div", { className: "grid gap-3 grid-cols-[repeat(auto-fill,minmax(180px,1fr))]", children: r.map((s) => /* @__PURE__ */ e(xe, { grave: s, active: s.repo === y, onPick: () => c(s.repo) }, s.repo)) }),
      l && /* @__PURE__ */ t(A, { children: [
        /* @__PURE__ */ t("div", { className: "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(140px,1fr))]", children: [
          /* @__PURE__ */ e(D, { label: "At rest", value: (f == null ? void 0 : f.counts.pass) ?? "-", accent: !0 }),
          /* @__PURE__ */ e(D, { label: "Restless", value: (f == null ? void 0 : f.counts.warn) ?? "-" }),
          /* @__PURE__ */ e(D, { label: "Risen", value: (f == null ? void 0 : f.counts.fail) ?? "-" }),
          /* @__PURE__ */ e(D, { label: "Specs", value: (k == null ? void 0 : k.specs.length) ?? "-" }),
          /* @__PURE__ */ e(D, { label: "Hooks", value: (k == null ? void 0 : k.hooks.length) ?? "-" }),
          /* @__PURE__ */ e(D, { label: "Commits", value: (h == null ? void 0 : h.total_commits) ?? "-" })
        ] }),
        /* @__PURE__ */ t(K, { children: [
          /* @__PURE__ */ t("div", { className: "flex items-center justify-between gap-2 mb-1 flex-wrap", children: [
            /* @__PURE__ */ e(R, { children: "The rites" }),
            /* @__PURE__ */ t("div", { className: "flex gap-2", children: [
              /* @__PURE__ */ e(b, { busy: w === "rite", onClick: te, children: "Check again" }),
              /* @__PURE__ */ e(b, { onClick: ne, children: "Ask the Keeper" }),
              /* @__PURE__ */ e(b, { danger: !0, busy: w === "forget", onClick: se, children: "Remove from crypt" })
            ] })
          ] }),
          f ? /* @__PURE__ */ t(A, { children: [
            /* @__PURE__ */ t("p", { className: "text-xs text-muted mb-2", children: [
              "Checked ",
              new Date(f.checked_at).toLocaleString()
            ] }),
            /* @__PURE__ */ e("ul", { children: f.rites.map((s) => /* @__PURE__ */ e(be, { rite: s }, s.id)) })
          ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Not checked yet. Press Check again." })
        ] }),
        /* @__PURE__ */ t(K, { children: [
          /* @__PURE__ */ e(R, { children: "What .kiro says" }),
          h ? /* @__PURE__ */ t("div", { className: "grid gap-4 md:grid-cols-2 text-sm", children: [
            /* @__PURE__ */ t("div", { children: [
              /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Specs" }),
              k.specs.length === 0 && /* @__PURE__ */ e("div", { className: "text-muted", children: "No specs." }),
              k.specs.map((s) => /* @__PURE__ */ t("div", { className: "flex justify-between gap-2 py-0.5", children: [
                /* @__PURE__ */ e("span", { className: "font-mono text-xs truncate", children: s.name }),
                /* @__PURE__ */ e("span", { className: "text-muted text-xs", children: s.tasks_total ? `${s.tasks_done}/${s.tasks_total} tasks` : s.docs.join(", ") })
              ] }, s.name))
            ] }),
            /* @__PURE__ */ t("div", { className: "space-y-3", children: [
              /* @__PURE__ */ t("div", { children: [
                /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Steering" }),
                k.steering.map((s) => /* @__PURE__ */ e("div", { className: "text-muted", children: s.title }, s.name))
              ] }),
              /* @__PURE__ */ t("div", { children: [
                /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Hooks" }),
                k.hooks.map((s) => /* @__PURE__ */ e("div", { className: "text-muted font-mono text-xs", children: s.name }, s.name))
              ] }),
              /* @__PURE__ */ t("div", { children: [
                /* @__PURE__ */ e("div", { className: "font-medium text-text mb-1", children: "Commits by day" }),
                /* @__PURE__ */ e("div", { className: "flex items-end gap-1 h-16", "aria-label": "Commits by day", children: h.days.map((s) => {
                  const v = Math.max(...h.days.map((T) => T.commits));
                  return /* @__PURE__ */ e(
                    "div",
                    {
                      title: `${s.day}: ${s.commits}`,
                      className: "flex-1 min-w-[6px] rounded-t bg-accent",
                      style: { height: `${Math.max(6, s.commits / v * 100)}%` }
                    },
                    s.day
                  );
                }) })
              ] })
            ] })
          ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Reading the .kiro folder..." })
        ] }),
        /* @__PURE__ */ t(K, { children: [
          /* @__PURE__ */ e(R, { children: "Kiro Crew sessions that built it" }),
          /* @__PURE__ */ e("p", { className: "text-sm text-muted mb-2", children: "One per line: date | title | what it built. Only titles and dates go into the proof, never chat text. Ask the Keeper to fill this from your session history." }),
          /* @__PURE__ */ e(
            "textarea",
            {
              value: U,
              onChange: (s) => q(s.target.value),
              rows: 6,
              "aria-label": "Kiro Crew sessions",
              className: "w-full rounded-lg border border-border bg-bg p-3 font-mono text-xs text-text",
              placeholder: "2026-12-04 | Haunted hour | timeline dial, ghost trails"
            }
          ),
          /* @__PURE__ */ e("div", { className: "mt-2", children: /* @__PURE__ */ e(b, { busy: w === "sessions", onClick: ae, children: "Save sessions" }) })
        ] }),
        /* @__PURE__ */ e(he, { repo: l.repo }),
        /* @__PURE__ */ e(me, { repo: l.repo, busy: w, run: j }),
        /* @__PURE__ */ t(K, { children: [
          /* @__PURE__ */ t("div", { className: "flex items-center justify-between gap-2 mb-2 flex-wrap", children: [
            /* @__PURE__ */ e(R, { children: "The proof" }),
            /* @__PURE__ */ t("div", { className: "flex gap-2", children: [
              /* @__PURE__ */ e(b, { busy: w === "preview", onClick: re, children: "Preview" }),
              /* @__PURE__ */ e(b, { primary: !0, busy: w === "write", disabled: !P, onClick: ie, children: "Write the proof" })
            ] })
          ] }),
          P ? /* @__PURE__ */ t(A, { children: [
            /* @__PURE__ */ t("p", { className: "text-xs text-muted mb-2", children: [
              "Will be written to ",
              P.target
            ] }),
            /* @__PURE__ */ e("pre", { className: "max-h-96 overflow-auto rounded-lg border border-border bg-bg p-3 text-xs whitespace-pre-wrap text-text", children: P.markdown })
          ] }) : /* @__PURE__ */ e("p", { className: "text-sm text-muted", children: "Preview it first. Write is only enabled after you have read it." })
        ] })
      ] })
    ] })
  ] });
}
export {
  Ne as default
};
