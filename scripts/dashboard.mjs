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
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))
  return Number.isNaN(ms) ? null : { ms, date: `${m[1]}-${m[2]}-${m[3]}` }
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
      ts, phase, verdict, auto, asked,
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

  // Days only, never a duration: stamps are often date-only and include every wait for a person. A date-only
  // line written after a timed one of the same day sorts earlier, so take the extremes, not the ends.
  const stamps = events.filter((e) => e.ts).map((e) => e.ts)
  const first = stamps.reduce((a, t) => (!a || t.ms < a.ms ? t : a), null)
  const last = stamps.reduce((a, t) => (!a || t.ms > a.ms ? t : a), null)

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
    firstEvent: first ? first.date : null,
    lastEvent: last ? last.date : null,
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
const weeks = {}
const totals = { tokens: emptyBuckets(), gatesAsked: 0, gatesAuto: 0, off: 0, offLogged: 0, fixPasses: 0, loopIterations: 0, escalates: 0, afterRun: 0, withoutUsage: 0 }

for (const i of all) {
  const status = i.gatePending ? 'waiting for you' : i.runStatus
  bump(byStatus, status)
  const wk = (weeks[i.week] ??= { week: i.week, tokens: emptyBuckets(), closed: 0, gatesAsked: 0, gatesAuto: 0, issues: 0 })
  wk.issues++
  wk.gatesAsked += i.gatesAsked
  wk.gatesAuto += i.gatesAuto
  if (i.runStatus === 'complete') wk.closed++
  if (i.tokens) {
    addBuckets(totals.tokens, i.tokens.total)
    addBuckets(wk.tokens, i.tokens.total)
    for (const [k, b] of Object.entries(i.tokens.byAgent)) addBuckets((tokensByAgent[k] ??= emptyBuckets()), b)
    for (const [k, b] of Object.entries(i.tokens.byModel)) addBuckets((tokensByModel[k] ??= emptyBuckets()), b)
  } else totals.withoutUsage++
  const sz = (bySize[i.size || 'none'] ??= { size: i.size || 'none', issues: 0, withTokens: 0, tokens: emptyBuckets(), perIssue: [], gatesAsked: 0, gatesAuto: 0 })
  sz.issues++
  sz.gatesAsked += i.gatesAsked
  sz.gatesAuto += i.gatesAuto
  if (i.tokens) { sz.withTokens++; addBuckets(sz.tokens, i.tokens.total); sz.perIssue.push(i.tokens.total.input + i.tokens.total.output + i.tokens.total.cacheWrite) }
  totals.gatesAsked += i.gatesAsked
  totals.gatesAuto += i.gatesAuto
  totals.off += i.offRecommendation
  totals.offLogged += i.offLogged
  totals.fixPasses += i.fixPasses
  totals.loopIterations += i.loopIterations
  totals.escalates += i.escalates
  totals.afterRun += i.afterRun
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? Math.round((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2) : null
}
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
  bySize: SIZE_ORDER.filter((s) => bySize[s]).map((s) => {
    const { perIssue, ...rest } = bySize[s]
    return { ...rest, medianTokens: median(perIssue), minTokens: perIssue.length ? Math.min(...perIssue) : null, maxTokens: perIssue.length ? Math.max(...perIssue) : null }
  }),
  weeks: Object.values(weeks).sort((a, b) => a.week.localeCompare(b.week)),
  projects,
}

if (asJson) {
  console.log(JSON.stringify(data, null, 2))
  process.exit(0)
}

// ---------- page model: only what the page shows, so it stays small ----------

const noCache = (b) => b.input + b.output + b.cacheWrite
const kfmt = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n)))
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const phaseWord = (label) => (label === 'not started' ? label : label.slice(label.indexOf(' ') + 1))
const gateWord = (gate) => {
  const hit = PHASE_FILES.find(([file]) => file === gate.replace(/\.md$/, ''))
  return hit ? phaseWord(hit[1]) : gate.replace(/[-_]/g, ' ')
}

// "issue-105_slug-words" -> #105 + "Slug words". Any other folder name is shown as words.
function issueName(folder) {
  let key = ''
  let rest = folder
  let m
  if ((m = /^issue-(\d+(?:-\d+)*)_(.+)$/i.exec(folder))) [key, rest] = [`#${m[1]}`, m[2]]
  else if ((m = /^feature_(.+)$/i.exec(folder))) rest = m[1]
  else if ((m = /^([A-Za-z]+-\d+)_(.+)$/.exec(folder))) [key, rest] = [m[1].toUpperCase(), m[2]]
  const words = rest.replace(/[-_]+/g, ' ').trim()
  return { key, title: words.charAt(0).toUpperCase() + words.slice(1) }
}

function statusOf(i) {
  if (i.gatePending) return { kind: 'wait', label: 'Waiting for you', note: `at ${gateWord(i.gatePending)}` }
  if (i.runStatus === 'complete') return { kind: 'ok', label: 'Done', note: '' }
  if (i.runStatus === 'in_progress') return { kind: 'run', label: 'In progress', note: phaseWord(i.lastPhase) }
  if (i.runStatus === 'stopped') return { kind: 'stop', label: 'Stopped', note: phaseWord(i.lastPhase) }
  return { kind: 'other', label: 'Unknown', note: '' }
}

const SIZE_RANK = { XS: 1, S: 2, M: 3, L: 4, XL: 5 }
// shown in the size column when a run recorded no size
const EFFORT = { simple_fix: ['simple fix', 1.5], medium: ['medium', 2.5], significant_rework: ['rework', 4.5] }

function pageRow(i) {
  const effort = EFFORT[i.effort] || [i.effort || '', 0]
  const points = [i.openQuestions ? plural(i.openQuestions, 'question') : '', i.openConstraints ? plural(i.openConstraints, 'constraint') : ''].filter(Boolean).join(', ')
  const ac = i.ac ? Object.entries(i.ac).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ') : ''
  const review = i.loopIterations || i.fixPasses ? `${plural(i.fixPasses, 'fix round')}, ${plural(i.loopIterations, 'result')} after a fix` : ''
  const detail = [
    ['Folder', i.folder],
    ['Last phase', phaseWord(i.lastPhase)],
    ['Areas', i.areas],
    ['Run', i.run > 1 || i.archivedRuns ? `${i.run} (${plural(i.archivedRuns, 'earlier run')} archived)` : ''],
    ['Acceptance criteria', ac],
    ['Open points', points],
    ['Tokens', i.tokens ? `${kfmt(noCache(i.tokens.total))}, plus ${kfmt(i.tokens.total.cacheRead)} cache read` : 'no token data'],
    ['Review', review],
    ['Gates', i.gatesAsked || i.gatesAuto ? `${i.gatesAsked} asked you, ${i.gatesAuto} passed without asking` : ''],
    ['Days', i.firstEvent && i.firstEvent !== i.lastEvent ? `${i.firstEvent} to ${i.lastEvent}` : i.firstEvent],
  ].filter(([, v]) => v)
  return {
    project: i.project,
    ...issueName(i.folder),
    folder: i.folder,
    status: statusOf(i),
    size: i.size || effort[0],
    sized: Boolean(i.size),
    rank: SIZE_RANK[i.size] || effort[1],
    tokens: i.tokens ? noCache(i.tokens.total) : null,
    points: (i.openQuestions || 0) + (i.openConstraints || 0),
    last: i.lastActivity,
    day: new Date(i.lastActivity).toISOString().slice(0, 10),
    detail,
    timeline: i.timeline,
  }
}

const tokenRows = (map) => Object.entries(map).map(([name, b]) => [name, noCache(b), b.cacheRead]).sort((a, b) => b[1] - a[1])
const T = data.totals
const rows = all.map(pageRow)

const page = {
  sub: `Generated ${data.generated} from ${data.roots.join(', ')}${data.filters.since ? `, since ${data.filters.since}` : ''}${data.filters.project ? `, project ${data.filters.project}` : ''}. This machine only: .kairos/ is not shared.`,
  tiles: [
    { label: 'Issues', value: String(T.issues), note: `in ${plural(T.projects, 'project')}` },
    { label: 'Waiting for you', value: String(byStatus['waiting for you'] || 0), note: 'open gates', hot: Boolean(byStatus['waiting for you']) },
    { label: 'Tokens', value: kfmt(noCache(T.tokens)), note: `plus ${kfmt(T.tokens.cacheRead)} cache read` },
    { label: 'Times it asked you', value: T.gatesAsked.toLocaleString('en-US'), note: `${plural(T.gatesAuto, 'gate')} passed without asking` },
  ],
  projects: [...new Set(rows.map((r) => r.project))],
  rows,
  agents: tokenRows(tokensByAgent),
  models: tokenRows(tokensByModel),
  sizes: data.bySize.map((s) => [s.size === 'none' ? 'no size' : s.size, s.issues, s.medianTokens, s.minTokens, s.maxTokens]),
  weeks: data.weeks.map((w) => [w.week, w.issues, w.closed, noCache(w.tokens), w.gatesAsked, w.gatesAuto]),
  runs: [
    ['Fix rounds', String(T.fixPasses), 'Times the code went back to be fixed after a review and came back.'],
    ['Review results after a fix', String(T.loopIterations), 'Each time a reviewer checked the code again. One round with three reviewers counts three.'],
    ['Escalations', String(T.escalates), 'Log lines about a risk KAIROS did not settle alone and handed to you. One risk can take more than one line.'],
    ['Answers other than the recommended one', `${T.off} of ${T.offLogged}`, 'Questions where you picked something else than the suggested option, out of those that recorded it.'],
    ['Events after a run closed', String(T.afterRun), 'Commits, comments or late findings logged when the run was already complete.'],
  ],
  quality: [
    T.withoutUsage ? `${plural(T.withoutUsage, 'issue')} without token data (no _usage.md): left out of every token figure.` : '',
    stats.unreadableLines ? `${plural(stats.unreadableLines, 'log line')} could not be read and ${stats.unreadableLines === 1 ? 'was' : 'were'} skipped.` : '',
    stats.readErrors ? `${plural(stats.readErrors, 'file')} could not be read.` : '',
  ].filter(Boolean),
  legacy: projects.filter((p) => p.legacy.length).map((p) => [p.name, p.legacy]),
}

// ---------- HTML ----------

const LIGHT = '--bg:#f6f7f9;--surface:#fff;--fg:#1c2330;--mut:#5d6779;--line:#e3e7ee;--acc:#1f5fbf;--warn:#93420a;--warnbg:#fff1dc;--ok:#066a3e;--okbg:#e4f4ea;--bad:#a61e14;--badbg:#fdeae8;--runbg:#e6effc;color-scheme:light'
const DARK = '--bg:#0f141b;--surface:#171e29;--fg:#e6eaf2;--mut:#9aa5b8;--line:#2a3342;--acc:#7cb2ff;--warn:#fdb022;--warnbg:#38290f;--ok:#47cd89;--okbg:#11301f;--bad:#f97066;--badbg:#391a17;--runbg:#182842;color-scheme:dark'

// Dark is the default whatever the system or the viewer says; data-look (not the host's data-theme) switches it.
const CSS = `
:root{${DARK}}
:root[data-look="light"]{${LIGHT}}
html{background:var(--bg)}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;padding:28px 20px;background:var(--bg);color:var(--fg);font:14px/1.5 system-ui,Segoe UI,sans-serif}
main{max-width:1100px;margin:0 auto}
h1{font-size:22px;margin:0}h2{font-size:16px;margin:32px 0 10px}
.sub{color:var(--mut);font-size:12px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:4px 14px;overflow-x:auto}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,45%),1fr));gap:12px;margin-top:18px}
.tile{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 16px}
.tile span,.tile small{display:block;color:var(--mut);font-size:12px}.tile b{display:block;font-size:28px;line-height:1.25}
.tile.hot{border-color:var(--warn)}.tile.hot b{color:var(--warn)}
table{border-collapse:collapse;width:100%}
th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child>td{border-bottom:0}
th{color:var(--mut);font-weight:600;font-size:12px;white-space:nowrap}th[data-k]{cursor:pointer}
.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.issue{width:56%}
tr[data-id]{cursor:pointer}tr[data-id]:hover{background:var(--bg)}
tr.open{background:var(--bg)}
.name{all:unset;cursor:pointer;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.name:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
td b{margin-right:8px;color:var(--acc)}
.pill{display:inline-block;padding:1px 9px;border-radius:10px;font-size:12px;font-weight:600;white-space:nowrap}
.pill::before{margin-right:5px}
.pill.ok{background:var(--okbg);color:var(--ok)}.pill.ok::before{content:"✓"}
.pill.wait{background:var(--warnbg);color:var(--warn)}.pill.wait::before{content:"●"}
.pill.run{background:var(--runbg);color:var(--acc)}.pill.run::before{content:"▶"}
.pill.stop{background:var(--badbg);color:var(--bad)}.pill.stop::before{content:"■"}
.pill.other{background:var(--line);color:var(--mut)}.pill.other::before{content:"?"}
.det>td{background:var(--bg);padding:4px 14px 14px}
dl{display:grid;grid-template-columns:max-content 1fr;gap:3px 18px;margin:6px 0}
dt{color:var(--mut);font-size:12px}dd{margin:0;overflow-wrap:anywhere}
.tl{font:12px/1.45 ui-monospace,Consolas,monospace;max-height:280px;overflow:auto;margin-top:6px}
.tl div{border-left:3px solid var(--line);padding:2px 0 2px 8px;overflow-wrap:anywhere}
.tl .asked,.k.asked{border-color:var(--warn)}.tl .auto,.k.auto{border-color:var(--ok)}.tl .after,.k.after{border-color:var(--acc)}
.k{border-left:3px solid var(--line);padding-left:5px;margin-right:12px}
.ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.ctl input,.ctl select,button.more,button.look{font:inherit;padding:6px 10px;background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:8px}
.ctl input{flex:1;min-width:160px;max-width:320px}
button.more{cursor:pointer;margin-top:10px}
button.look{cursor:pointer;font-size:12px;white-space:nowrap}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr));gap:12px}
.bar{display:inline-block;width:90px;height:8px;margin-right:8px;background:var(--line);border-radius:4px;overflow:hidden;vertical-align:middle}
.bar i{display:block;height:100%;background:var(--acc);border-radius:4px}
.note{color:var(--mut);font-size:12px;margin:8px 0 0}
details.legacy{margin-top:8px;color:var(--mut);font-size:12px}details.legacy summary{cursor:pointer}
@media (max-width:640px){body{padding:14px 10px}th,td{padding:8px 5px}.opt{display:none}.issue{width:auto}.bar{width:36px}dl{grid-template-columns:1fr}dd{margin-bottom:4px}}
`

// JS is a template literal: no backticks, no backslashes and no ${} other than the ones meant for Node.
const JS = `
const D = JSON.parse(document.getElementById('data').textContent)
const $ = (id) => document.getElementById(id)
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const kfmt = ${kfmt.toString()}
const tok = (n) => (n === null ? '–' : kfmt(n))
const table = (head, body) => '<table><tr>' + head.map(([l, c]) => '<th class="' + (c || '') + '">' + l + '</th>').join('') + '</tr>' + body + '</table>'
const bar = (v, max) => '<span class="bar"><i style="width:' + (max ? Math.round((100 * v) / max) : 0) + '%"></i></span>'
const maxOf = (list, at) => Math.max(0, ...list.map((r) => r[at] || 0))

$('sub').textContent = D.sub
$('look').addEventListener('click', () => {
  const light = document.documentElement.dataset.look !== 'light'
  document.documentElement.dataset.look = light ? 'light' : 'dark'
  $('look').textContent = light ? 'Dark theme' : 'Light theme'
})
$('tiles').innerHTML = D.tiles.map((t) => '<div class="tile' + (t.hot ? ' hot' : '') + '"><span>' + esc(t.label) + '</span><b>' + esc(t.value) + '</b><small>' + esc(t.note) + '</small></div>').join('')

const many = D.projects.length > 1
const name = (r) => (r.key ? '<b>' + esc(r.key) + '</b>' : '') + esc(r.title)
const pill = (s) => '<span class="pill ' + s.kind + '">' + esc(s.label) + '</span>' + (s.note ? '<div class="sub">' + esc(s.note) + '</div>' : '')

const waiting = D.rows.filter((r) => r.status.kind === 'wait')
$('waitbox').hidden = !waiting.length
$('waiting').innerHTML = table([['Issue', 'issue'], ['Project'], ['Waiting']], waiting.map((r) => '<tr><td>' + name(r) + '</td><td>' + esc(r.project) + '</td><td>' + esc(r.status.note) + '</td></tr>').join(''))

$('proj').hidden = !many
$('proj').innerHTML = '<option value="">All projects</option>' + D.projects.map((p) => '<option>' + esc(p) + '</option>').join('')
$('stat').innerHTML = '<option value="">All statuses</option>' + [...new Set(D.rows.map((r) => r.status.label))].map((s) => '<option>' + esc(s) + '</option>').join('')

const PAGE = 25
let sortKey = 'last', sortDir = -1, showAll = false
const open = new Set()
const COLS = [['title', 'Issue', 'issue'], ['status', 'Status'], ['rank', 'Size', 'opt'], ['tokens', 'Tokens', 'n'], ['points', 'Open', 'n'], ['last', 'Updated', 'n opt']]
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const sortVal = (r, k) => (k === 'title' ? r.project + ' ' + r.key + ' ' + r.title : k === 'status' ? r.status.label : r[k] ?? -1)

function detail(r) {
  const facts = '<dl>' + r.detail.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl>'
  if (!r.timeline || !r.timeline.length) return facts
  return facts + '<div class="sub">Log: <span class="k asked">asked you</span><span class="k auto">went on alone</span><span class="k after">after the run</span></div><div class="tl">' +
    r.timeline.map((e) => '<div class="' + e.kind + '">' + esc(e.text) + '</div>').join('') + '</div>'
}

function render() {
  const p = $('proj').value, s = $('stat').value, q = $('q').value.toLowerCase()
  const found = D.rows.map((r, id) => [r, id]).filter(([r]) => (!p || r.project === p) && (!s || r.status.label === s) && (!q || (r.project + ' ' + r.folder + ' ' + r.key + ' ' + r.title).toLowerCase().includes(q)))
  found.sort(([a], [b]) => {
    const x = sortVal(a, sortKey), y = sortVal(b, sortKey)
    return (typeof x === 'number' ? x - y : collator.compare(x, y)) * sortDir
  })
  const shown = showAll ? found : found.slice(0, PAGE)
  const head = '<tr>' + COLS.map(([k, l, c]) => '<th class="' + (c || '') + '" data-k="' + k + '"' + (k === sortKey ? ' aria-sort="' + (sortDir > 0 ? 'ascending' : 'descending') + '"' : '') + '>' + l + (k === sortKey ? (sortDir > 0 ? ' ↑' : ' ↓') : '') + '</th>').join('') + '</tr>'
  $('issues').innerHTML = head + shown.map(([r, id]) =>
    '<tr data-id="' + id + '"' + (open.has(id) ? ' class="open"' : '') + '><td class="issue"><button class="name" aria-expanded="' + open.has(id) + '" title="' + esc(r.folder) + '">' + name(r) + '</button>' +
    (many ? '<div class="sub">' + esc(r.project) + '</div>' : '') + '</td><td>' + pill(r.status) + '</td><td class="opt' + (r.sized ? '' : ' sub') + '">' + esc(r.size || '–') +
    '</td><td class="n">' + tok(r.tokens) + '</td><td class="n">' + (r.points || '–') + '</td><td class="n opt">' + r.day + '</td></tr>' +
    (open.has(id) ? '<tr class="det"><td colspan="' + COLS.length + '">' + detail(r) + '</td></tr>' : '')).join('')
  $('count').textContent = found.length === D.rows.length ? shown.length + ' of ' + found.length : shown.length + ' of ' + found.length + ' matching'
  $('more').hidden = found.length <= PAGE
  $('more').textContent = showAll ? 'Show the newest ' + PAGE + ' only' : 'Show all ' + found.length
}

$('issues').addEventListener('click', (e) => {
  const th = e.target.closest('th[data-k]')
  if (th) {
    const k = th.dataset.k
    sortDir = sortKey === k ? -sortDir : k === 'title' || k === 'status' ? 1 : -1
    sortKey = k
    return render()
  }
  const tr = e.target.closest('tr[data-id]')
  if (!tr || String(getSelection())) return
  const id = Number(tr.dataset.id)
  if (open.has(id)) open.delete(id); else open.add(id)
  render()
  const back = $('issues').querySelector('tr[data-id="' + id + '"] button')
  // keyboard only: the row was re-drawn, put the focus back on it
  if (back && !e.detail) back.focus({ preventScroll: true })
})
$('more').addEventListener('click', () => { showAll = !showAll; render() })
;['proj', 'stat', 'q'].forEach((id) => $(id).addEventListener('input', render))
render()

const tokens = (list, label) => table([[label], ['Tokens', 'n'], ['Cache read', 'n opt']], list.map(([k, n, cr]) => '<tr><td>' + esc(k) + '</td><td class="n">' + bar(n, maxOf(list, 1)) + kfmt(n) + '</td><td class="n opt">' + kfmt(cr) + '</td></tr>').join(''))
$('byagent').innerHTML = tokens(D.agents, 'Agent')
$('bymodel').innerHTML = tokens(D.models, 'Model')

$('bysize').innerHTML = table([['Size'], ['Issues', 'n'], ['Median tokens', 'n'], ['Lowest to highest', 'n']], D.sizes.map(([size, n, mid, low, high]) =>
  '<tr><td>' + esc(size) + '</td><td class="n">' + n + '</td><td class="n">' + bar(mid || 0, maxOf(D.sizes, 2)) + tok(mid) + '</td><td class="n">' + (mid === null ? '–' : low === high ? kfmt(low) : kfmt(low) + ' – ' + kfmt(high)) + '</td></tr>').join(''))

$('weeks').innerHTML = table([['Week of'], ['Issues', 'n'], ['Closed', 'n'], ['Tokens', 'n'], ['Asked you', 'n opt'], ['Went on alone', 'n opt']], D.weeks.map(([week, issues, closed, n, asked, auto]) =>
  '<tr><td>' + week + '</td><td class="n">' + issues + '</td><td class="n">' + closed + '</td><td class="n">' + bar(n, maxOf(D.weeks, 3)) + tok(n || null) + '</td><td class="n opt">' + asked + '</td><td class="n opt">' + auto + '</td></tr>').join(''))

$('runs').innerHTML = table([['What'], ['Count', 'n'], ['What it means']], D.runs.map(([what, value, meaning]) => '<tr><td>' + esc(what) + '</td><td class="n">' + esc(value) + '</td><td class="sub">' + esc(meaning) + '</td></tr>').join(''))
$('quality').innerHTML = D.quality.map((q) => '<p class="note">' + esc(q) + '</p>').join('')
$('legacy').innerHTML = D.legacy.map(([project, folders]) => '<details class="legacy"><summary>' + esc(project) + ': ' + folders.length + ' folders from KAIROS before 8.5, not read</summary><div class="tl">' + folders.map((f) => '<div>' + esc(f) + '</div>').join('') + '</div></details>').join('')
`

const BODY = `<main>
<div class="head"><div><h1>KAIROS dashboard</h1><div class="sub" id="sub"></div></div><button class="look" id="look">Light theme</button></div>
<div class="tiles" id="tiles"></div>
<section id="waitbox"><h2>Waiting for you</h2><div class="card" id="waiting"></div></section>
<h2>Issues</h2>
<div class="ctl"><select id="proj" aria-label="Project"></select><select id="stat" aria-label="Status"></select><input id="q" placeholder="Search number or title" aria-label="Search"><span class="sub" id="count"></span></div>
<div class="card"><table id="issues"></table></div>
<button class="more" id="more"></button>
<p class="note">Click a row for its details, a column title to sort. Tokens are input, output and cache write. Open counts the questions and constraints still unresolved. A grey size is the effort level of a run that recorded no size.</p>
<h2>Where the tokens went</h2>
<div class="two"><div class="card" id="byagent"></div><div class="card" id="bymodel"></div></div>
<h2>Typical cost by size</h2><div class="card" id="bysize"></div>
<p class="note">Size is the estimate made when the run started. Compare with the median; the ranges overlap widely, so a single issue says little.</p>
<h2>Weekly trend</h2><div class="card" id="weeks"></div>
<p class="note">An issue counts, with all its tokens, in the week of its last logged event.</p>
<h2>How the runs went</h2><div class="card" id="runs"></div>
<p class="note">Counted by pattern from free-text logs: read them as a trend, not as an audit.</p>
<div id="quality"></div>
<div id="legacy"></div>
</main>`

const json = JSON.stringify(page).replace(/</g, '\\u003c').split(String.fromCharCode(0x2028)).join(' ').split(String.fromCharCode(0x2029)).join(' ')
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
