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
