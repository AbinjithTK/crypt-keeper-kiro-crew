import { useAppApi, useChatLauncher, useNotify } from '@kirocrew/app-sdk'
import { Badge, Btn, Card, CardTitle, EmptyState, Input, PageHeader, StatCard } from '@kirocrew/app-sdk/ui'
import { useCallback, useEffect, useMemo, useState } from 'react'

type Status = 'pass' | 'warn' | 'fail'
interface Rite { id: string; title: string; status: Status; summary: string; details: string[]; fix: string }
interface Report {
  repo: string; name: string; checked_at: string; verdict: string
  counts: Record<Status, number>; rites: Rite[]
}
interface Session { title: string; date: string; note: string }
interface Grave { repo: string; since: string | null; until: string | null; last: Report | null; sessions: Session[] }
interface Spec { name: string; docs: string[]; tasks_done: number; tasks_total: number }
interface Scene {
  kind: string; seconds: number; start: number; expression: string; voiceover: string
  visual: string; onscreen_text: string; motion: string; transition: string
}
interface Kit {
  source: string; product: string; total_seconds: number; scenes: Scene[]
  voiceover: string; voiceover_plain: string; voice_direction: string
  thumbnail_prompt: string; thumbnail_negative: string; thumbnail_text: string
}
type KitTab = 'voice' | 'thumb' | 'scenes'
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <Btn onClick={() => { void navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500) }) }}>
      {done ? 'Copied' : label}
    </Btn>
  )
}

function DemoKit({ repo, busy, run }: {
  repo: string; busy: string | null
  run: <T>(label: string, fn: () => Promise<T>) => Promise<T | undefined>
}) {
  const api = useAppApi()
  const notify = useNotify()
  const { openChat } = useChatLauncher()
  const [kit, setKit] = useState<Kit | null>(null)
  const [style, setStyle] = useState<'angle' | 'square' | 'plain'>('angle')
  const [tab, setTab] = useState<KitTab>('voice')

  const load = (draft: boolean) => run('kit', async () => {
    setKit(await api.get<Kit>(`${BASE}/demo${q(repo)}&style=${style}${draft ? '&draft=1' : ''}`))
  })
  useEffect(() => { setKit(null) }, [repo])

  const write = () => run('kitwrite', async () => {
    const r = await api.post<{ written: string[] }>(`${BASE}/demo/write`, { repo, style })
    notify(`Wrote ${r.written.length} files to docs/demo`, { type: 'success' })
  })

  const askKeeper = () => openChat({
    agent: 'crypt-keeper',
    message: `Write the demo kit for ${repo} with ${style} expression tags: a voice-over under 3 minutes, ` +
      'a thumbnail prompt, and a motion graphics scene list. Start from the draft, make it sound human, ' +
      'show it to me, then save it.',
  })

  const tabs: [KitTab, string][] = [['voice', 'Voice-over'], ['thumb', 'Thumbnail'], ['scenes', 'Motion scenes']]

  return (
    <Card>
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <CardTitle>Demo kit</CardTitle>
        <div className="flex gap-2 flex-wrap items-center">
          <label className="text-xs text-muted flex items-center gap-1">Tags
            <select value={style} onChange={e => setStyle(e.target.value as typeof style)}
              className="rounded-md border border-border bg-bg px-2 py-1 text-sm text-text">
              <option value="angle">&lt;warm&gt;</option>
              <option value="square">[warm]</option>
              <option value="plain">None</option>
            </select>
          </label>
          <Btn busy={busy === 'kit'} onClick={() => load(false)}>{kit ? 'Reload' : 'Make the kit'}</Btn>
          <Btn onClick={askKeeper}>Write with the Keeper</Btn>
          <Btn primary busy={busy === 'kitwrite'} disabled={!kit} onClick={write}>Save to docs/demo</Btn>
        </div>
      </div>
      <p className="text-sm text-muted mb-3">
        A voice-over with expression tags ready for a voice model, a thumbnail prompt, and the scene list for the
        motion graphics. The draft comes from your README and .kiro. The Keeper rewrites it so it sounds like you.
      </p>
      {!kit ? <p className="text-sm text-muted">Press Make the kit.</p> : (
        <>
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <div role="tablist" className="flex gap-1">
              {tabs.map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                  className={`rounded-md px-3 py-1.5 text-sm ${tab === id ? 'bg-bg-hover text-text font-medium' : 'text-muted hover:text-text'}`}>
                  {label}
                </button>
              ))}
            </div>
            <Badge variant={kit.total_seconds <= 180 ? 'ok' : 'err'}>{clock(kit.total_seconds)} long</Badge>
            <Badge variant="muted">{kit.source === 'keeper' ? 'Written by the Keeper' : 'Draft'}</Badge>
            {kit.source === 'keeper' && <Btn onClick={() => load(true)}>Show the draft</Btn>}
          </div>

          {tab === 'voice' && (
            <div className="space-y-2">
              <p className="text-xs text-muted">{kit.voice_direction}</p>
              <pre className="max-h-96 overflow-auto rounded-lg border border-border bg-bg p-3 text-sm whitespace-pre-wrap text-text">{kit.voiceover}</pre>
              <div className="flex gap-2"><CopyBtn text={kit.voiceover} label="Copy with tags" /><CopyBtn text={kit.voiceover_plain} label="Copy as captions" /></div>
            </div>
          )}

          {tab === 'thumb' && (
            <div className="space-y-3 text-sm">
              <div><div className="font-medium text-text mb-1">Prompt</div>
                <pre className="rounded-lg border border-border bg-bg p-3 whitespace-pre-wrap text-text">{kit.thumbnail_prompt}</pre></div>
              <div><div className="font-medium text-text mb-1">Leave out</div><div className="text-muted">{kit.thumbnail_negative}</div></div>
              <div><div className="font-medium text-text mb-1">Title on top</div><div className="text-text font-semibold tracking-wide">{kit.thumbnail_text}</div></div>
              <div className="flex gap-2"><CopyBtn text={kit.thumbnail_prompt} label="Copy prompt" /><CopyBtn text={kit.thumbnail_negative} label="Copy leave out" /></div>
            </div>
          )}

          {tab === 'scenes' && (
            <>
              <div className="flex h-3 rounded overflow-hidden mb-3" aria-label="Timeline">
                {kit.scenes.map((s, i) => (
                  <div key={i} title={`${s.onscreen_text} ${s.seconds} s`} style={{ flexGrow: s.seconds }}
                    className={`${i % 2 ? 'bg-accent' : 'bg-accent/60'} border-r border-bg last:border-r-0`} />
                ))}
              </div>
              <ol className="space-y-3">
                {kit.scenes.map((s, i) => (
                  <li key={i} className="rounded-lg border border-border p-3 text-sm">
                    <div className="flex justify-between gap-2 mb-1">
                      <span className="font-medium text-text">{i + 1}. {s.onscreen_text}</span>
                      <span className="text-xs text-muted">{clock(s.start)} · {s.seconds} s · {s.expression}</span>
                    </div>
                    <div className="text-text mb-1">{s.voiceover}</div>
                    <div className="text-muted"><span className="text-text">Visual:</span> {s.visual}</div>
                    <div className="text-muted"><span className="text-text">Motion:</span> {s.motion}</div>
                    <div className="text-muted"><span className="text-text">Out:</span> {s.transition}</div>
                  </li>
                ))}
              </ol>
              <div className="mt-2"><CopyBtn text={JSON.stringify(kit.scenes, null, 2)} label="Copy scenes as JSON" /></div>
            </>
          )}
        </>
      )}
    </Card>
  )
}

interface Fact { ok: boolean; text: string; source: string }
interface Criterion { name: string; description: string; weight: number; group: string }
interface Row { criterion: string; group: string; weight: number; passes: number[]; score: number; spread: number; evidence: string[]; gaps: string[]; fix_first: string }
interface Tribunal {
  criteria: { hackathon: string; scale: number; stages: string; judges: string; source: string; criteria: Criterion[] } | null
  evidence: Record<string, Fact[]>
  verdict: { scale: number; rows: Row[]; overall: number; stage_one: string; summary: string; judged_at: string } | null
}

function TribunalCard({ repo }: { repo: string }) {
  const api = useAppApi()
  const { openChat } = useChatLauncher()
  const [t, setT] = useState<Tribunal | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const load = useCallback(() => {
    api.get<Tribunal>(`${BASE}/tribunal${q(repo)}`).then(x => { setT(x); setErr(null) }).catch(e => setErr(errText(e)))
  }, [api, repo])
  useEffect(() => { load() }, [load])

  const summon = () => openChat({
    agent: 'crypt-keeper',
    message: `Hold the tribunal for ${repo}. Ask me which hackathon if you cannot tell, fetch its judging criteria, ` +
      'rules and judges with the Devpost MCP, then score it in three blind passes without bias and store the verdict.',
  })

  const v = t?.verdict
  const rowFor = (name: string) => v?.rows.find(r => r.criterion === name)
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <CardTitle>The tribunal</CardTitle>
        <div className="flex gap-2"><Btn onClick={load}>Refresh</Btn><Btn primary onClick={summon}>Summon the judges</Btn></div>
      </div>
      <p className="text-sm text-muted mb-3">
        Scores the repo against the event's own criteria, fetched from Devpost word for word. Facts come first from the
        repo; the Keeper then scores in three blind passes and keeps the middle one. Every score must cite evidence and name a gap.
      </p>
      {err && <p className="text-sm text-danger">{err}</p>}
      {!t ? <p className="text-sm text-muted">Reading the evidence...</p> : !t.criteria ? (
        <p className="text-sm text-muted">No criteria yet. Press Summon the judges.</p>
      ) : (
        <>
          <div className="text-xs text-muted mb-3 space-y-1">
            <div><span className="text-text">{t.criteria.hackathon}</span> · scale 0 to {t.criteria.scale} · {t.criteria.source}</div>
            {t.criteria.judges && <div>Judges: {t.criteria.judges}</div>}
            {t.criteria.stages && <div>Stages: {t.criteria.stages}</div>}
          </div>
          {v && (
            <div className="flex items-baseline gap-3 mb-3 flex-wrap">
              <div className="text-3xl font-semibold text-text">{v.overall}<span className="text-base text-muted"> / 100</span></div>
              {v.stage_one && <Badge variant={/^pass/i.test(v.stage_one) ? 'ok' : 'err'}>Stage one: {v.stage_one}</Badge>}
            </div>
          )}
          {v?.summary && <p className="text-sm text-text mb-3">{v.summary}</p>}
          <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
            {t.criteria.criteria.map(c => {
              const r = rowFor(c.name)
              const facts = t.evidence[c.group] ?? []
              return (
                <div key={c.name} className="rounded-t-[36px] rounded-b-lg border border-border px-4 pt-5 pb-3">
                  <div className="flex justify-between items-baseline gap-2">
                    <div className="font-medium text-text">{c.name}</div>
                    <div className="text-xs text-muted">{Math.round(c.weight * 100)}%</div>
                  </div>
                  {r ? (
                    <div className="my-2">
                      <span className="text-2xl font-semibold text-text">{r.score}</span>
                      <span className="text-muted"> / {v!.scale}</span>
                      <span className="text-xs text-muted ml-2">passes {r.passes.join(', ')}{r.spread > 2 ? ' · judges disagree' : ''}</span>
                    </div>
                  ) : <div className="my-2 text-sm text-muted">Not scored yet</div>}
                  <ul className="text-xs space-y-0.5 mb-2">
                    {facts.map((f, i) => (
                      <li key={i} className={f.ok ? 'text-text' : 'text-muted'}>{f.ok ? '✓' : '✗'} {f.text}</li>
                    ))}
                  </ul>
                  {r && (
                    <div className="text-xs space-y-1">
                      {r.gaps.map((g, i) => <div key={i} className="text-muted">Gap: {g}</div>)}
                      {r.fix_first && <div className="text-text">Fix first: {r.fix_first}</div>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </Card>
  )
}

interface Ledger {
  name: string; total_commits: number
  inventory: { specs: Spec[]; steering: { name: string; title: string }[]; hooks: { name: string }[]; agents: { name: string }[]; skills: { name: string }[] }
  kiro_commits: { sha: string; when: string; subject: string }[]
  days: { day: string; commits: number }[]
}

const BASE = '/api/apps/crypt-keeper'
const q = (repo: string) => `?repo=${encodeURIComponent(repo)}`

const STATUS_LABEL: Record<Status, string> = { pass: 'At rest', warn: 'Restless', fail: 'Risen' }
const STATUS_BADGE: Record<Status, 'ok' | 'warn' | 'err'> = { pass: 'ok', warn: 'warn', fail: 'err' }

function errText(e: unknown): string {
  const body = (e as { body?: string })?.body
  if (body) {
    try { return JSON.parse(body).error ?? body } catch { return body }
  }
  return e instanceof Error ? e.message : String(e)
}

function sessionsToText(s: Session[]): string {
  return s.map(x => [x.date, x.title, x.note].filter(Boolean).join(' | ')).join('\n')
}

function textToSessions(t: string): Session[] {
  return t.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const parts = l.split('|').map(p => p.trim())
    if (parts.length === 1) return { date: '', title: parts[0], note: '' }
    const looksLikeDate = /^\d{4}-\d{2}-\d{2}/.test(parts[0])
    return looksLikeDate
      ? { date: parts[0], title: parts[1] ?? '', note: parts.slice(2).join(' | ') }
      : { date: '', title: parts[0], note: parts.slice(1).join(' | ') }
  })
}

function Headstone({ grave, active, onPick }: { grave: Grave; active: boolean; onPick: () => void }) {
  const r = grave.last
  const worst: Status = r ? (r.counts.fail ? 'fail' : r.counts.warn ? 'warn' : 'pass') : 'warn'
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={`text-left rounded-t-[40px] rounded-b-lg border px-4 pt-5 pb-3 min-h-[120px] transition-colors ${
        active ? 'border-accent bg-bg-hover' : 'border-border hover:bg-bg-hover'
      }`}
    >
      <div className="text-xs text-muted mb-1">Here lies</div>
      <div className="font-semibold text-text truncate">{r?.name ?? grave.repo.split(/[\\/]/).pop()}</div>
      <div className="text-xs text-muted truncate mb-2" title={grave.repo}>{grave.repo}</div>
      <Badge variant={STATUS_BADGE[worst]}>{r ? STATUS_LABEL[worst] : 'Not checked'}</Badge>
    </button>
  )
}

function RiteRow({ rite }: { rite: Rite }) {
  const [open, setOpen] = useState(rite.status !== 'pass')
  const has = rite.details.length > 0 || !!rite.fix
  return (
    <li className="border-b border-border last:border-b-0 py-3">
      <div className="flex items-start gap-3">
        <Badge variant={STATUS_BADGE[rite.status]}>{STATUS_LABEL[rite.status]}</Badge>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-text">{rite.title}</div>
          <div className="text-sm text-muted">{rite.summary}</div>
          {open && has && (
            <div className="mt-2 text-sm">
              {rite.details.map((d, i) => <div key={i} className="text-muted font-mono text-xs break-all">{d}</div>)}
              {rite.fix && <div className="mt-1 text-text">What to do: {rite.fix}</div>}
            </div>
          )}
        </div>
        {has && (
          <Btn onClick={() => setOpen(o => !o)} aria-expanded={open}>{open ? 'Hide' : 'Details'}</Btn>
        )}
      </div>
    </li>
  )
}

export default function CryptKeeper() {
  const api = useAppApi()
  const notify = useNotify()
  const { openChat } = useChatLauncher()

  const [graves, setGraves] = useState<Grave[] | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [path, setPath] = useState('')
  const [since, setSince] = useState('2026-10-30T09:00-07:00')
  const [until, setUntil] = useState('2026-12-04T14:00-08:00')
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [ledger, setLedger] = useState<Ledger | null>(null)
  const [sessionsText, setSessionsText] = useState('')
  const [epitaph, setEpitaph] = useState<{ markdown: string; target: string } | null>(null)

  const grave = useMemo(() => graves?.find(g => g.repo === picked) ?? null, [graves, picked])

  const refresh = useCallback(async () => {
    try {
      const r = await api.get<{ graves: Grave[] }>(`${BASE}/graves`)
      setGraves(r.graves)
      setPicked(p => p ?? r.graves[0]?.repo ?? null)
      setErr(null)
    } catch (e) {
      setGraves([])
      setErr(`The crypt did not answer: ${errText(e)}`)
    }
  }, [api])

  useEffect(() => { void refresh() }, [refresh])

  useEffect(() => {
    setLedger(null)
    setEpitaph(null)
    if (!grave) return
    setSessionsText(sessionsToText(grave.sessions ?? []))
    api.get<Ledger>(`${BASE}/ledger${q(grave.repo)}`).then(setLedger).catch(e => setErr(errText(e)))
  }, [api, grave?.repo]) // eslint-disable-line react-hooks/exhaustive-deps

  const replace = (g: Grave) => setGraves(list => {
    const rest = (list ?? []).filter(x => x.repo !== g.repo)
    return [g, ...rest]
  })

  async function run<T>(label: string, fn: () => Promise<T>): Promise<T | undefined> {
    setBusy(label); setErr(null)
    try { return await fn() } catch (e) { setErr(errText(e)); return undefined } finally { setBusy(null) }
  }

  const bury = () => run('bury', async () => {
    const g = await api.post<Grave>(`${BASE}/graves`, { path, since: since || null, until: until || null })
    replace(g); setPicked(g.repo); setPath('')
    notify(`${g.last?.name ?? 'Repo'} is in the crypt`, { type: 'success' })
  })

  const recheck = () => grave && run('rite', async () => {
    const g = await api.post<Grave>(`${BASE}/rite`, { repo: grave.repo })
    replace(g)
  })

  const forget = () => grave && run('forget', async () => {
    await api.del(`${BASE}/graves${q(grave.repo)}`)
    setGraves(list => (list ?? []).filter(x => x.repo !== grave.repo))
    setPicked(null)
  })

  const saveSessions = () => grave && run('sessions', async () => {
    const g = await api.post<Grave>(`${BASE}/sessions`, { repo: grave.repo, sessions: textToSessions(sessionsText) })
    replace(g)
    notify('Sessions saved', { type: 'success' })
  })

  const preview = () => grave && run('preview', async () => {
    setEpitaph(await api.get(`${BASE}/epitaph${q(grave.repo)}`))
  })

  const write = () => grave && run('write', async () => {
    const r = await api.post<{ written: string }>(`${BASE}/epitaph`, { repo: grave.repo })
    notify(`Written to ${r.written}`, { type: 'success' })
  })

  const askKeeper = () => grave && openChat({
    agent: 'crypt-keeper',
    message:
      `Run the rites on ${grave.repo}` +
      (grave.since ? ` for the window ${grave.since} to ${grave.until ?? 'now'}` : '') +
      '. Then list my Kiro Crew sessions that built it, record them, and show me the proof file before writing it.',
  })

  const r = grave?.last ?? null
  const inv = ledger?.inventory

  return (
    <>
      <PageHeader
        title="Crypt Keeper"
        subtitle="Checks a repo before you hand it in, and writes the proof of how Kiro built it."
      />
      <div className="px-6 pb-10 overflow-y-auto flex-1 min-h-0 space-y-5">
        <Card>
          <CardTitle>Bring a repo to the crypt</CardTitle>
          <p className="text-sm text-muted mb-3">
            Give the folder of a git repo. Dates are the event window; every commit is checked against them.
            Nothing in the repo changes until you press Write the proof.
          </p>
          <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_auto] items-end">
            <label className="text-xs text-muted">Repo folder
              <Input value={path} onChange={e => setPath(e.target.value)} placeholder="F:\\work\\my-app" />
            </label>
            <label className="text-xs text-muted">Window opens
              <Input value={since} onChange={e => setSince(e.target.value)} placeholder="2026-10-30T09:00-07:00" />
            </label>
            <label className="text-xs text-muted">Window closes
              <Input value={until} onChange={e => setUntil(e.target.value)} placeholder="2026-12-04T14:00-08:00" />
            </label>
            <Btn primary busy={busy === 'bury'} disabled={!path.trim()} onClick={bury}>Run the rites</Btn>
          </div>
        </Card>

        {err && (
          <div role="alert" className="rounded-lg border border-danger px-4 py-3 text-sm text-danger">{err}</div>
        )}

        {graves === null ? (
          <p className="text-sm text-muted">Opening the crypt...</p>
        ) : graves.length === 0 ? (
          <EmptyState icon={<span aria-hidden>🪦</span>} title="The crypt is empty"
            subtitle="Add a repo above. The Keeper checks secrets, the .kiro folder, the license, the dates and what judges will see." />
        ) : (
          <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
            {graves.map(g => <Headstone key={g.repo} grave={g} active={g.repo === picked} onPick={() => setPicked(g.repo)} />)}
          </div>
        )}

        {grave && (
          <>
            <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(140px,1fr))]">
              <StatCard label="At rest" value={r?.counts.pass ?? '-'} accent />
              <StatCard label="Restless" value={r?.counts.warn ?? '-'} />
              <StatCard label="Risen" value={r?.counts.fail ?? '-'} />
              <StatCard label="Specs" value={inv?.specs.length ?? '-'} />
              <StatCard label="Hooks" value={inv?.hooks.length ?? '-'} />
              <StatCard label="Commits" value={ledger?.total_commits ?? '-'} />
            </div>

            <Card>
              <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                <CardTitle>The rites</CardTitle>
                <div className="flex gap-2">
                  <Btn busy={busy === 'rite'} onClick={recheck}>Check again</Btn>
                  <Btn onClick={askKeeper}>Ask the Keeper</Btn>
                  <Btn danger busy={busy === 'forget'} onClick={forget}>Remove from crypt</Btn>
                </div>
              </div>
              {r ? (
                <>
                  <p className="text-xs text-muted mb-2">Checked {new Date(r.checked_at).toLocaleString()}</p>
                  <ul>{r.rites.map(x => <RiteRow key={x.id} rite={x} />)}</ul>
                </>
              ) : <p className="text-sm text-muted">Not checked yet. Press Check again.</p>}
            </Card>

            <Card>
              <CardTitle>What .kiro says</CardTitle>
              {!ledger ? <p className="text-sm text-muted">Reading the .kiro folder...</p> : (
                <div className="grid gap-4 md:grid-cols-2 text-sm">
                  <div>
                    <div className="font-medium text-text mb-1">Specs</div>
                    {inv!.specs.length === 0 && <div className="text-muted">No specs.</div>}
                    {inv!.specs.map(s => (
                      <div key={s.name} className="flex justify-between gap-2 py-0.5">
                        <span className="font-mono text-xs truncate">{s.name}</span>
                        <span className="text-muted text-xs">{s.tasks_total ? `${s.tasks_done}/${s.tasks_total} tasks` : s.docs.join(', ')}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <div>
                      <div className="font-medium text-text mb-1">Steering</div>
                      {inv!.steering.map(s => <div key={s.name} className="text-muted">{s.title}</div>)}
                    </div>
                    <div>
                      <div className="font-medium text-text mb-1">Hooks</div>
                      {inv!.hooks.map(h => <div key={h.name} className="text-muted font-mono text-xs">{h.name}</div>)}
                    </div>
                    <div>
                      <div className="font-medium text-text mb-1">Commits by day</div>
                      <div className="flex items-end gap-1 h-16" aria-label="Commits by day">
                        {ledger.days.map(d => {
                          const max = Math.max(...ledger.days.map(x => x.commits))
                          return (
                            <div key={d.day} title={`${d.day}: ${d.commits}`} className="flex-1 min-w-[6px] rounded-t bg-accent"
                              style={{ height: `${Math.max(6, (d.commits / max) * 100)}%` }} />
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </Card>

            <Card>
              <CardTitle>Kiro Crew sessions that built it</CardTitle>
              <p className="text-sm text-muted mb-2">
                One per line: date | title | what it built. Only titles and dates go into the proof, never chat text.
                Ask the Keeper to fill this from your session history.
              </p>
              <textarea
                value={sessionsText}
                onChange={e => setSessionsText(e.target.value)}
                rows={6}
                aria-label="Kiro Crew sessions"
                className="w-full rounded-lg border border-border bg-bg p-3 font-mono text-xs text-text"
                placeholder="2026-12-04 | Haunted hour | timeline dial, ghost trails"
              />
              <div className="mt-2"><Btn busy={busy === 'sessions'} onClick={saveSessions}>Save sessions</Btn></div>
            </Card>

            <TribunalCard repo={grave.repo} />

            <DemoKit repo={grave.repo} busy={busy} run={run} />

            <Card>
              <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <CardTitle>The proof</CardTitle>
                <div className="flex gap-2">
                  <Btn busy={busy === 'preview'} onClick={preview}>Preview</Btn>
                  <Btn primary busy={busy === 'write'} disabled={!epitaph} onClick={write}>Write the proof</Btn>
                </div>
              </div>
              {epitaph ? (
                <>
                  <p className="text-xs text-muted mb-2">Will be written to {epitaph.target}</p>
                  <pre className="max-h-96 overflow-auto rounded-lg border border-border bg-bg p-3 text-xs whitespace-pre-wrap text-text">{epitaph.markdown}</pre>
                </>
              ) : <p className="text-sm text-muted">Preview it first. Write is only enabled after you have read it.</p>}
            </Card>
          </>
        )}
      </div>
    </>
  )
}
