#!/usr/bin/env node
// KAIROS dashboard: a read-only view over the .kairos/ folders of one or more projects.
//
// Deterministic, no model, no dependencies. It reads ledger/run.md, _usage.md, _tracking.md and the ledger
// tables, and writes nothing inside any .kairos/ folder.
//
//   node dashboard.mjs [root ...] [--since <date>] [--project <name>] [--out <file>] [--depth <n>] [--json] [--no-timeline]
//
//   root        folders to search for <project>/.kairos/<feature_folder>/ledger/run.md (default: cwd)
//   --since     only issues whose last activity is on or after the date (YYYY-MM-DD)
//   --project   only the project whose folder name equals it (case ignored) or whose path contains it
//   --out       HTML file to write, must end in .html (default: a file in the system temp folder; never inside .kairos/)
//   --depth     how deep to look for .kairos/ under a root (default 4)
//   --json      print the aggregated data and write no HTML
//   --no-timeline  leave the per-issue log timelines out of the page (and of --json), to keep it small
//
// The format of _tracking.md's ## Log is free text written by a model: every read here is defensive,
// a line it does not understand is counted as unreadable and skipped, and nothing is fatal.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const argv = process.argv.slice(2)
const VALUE_FLAGS = ['since', 'project', 'out', 'depth']
const opts = {}
const roots = []
let asJson = false
let noTimeline = false
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === '--json') asJson = true
  else if (a === '--no-timeline') noTimeline = true
  else if (a.startsWith('--') && VALUE_FLAGS.includes(a.slice(2))) opts[a.slice(2)] = argv[++i]
  else if (a.startsWith('--')) { console.log(`Unknown option ${a}`); process.exit(1) }
  else roots.push(a)
}
if (roots.length === 0) roots.push(process.cwd())
const maxDepth = Number.isInteger(Number(opts.depth)) && Number(opts.depth) >= 0 ? Number(opts.depth) : 4
const sinceMs = opts.since ? Date.parse(/^\d{4}-\d\d-\d\d$/.test(opts.since) ? `${opts.since}T00:00:00Z` : opts.since) : null
if (opts.since && Number.isNaN(sinceMs)) { console.log(`Cannot read --since "${opts.since}", use YYYY-MM-DD.`); process.exit(1) }

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.vitepress', '.claude'])
const stats = { readErrors: 0, unreadableLines: 0 }

const readText = (file) => {
  try { return fs.readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n') } catch (err) {
    if (err.code !== 'ENOENT') stats.readErrors++
    return null
  }
}
const listDir = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }) } catch { return [] } }

// ---------- discovery ----------

function findProjects(root) {
  const found = []
  const walk = (dir, depth) => {
    const entries = listDir(dir)
    if (entries.some((e) => e.isDirectory() && e.name === '.kairos')) found.push(dir)
    if (depth >= maxDepth) return
    for (const e of entries) {
      if (e.isDirectory() && e.name !== '.kairos' && !SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), depth + 1)
    }
  }
  walk(path.resolve(root), 0)
  return found
}

// ---------- small parsers ----------

function frontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---/.exec(text || '')
  const out = {}
  if (!m) return out
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z_]+):\s*(.*?)\s*$/.exec(line)
    if (kv) out[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1')
  }
  return out
}

// Rows of the first Markdown table found after `heading` (or anywhere when heading is null), as cell arrays.
function tableAfter(text, heading) {
  let from = 0
  if (heading) {
    const i = text.indexOf(heading)
    if (i < 0) return null
    from = i
  }
  const lines = text.slice(from).split('\n')
  const rows = []
  let started = false
  for (let k = heading ? 1 : 0; k < lines.length; k++) {
    const l = lines[k].trim()
    if (l.startsWith('|')) {
      started = true
      rows.push(l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
    } else if (started) break
    else if (heading && l.startsWith('## ')) break
  }
  return rows.length ? rows : null
}

const num = (s) => {
  const n = Number(String(s ?? '').replace(/[,\s]/g, ''))
  return Number.isFinite(n) ? n : 0
}

// ---------- _usage.md ----------

const emptyBuckets = () => ({ input: 0, output: 0, cacheWrite: 0, cacheRead: 0 })
const addBuckets = (a, b) => { for (const k of Object.keys(a)) a[k] += b[k] || 0 }

// Rows of the agent table (the first table), plus the orchestrator's session total (an upper bound).
function parseUsage(text) {
  const rows = []
  const orchestrator = emptyBuckets()
  let hasOrchestrator = false
  const lines = text.split('\n')
  let header = null
  let kind = null
  for (const raw of lines) {
    const l = raw.trim()
    if (!l.startsWith('|')) { header = null; kind = null; continue }
    const cells = l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
    const lower = cells.map((c) => c.toLowerCase())
    if (lower.includes('agent') && lower.includes('model')) { header = lower; kind = 'agents'; continue }
    if (lower[0] === 'session' && lower.includes('model')) { header = lower; kind = 'orchestrator'; continue }
    if (!header || /^-+$/.test(cells[0].replace(/:/g, '')) || /^[-:\s|]+$/.test(l)) continue
    const at = (name) => num(cells[header.indexOf(name)])
    const b = { input: at('input'), output: at('output'), cacheWrite: at('cache write'), cacheRead: at('cache read') }
    if (kind === 'agents') {
      const label = cells[header.indexOf('agent')] || ''
      if (!/^\d+$/.test(cells[0]) || /total/i.test(label)) continue
      rows.push({ agent: label.replace(/\s*\(.*$/, '').trim() || 'unknown', model: cells[header.indexOf('model')] || 'unknown', ...b })
    } else if (kind === 'orchestrator') {
      hasOrchestrator = true
      addBuckets(orchestrator, b)
    }
  }
  return { rows, orchestrator: hasOrchestrator ? orchestrator : null }
}

// ---------- _tracking.md ----------

const AC_STATES = ['covered', 'manual', 'gap', 'changed', 'dropped', 'later', 'pending']

function parseAlignment(text) {
  const counts = Object.fromEntries(AC_STATES.map((s) => [s, 0]))
  const i = text.indexOf('## Issue Alignment')
  if (i < 0) return null
  const body = text.slice(i).split('\n## ')[0]
  let total = 0
  for (const l of body.split('\n')) {
    const cells = l.trim().startsWith('|') ? l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()) : null
    if (!cells || !/^AC-\d+/i.test(cells[0])) continue
    const state = AC_STATES.find((s) => cells[1] && cells[1].toLowerCase().startsWith(s))
    if (!state) continue
    // "AC-1 to AC-24" is one row standing for a range.
    const range = /^AC-(\d+)\s+(?:to|-|–)\s+AC-(\d+)/i.exec(cells[0])
    const n = range ? Math.max(1, Number(range[2]) - Number(range[1]) + 1) : 1
    counts[state] += n
    total += n
  }
  return total ? counts : null
}

// date | phase | verdict | human choice | note ...   The date is YYYY-MM-DD, optionally THH:MMZ, or `unknown`.
const TS = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d))?Z?)?$/
function parseTs(s) {
  const m = TS.exec(s)
  if (!m) return null
  const precise = m[4] !== undefined
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], precise ? +m[4] : 0, precise ? +m[5] : 0, m[6] ? +m[6] : 0)
  return Number.isNaN(ms) ? null : { ms, precise, date: `${m[1]}-${m[2]}-${m[3]}` }
}

const phaseKey = (p) => {
  if (/^after run/i.test(p.trim())) return 'after run'
  const m = /^(\d+[a-z]?(?:\.\d+)?|[A-Za-z][\w-]*)/.exec(p.trim())
  return m ? m[1].toLowerCase() : 'other'
}

const GATE_ANSWER = /^(approve|request changes|stop|start|skip)/i
const NONE = /^(none|-|—|–|n\/a)?\.?$/i

function parseLog(text) {
  const i = text.indexOf('## Log')
  const out = { events: [], unreadable: 0 }
  if (i < 0) return out
  for (const raw of text.slice(i).split('\n').slice(1)) {
    if (raw.startsWith('## ')) break
    const line = raw.trim()
    if (!line) continue
    const parts = line.split(' | ').map((p) => p.trim())
    const tsRaw = parts[0]
    const unknown = /^unknown$/i.test(tsRaw)
    const ts = unknown ? null : parseTs(tsRaw)
    if (!unknown && !ts) { out.unreadable++; continue }
    const phase = parts[1] || ''
    const verdict = parts[2] || ''
    const choice = parts[3] || ''
    const auto = /continued automatically/i.test(line)
    const asked = !auto && (/gate/i.test(phase) || /\bgate\b/i.test(verdict) || /human choice/i.test(line) || GATE_ANSWER.test(verdict) || GATE_ANSWER.test(choice))
    const off = /off-recommendation:\s*([^|]*)/i.exec(line)
    const joined = `${phase} ${verdict}`
    out.events.push({
      ts, phase, key: phaseKey(phase), verdict, auto, asked,
      offLogged: Boolean(off), off: Boolean(off && !NONE.test(off[1].trim())),
      afterRun: /^after run$/i.test(phase),
      recheck: /recheck/i.test(joined) && !/dispatched|skipped|gate/i.test(joined),
      fixPass: /fix pass[^|]*?\s(?:returned|complete)/i.test(line.split(' | ').slice(1, 3).join(' ')) || /fix pass \S+ returned/i.test(joined),
      escalate: !auto && /escalat/i.test(line.replace(/\bno escalat\w*/gi, '')),
      text: line.length > 220 ? `${line.slice(0, 217)}...` : line,
    })
  }
  return out
}

// ---------- one feature folder ----------

const PHASE_FILES = [
  ['00-context', '00 context'], ['00b-impact', '0b impact'], ['00c-bug-triage', '0c triage'], ['00d-interview', '0d interview'],
  ['01-requirements', '1 requirements'], ['02-architecture', '2 architecture'], ['03-implementation-plan', '3a plan'],
  ['03-implementation', '3b implementation'], ['04-review', '4 review'], ['04b-security-review', '4.5 security'],
  ['05-test-verification', '5 tests'], ['05b-qa-plan', '5b qa plan'], ['06-deployment-plan', '6 release'], ['06b-documentation', '6b docs'],
]

function openRows(file, idPattern) {
  const text = readText(file)
  if (text === null) return null
  const rows = tableAfter(text, null)
  if (!rows) return 0
  const col = rows[0].findIndex((c) => c.toLowerCase() === 'status')
  if (col < 0) return 0
  let n = 0
  for (const r of rows.slice(1)) {
    if (!idPattern.test(r[0] || '')) continue
    const s = (r[col] || '').trim()
    if (s.includes('🔴') || /^(🟡\s*)?(open|aperta|reopened)\b/i.test(s)) n++
  }
  return n
}

const isoWeek = (ms) => {
  const d = new Date(ms)
  const day = (d.getUTCDay() + 6) % 7
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10)
}

function readFeature(dir, name) {
  const run = readText(path.join(dir, 'ledger', 'run.md'))
  const legacy = run === null || fs.existsSync(path.join(dir, '_recap.md')) || fs.existsSync(path.join(dir, 'ledger', 'audit-log.md'))
  if (legacy) return { folder: name, legacy: true }
  const fm = frontmatter(run)
  const tracking = readText(path.join(dir, '_tracking.md')) || ''
  const log = parseLog(tracking)
  stats.unreadableLines += log.unreadable
  const events = log.events

  // tokens: the current _usage.md plus the one of every archived run
  const usageFiles = [path.join(dir, '_usage.md')]
  const archived = listDir(path.join(dir, 'runs')).filter((e) => e.isDirectory() && /^run-\d+$/.test(e.name))
  for (const a of archived) usageFiles.push(path.join(dir, 'runs', a.name, '_usage.md'))
  let usageSeen = false
  const tokens = { total: emptyBuckets(), byModel: {}, byAgent: {}, orchestrator: null }
  for (const f of usageFiles) {
    const text = readText(f)
    if (text === null) continue
    usageSeen = true
    const u = parseUsage(text)
    for (const r of u.rows) {
      addBuckets(tokens.total, r)
      addBuckets((tokens.byModel[r.model] ??= emptyBuckets()), r)
      addBuckets((tokens.byAgent[r.agent] ??= emptyBuckets()), r)
    }
    if (u.orchestrator) addBuckets((tokens.orchestrator ??= emptyBuckets()), u.orchestrator)
  }

  // time: gaps between consecutive timed events, charged to the phase of the later one
  const timed = events.filter((e) => e.ts)
  const phaseHours = {}
  for (let i = 1; i < timed.length; i++) {
    const a = timed[i - 1].ts
    const b = timed[i].ts
    const hours = Math.max(0, b.ms - a.ms) / 3600000
    const approx = !(a.precise && b.precise)
    const p = (phaseHours[timed[i].key] ??= { hours: 0, n: 0, approx: false })
    // two date-only stamps of one day are a gap of 0 days, which only means "same day"
    p.hours += hours
    p.n++
    p.approx = p.approx || approx
  }
  const first = timed[0]?.ts || null
  const last = timed.length ? timed[timed.length - 1].ts : null
  const elapsedDays = first && last ? Math.round(((last.ms - first.ms) / 86400000) * 10) / 10 : null
  const elapsedApprox = Boolean(first && last && !(first.precise && last.precise))

  const startedMs = Date.parse(fm.started || '')
  let mtime = 0
  try { mtime = fs.statSync(path.join(dir, 'ledger', 'run.md')).mtimeMs } catch { /* keep 0 */ }
  const lastActivity = last ? last.ms : !Number.isNaN(startedMs) ? startedMs : mtime

  const present = new Set(listDir(dir).filter((e) => e.isFile() && e.name.endsWith('.md')).map((e) => e.name.replace(/\.md$/, '')))
  let lastPhase = 'not started'
  for (const [file, label] of PHASE_FILES) if (present.has(file)) lastPhase = label

  const gatePending = (fm.gate_pending || '-').replace(/^["']|["']$/g, '')
  const gatesAsked = events.filter((e) => e.asked).length
  const gatesAuto = events.filter((e) => e.auto).length
  const offLogged = events.filter((e) => e.offLogged).length
  return {
    folder: name,
    legacy: false,
    runStatus: fm.run_status || 'unknown',
    gatePending: gatePending === '-' || gatePending === '' ? null : gatePending,
    lastPhase,
    effort: fm.effort || null,
    size: fm.size || null,
    run: Number(fm.run) || 1,
    archivedRuns: archived.length,
    areas: (fm.areas || '').replace(/[[\]]/g, '') || null,
    tokens: usageSeen ? tokens : null,
    openQuestions: openRows(path.join(dir, 'ledger', 'open-questions.md'), /^Q\d+/i),
    openConstraints: openRows(path.join(dir, 'ledger', 'constraints.md'), /^C\d+/i),
    ac: parseAlignment(tracking),
    loopIterations: events.filter((e) => e.recheck).length,
    fixPasses: events.filter((e) => e.fixPass).length,
    gatesAsked,
    gatesAuto,
    offRecommendation: events.filter((e) => e.off).length,
    offLogged,
    escalates: events.filter((e) => e.escalate).length,
    afterRun: events.filter((e) => e.afterRun).length,
    unreadableLines: log.unreadable,
    phaseHours,
    firstEvent: first ? first.date : null,
    lastEvent: last ? last.date : null,
    elapsedDays,
    elapsedApprox,
    lastActivity,
    week: isoWeek(lastActivity),
    timeline: noTimeline ? null : events.map((e) => ({
      kind: e.auto ? 'auto' : e.asked ? 'asked' : e.afterRun ? 'after' : 'event',
      text: e.text,
    })),
  }
}

// ---------- collect ----------

const projects = []
const seen = new Set()
for (const root of roots) {
  for (const dir of findProjects(root)) {
    if (seen.has(dir)) continue
    seen.add(dir)
    const name = path.basename(dir)
    if (opts.project) {
      const want = opts.project.toLowerCase()
      if (name.toLowerCase() !== want && !dir.toLowerCase().includes(want)) continue
    }
    const kairos = path.join(dir, '.kairos')
    const issues = []
    const legacy = []
    for (const e of listDir(kairos)) {
      if (!e.isDirectory() || e.name.startsWith('_') || e.name === 'decisions') continue
      const folder = path.join(kairos, e.name)
      if (listDir(folder).length === 0) continue
      const f = readFeature(folder, e.name)
      if (f.legacy) legacy.push(f.folder)
      else if (sinceMs === null || f.lastActivity >= sinceMs) issues.push(f)
    }
    issues.sort((a, b) => b.lastActivity - a.lastActivity)
    projects.push({ name, path: dir, issues, legacy })
  }
}

// ---------- aggregates ----------

const all = projects.flatMap((p) => p.issues.map((i) => ({ project: p.name, ...i })))
const bump = (map, key, by = 1) => { map[key] = (map[key] || 0) + by }
const byStatus = {}
const tokensByAgent = {}
const tokensByModel = {}
const bySize = {}
const phaseTotals = {}
const weeks = {}
const totals = { tokens: emptyBuckets(), gatesAsked: 0, gatesAuto: 0, off: 0, offLogged: 0, fixPasses: 0, loopIterations: 0, escalates: 0, afterRun: 0, withoutUsage: 0 }

for (const i of all) {
  const status = i.gatePending ? 'waiting for you' : i.runStatus
  bump(byStatus, status)
  const wk = (weeks[i.week] ??= { week: i.week, tokens: emptyBuckets(), closed: 0, elapsed: [], gatesAsked: 0, gatesAuto: 0, issues: 0 })
  wk.issues++
  wk.gatesAsked += i.gatesAsked
  wk.gatesAuto += i.gatesAuto
  if (i.runStatus === 'complete') { wk.closed++; if (i.elapsedDays !== null) wk.elapsed.push(i.elapsedDays) }
  if (i.tokens) {
    addBuckets(totals.tokens, i.tokens.total)
    addBuckets(wk.tokens, i.tokens.total)
    for (const [k, b] of Object.entries(i.tokens.byAgent)) addBuckets((tokensByAgent[k] ??= emptyBuckets()), b)
    for (const [k, b] of Object.entries(i.tokens.byModel)) addBuckets((tokensByModel[k] ??= emptyBuckets()), b)
  } else totals.withoutUsage++
  const sz = (bySize[i.size || 'none'] ??= { size: i.size || 'none', issues: 0, withTokens: 0, tokens: emptyBuckets(), elapsed: [], gatesAsked: 0, gatesAuto: 0 })
  sz.issues++
  sz.gatesAsked += i.gatesAsked
  sz.gatesAuto += i.gatesAuto
  if (i.tokens) { sz.withTokens++; addBuckets(sz.tokens, i.tokens.total) }
  if (i.elapsedDays !== null) sz.elapsed.push(i.elapsedDays)
  for (const [k, v] of Object.entries(i.phaseHours)) {
    const t = (phaseTotals[k] ??= { phase: k, hours: 0, n: 0, approx: false })
    t.hours += v.hours; t.n += v.n; t.approx = t.approx || v.approx
  }
  totals.gatesAsked += i.gatesAsked
  totals.gatesAuto += i.gatesAuto
  totals.off += i.offRecommendation
  totals.offLogged += i.offLogged
  totals.fixPasses += i.fixPasses
  totals.loopIterations += i.loopIterations
  totals.escalates += i.escalates
  totals.afterRun += i.afterRun
}

const mean = (xs) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null)
const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'none']
const data = {
  generated: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
  roots: roots.map((r) => path.resolve(r)),
  filters: { since: opts.since || null, project: opts.project || null, depth: maxDepth },
  stats,
  totals: { ...totals, projects: projects.length, issues: all.length, legacy: projects.reduce((a, p) => a + p.legacy.length, 0) },
  byStatus,
  tokensByAgent,
  tokensByModel,
  bySize: SIZE_ORDER.filter((s) => bySize[s]).map((s) => ({
    ...bySize[s], elapsedMean: mean(bySize[s].elapsed), elapsed: undefined,
  })),
  phaseTotals: Object.values(phaseTotals).sort((a, b) => b.hours - a.hours),
  weeks: Object.values(weeks).sort((a, b) => a.week.localeCompare(b.week)).map((w) => ({ ...w, elapsedMean: mean(w.elapsed), elapsed: undefined })),
  projects,
}

if (asJson) {
  console.log(JSON.stringify(data, null, 2))
  process.exit(0)
}

// ---------- HTML ----------

const CSS = `
:root{--bg:#fff;--fg:#1c2330;--mut:#667085;--line:#e3e7ee;--card:#f6f8fb;--acc:#003d7a;--warn:#b54708;--bad:#b42318;--ok:#067647}
@media (prefers-color-scheme:dark){:root{--bg:#10151d;--fg:#e6eaf2;--mut:#98a2b3;--line:#2a3342;--card:#171e29;--acc:#7cb2ff;--warn:#fdb022;--bad:#f97066;--ok:#47cd89}}
*{box-sizing:border-box}body{margin:0;padding:24px;background:var(--bg);color:var(--fg);font:14px/1.45 system-ui,Segoe UI,sans-serif}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:28px 0 8px;border-bottom:1px solid var(--line);padding-bottom:4px}
.sub{color:var(--mut);font-size:12px}.tiles{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}
.tile{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 14px;min-width:110px}.tile b{display:block;font-size:20px}.tile span{color:var(--mut);font-size:12px}
table{border-collapse:collapse;width:100%;margin:6px 0}th,td{text-align:left;padding:4px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--mut);font-weight:600;font-size:12px;white-space:nowrap}th.s{cursor:pointer}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.badge{display:inline-block;padding:0 7px;border-radius:9px;font-size:12px;border:1px solid var(--line)}
.waiting{color:var(--warn);border-color:var(--warn)}.complete{color:var(--ok);border-color:var(--ok)}.stopped,.bad{color:var(--bad);border-color:var(--bad)}
.bar{display:inline-block;height:8px;background:var(--acc);border-radius:2px;vertical-align:middle}
.bar.a{background:var(--ok)}.ctl{display:flex;gap:8px;margin:8px 0}.ctl input,.ctl select{padding:4px 6px;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:6px}
details{margin:2px 0}summary{cursor:pointer;color:var(--acc)}.tl{font:12px/1.4 ui-monospace,Consolas,monospace;margin:4px 0 8px 8px}
.tl div{padding:1px 0;border-left:3px solid var(--line);padding-left:6px}.tl .asked{border-color:var(--warn)}.tl .auto{border-color:var(--ok)}.tl .after{border-color:var(--acc)}
.note{color:var(--mut);font-size:12px;max-width:900px}code{background:var(--card);padding:0 3px;border-radius:3px}
`

const JS = `
const D = JSON.parse(document.getElementById('data').textContent)
const $ = (id) => document.getElementById(id)
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const fmt = (n) => (n || 0).toLocaleString('en-US')
const nocache = (b) => b.input + b.output + b.cacheWrite
const kfmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n))
const tok = (t) => (t ? kfmt(nocache(t.total)) + ' <span class="sub">+' + kfmt(t.total.cacheRead) + ' cr</span>' : 'n/a')
const hrs = (h, approx) => (approx ? '~' : '') + (h >= 48 ? (h / 24).toFixed(1) + 'd' : h >= 1 ? h.toFixed(1) + 'h' : Math.round(h * 60) + 'm')
const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : 'n/a')
const status = (i) => (i.gatePending ? 'waiting' : i.runStatus)
const badge = (i) => '<span class="badge ' + (i.gatePending ? 'waiting' : i.runStatus === 'complete' ? 'complete' : i.runStatus === 'stopped' ? 'stopped' : '') + '">' + esc(i.gatePending ? 'waiting: ' + i.gatePending : i.runStatus) + '</span>'
const ac = (i) => (i.ac ? Object.entries(i.ac).filter(([, n]) => n).map(([k, n]) => n + ' ' + k).join(', ') : 'n/a')
const bars = (rows, key, cls) => { const m = Math.max(1, ...rows.map(key)); return (v) => '<span class="bar ' + (cls || '') + '" style="width:' + Math.round((120 * v) / m) + 'px"></span>' }

const T = D.totals
$('sub').textContent = 'Generated ' + D.generated + ' from ' + D.roots.join(', ') + (D.filters.since ? ', since ' + D.filters.since : '') + (D.filters.project ? ', project ' + D.filters.project : '') + '. Local view: .kairos/ is not shared between machines.'
$('tiles').innerHTML = [
  [T.projects, 'projects'], [T.issues, 'issues'], [D.byStatus['waiting for you'] || 0, 'waiting for you'],
  [kfmt(nocache(T.tokens)), 'tokens, no cache read'], [kfmt(T.tokens.cacheRead), 'cache read tokens'],
  [T.gatesAsked + ' / ' + T.gatesAuto, 'gates asked / automatic'], [pct(T.off, T.offLogged), 'off-recommendation'], [T.legacy, 'legacy folders'],
].map(([v, l]) => '<div class="tile"><b>' + v + '</b><span>' + l + '</span></div>').join('')

const all = D.projects.flatMap((p) => p.issues.map((i) => ({ ...i, project: p.name })))
$('proj').innerHTML = '<option value="">all projects</option>' + D.projects.map((p) => '<option>' + esc(p.name) + '</option>').join('')
$('stat').innerHTML = '<option value="">all statuses</option>' + [...new Set(all.map(status))].map((s) => '<option>' + esc(s) + '</option>').join('')
let sortKey = 'lastActivity', sortDir = -1
const COLS = [
  ['project', 'Project'], ['folder', 'Feature folder'], ['status', 'Status'], ['lastPhase', 'Last phase'], ['effort', 'Effort'], ['size', 'Size'], ['run', 'Run'],
  ['areas', 'Areas'], ['tokens', 'Tokens'], ['oq', 'Open Q / C'], ['ac', 'AC'], ['loop', 'Loops / fixes'], ['gates', 'Gates asked / auto'], ['elapsed', 'Elapsed'],
]
const sortVal = (i, k) => k === 'status' ? status(i) : k === 'tokens' ? (i.tokens ? nocache(i.tokens.total) : -1) : k === 'oq' ? (i.openQuestions || 0) + (i.openConstraints || 0) : k === 'loop' ? i.loopIterations : k === 'gates' ? i.gatesAsked : k === 'elapsed' ? (i.elapsedDays ?? -1) : k === 'ac' ? 0 : (i[k] ?? '')
function render() {
  const p = $('proj').value, s = $('stat').value, q = $('q').value.toLowerCase()
  const rows = all.filter((i) => (!p || i.project === p) && (!s || status(i) === s) && (!q || (i.project + ' ' + i.folder).toLowerCase().includes(q)))
  rows.sort((a, b) => { const x = sortVal(a, sortKey), y = sortVal(b, sortKey); return (x > y ? 1 : x < y ? -1 : 0) * sortDir })
  $('issues').innerHTML = '<tr>' + COLS.map(([k, l]) => '<th class="s" data-k="' + k + '">' + l + '</th>').join('') + '</tr>' + rows.map((i, n) =>
    '<tr><td>' + esc(i.project) + '</td><td><details><summary>' + esc(i.folder) + '</summary><div class="tl">' +
    (i.timeline === null ? 'timeline left out (--no-timeline)' : i.timeline.length ? i.timeline.map((e) => '<div class="' + e.kind + '">' + esc(e.text) + '</div>').join('') : 'no log lines') + '</div></details></td><td>' + badge(i) + '</td><td>' + esc(i.lastPhase) +
    '</td><td>' + esc(i.effort || '-') + '</td><td>' + esc(i.size || '-') + '</td><td>' + i.run + (i.archivedRuns ? ' (+' + i.archivedRuns + ' archived)' : '') +
    '</td><td>' + esc(i.areas || '-') + '</td><td class="n">' + tok(i.tokens) + '</td><td class="n">' + (i.openQuestions ?? 'n/a') + ' / ' + (i.openConstraints ?? 'n/a') +
    '</td><td>' + esc(ac(i)) + '</td><td class="n">' + i.loopIterations + ' / ' + i.fixPasses + '</td><td class="n">' + i.gatesAsked + ' / ' + i.gatesAuto +
    '</td><td class="n">' + (i.elapsedDays === null ? 'n/a' : (i.elapsedApprox ? '~' : '') + i.elapsedDays + 'd') + '</td></tr>').join('')
  document.querySelectorAll('th.s').forEach((th) => th.onclick = () => { sortDir = sortKey === th.dataset.k ? -sortDir : 1; sortKey = th.dataset.k; render() })
  $('count').textContent = rows.length + ' of ' + all.length + ' issues'
}
;['proj', 'stat', 'q'].forEach((id) => $(id).addEventListener('input', render))
render()

const waiting = all.filter((i) => i.gatePending)
$('waiting').innerHTML = waiting.length ? '<table>' + waiting.map((i) => '<tr><td>' + esc(i.project) + '</td><td>' + esc(i.folder) + '</td><td>' + esc(i.gatePending) + '</td><td>' + esc(i.lastPhase) + '</td></tr>').join('') + '</table>' : '<p class="sub">Nothing is waiting for you.</p>'

const statusRows = Object.entries(D.byStatus)
$('status').innerHTML = '<table>' + statusRows.map(([k, n]) => '<tr><td>' + esc(k) + '</td><td class="n">' + n + '</td></tr>').join('') + '</table>'

function tokTable(map, label) {
  const rows = Object.entries(map).sort((a, b) => nocache(b[1]) - nocache(a[1]))
  const bar = bars(rows, (r) => nocache(r[1]))
  return '<table><tr><th>' + label + '</th><th class="n">Input</th><th class="n">Output</th><th class="n">Cache write</th><th class="n">Cache read</th><th></th></tr>' +
    rows.map(([k, b]) => '<tr><td>' + esc(k) + '</td><td class="n">' + fmt(b.input) + '</td><td class="n">' + fmt(b.output) + '</td><td class="n">' + fmt(b.cacheWrite) + '</td><td class="n">' + fmt(b.cacheRead) + '</td><td>' + bar(nocache(b)) + '</td></tr>').join('') + '</table>'
}
$('byagent').innerHTML = tokTable(D.tokensByAgent, 'Agent')
$('bymodel').innerHTML = tokTable(D.tokensByModel, 'Model')
$('bysize').innerHTML = '<table><tr><th>Size</th><th class="n">Issues</th><th class="n">With usage</th><th class="n">Mean tokens (no cache read)</th><th class="n">Mean cache read</th><th class="n">Mean elapsed (days, includes human wait)</th><th class="n">Gates asked / automatic</th></tr>' +
  D.bySize.map((s) => '<tr><td>' + esc(s.size) + '</td><td class="n">' + s.issues + '</td><td class="n">' + s.withTokens + '</td><td class="n">' + (s.withTokens ? kfmt(nocache(s.tokens) / s.withTokens) : 'n/a') + '</td><td class="n">' + (s.withTokens ? kfmt(s.tokens.cacheRead / s.withTokens) : 'n/a') + '</td><td class="n">' + (s.elapsedMean ?? 'n/a') + '</td><td class="n">' + s.gatesAsked + ' / ' + s.gatesAuto + '</td></tr>').join('') + '</table>'

const wb = bars(D.weeks, (w) => nocache(w.tokens))
$('weeks').innerHTML = '<table><tr><th>Week of</th><th class="n">Issues active</th><th class="n">Issues closed</th><th class="n">Tokens (no cache read)</th><th></th><th class="n">Mean elapsed of closed (days)</th><th class="n">Gates asked</th><th class="n">Gates automatic</th></tr>' +
  D.weeks.map((w) => '<tr><td>' + w.week + '</td><td class="n">' + w.issues + '</td><td class="n">' + w.closed + '</td><td class="n">' + kfmt(nocache(w.tokens)) + '</td><td>' + wb(nocache(w.tokens)) + '</td><td class="n">' + (w.elapsedMean ?? 'n/a') + '</td><td class="n">' + w.gatesAsked + '</td><td class="n">' + w.gatesAuto + '</td></tr>').join('') + '</table>'

$('phases').innerHTML = '<table><tr><th>Phase (log key)</th><th class="n">Events</th><th class="n">Elapsed, includes human wait</th></tr>' +
  D.phaseTotals.slice(0, 20).map((p) => '<tr><td>' + esc(p.phase) + '</td><td class="n">' + p.n + '</td><td class="n">' + hrs(p.hours, p.approx) + '</td></tr>').join('') + '</table>'
$('events').innerHTML = [
  ['review loop iterations', T.loopIterations], ['fix passes', T.fixPasses], ['Escalate lines', T.escalates], ['events after a run', T.afterRun],
  ['off-recommendation answers', T.off + ' of ' + T.offLogged + ' logged'], ['issues with no usage file', T.withoutUsage],
  ['unreadable log lines', D.stats.unreadableLines], ['files that could not be read', D.stats.readErrors],
].map(([l, v]) => '<tr><td>' + l + '</td><td class="n">' + v + '</td></tr>').join('')

$('legacy').innerHTML = D.projects.filter((p) => p.legacy.length).map((p) => '<details><summary>' + esc(p.name) + ': ' + p.legacy.length + ' legacy folders</summary><div class="tl">' + p.legacy.map((f) => '<div>' + esc(f) + '</div>').join('') + '</div></details>').join('') || '<p class="sub">None.</p>'
`

const BODY = `
<h1>KAIROS dashboard</h1><div class="sub" id="sub"></div>
<div class="tiles" id="tiles"></div>
<h2>Waiting for you</h2><div id="waiting"></div>
<h2>Issues</h2>
<div class="ctl"><select id="proj"></select><select id="stat"></select><input id="q" placeholder="filter by name"><span class="sub" id="count"></span></div>
<table id="issues"></table>
<p class="note">Tokens are input + output + cache write, with cache read after "+". Elapsed runs from the first to the last timed log line and includes every wait for a person; a leading ~ means a date-only timestamp counted in whole days. Click a column to sort, a folder to see its timeline: blue after a run, orange a gate that asked, green a gate that continued on its own.</p>
<h2>Issues by status</h2><div id="status"></div>
<h2>Tokens by agent</h2><div id="byagent"></div>
<h2>Tokens by model</h2><div id="bymodel"></div>
<h2>By size, to calibrate sizes</h2><div id="bysize"></div>
<h2>Weekly trend</h2><div id="weeks"></div>
<p class="note">A week holds the issues whose last logged event fell in it, with the whole issue's tokens.</p>
<h2>Elapsed per phase</h2><div id="phases"></div>
<p class="note">The time between two log lines is charged to the phase of the later one. It is elapsed time, not work time.</p>
<h2>Events and data quality</h2><table id="events"></table>
<h2>Legacy folders (KAIROS before 8.5, not parsed)</h2><div id="legacy"></div>
`

const json = JSON.stringify(data).replace(/</g, '\\u003c').split(String.fromCharCode(0x2028)).join(' ').split(String.fromCharCode(0x2029)).join(' ')
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KAIROS dashboard</title>
<style>${CSS}</style></head><body>${BODY}
<script id="data" type="application/json">${json}</script>
<script>${JS}</script></body></html>
`

const out = path.resolve(opts.out || path.join(os.tmpdir(), `kairos-dashboard-${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12)}.html`))
if (out.split(/[\\/]/).some((s) => s.toLowerCase() === '.kairos')) {
  console.log(`Refusing to write inside a .kairos/ folder: ${out}`)
  process.exit(1)
}
if (!out.toLowerCase().endsWith('.html')) {
  console.log(`Refusing to write a file that does not end in .html: ${out}`)
  process.exit(1)
}
try {
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, html, 'utf8')
} catch (err) {
  console.log(`Could not write ${out}: ${err.message}`)
  process.exit(1)
}
console.log(`Dashboard written to ${out}`)
console.log(`${data.totals.projects} project(s), ${data.totals.issues} issue(s), ${data.totals.legacy} legacy folder(s), ${stats.unreadableLines} unreadable log line(s), ${stats.readErrors} read error(s).`)
