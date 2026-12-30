#!/usr/bin/env node
// KAIROS usage report: which model answered, and how many tokens each dispatched agent used.
//
// Measured from the host's own subagent transcripts (Claude Code), never reported by an agent
// about itself. Claude Code documents where the transcripts live but not their format, so every
// read here is defensive and a file it does not understand is skipped, not fatal.
//
//   node usage.mjs                         latest session of this project, all its agents
//   node usage.mjs --feature <folder>      every session, only the agents dispatched for that feature,
//                                          then the primary session of each of those sessions (a session total).
//                                          Repeat it for each name the folder had before a rename: a dispatch
//                                          prompt carries the name the folder had when the agent was called.
//   node usage.mjs --session <id>          one session
//   node usage.mjs --feature <folder> --write <file>
//                                          write the report to <file> (rewritten whole each time); the path must
//                                          sit under the project's .kairos/, anything else is refused
//   node usage.mjs --since <iso-date-time> only agent calls that started at or after it (one run of an issue)
//   node usage.mjs --json                  machine-readable output (one row per agent call, never grouped)
//
// Layered Mode agents (implementer-lead-agent and the teammate-* ones) are one grouped row in the table.
//
// Layout read: ~/.claude/projects/<project>/<sessionId>.jsonl            (the primary session)
//              ~/.claude/projects/<project>/<sessionId>/subagents/agent-<id>.jsonl + .meta.json

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const value = (name) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : undefined
}

const values = (name) => args.flatMap((a, i) => (a === `--${name}` && args[i + 1] !== undefined ? [args[i + 1]] : []))
// The folder's own name, whatever form it was written in: bare, `.kairos/<folder>/`, `<epic>/<folder>`, an absolute path.
const folderName = (p) => p.split(/[\\/]/).filter(Boolean).pop() || ''
const features = values('feature').map(folderName).filter(Boolean)
const feature = features[0]
// The folder a dispatch prompt names. A path is read from its `.kairos/` on, since what comes before may hold spaces
// (`C:\Client Name\repo\.kairos\issue-1_x`); a bare name ends at the first space, quote or closing punctuation.
function promptFolder(prompt) {
  const line = /feature[ _]folder\b[*_`]*\s*:[*_]*\s*([^\n]+)/i.exec(prompt)
  if (!line) return null
  const rest = line[1].replace(/^[`"'<]+/, '')
  const first = /^[^\s`"'<>,;()]+/.exec(rest)?.[0] || ''
  const inKairos = /^[^`"'<>,;()]*?\.kairos[\\/]+([^\s`"'<>,;()]+)/.exec(rest)
  // A first word with no separator is the bare name, and a path later on the line is a comment.
  const raw = inKairos && /[\\/]/.test(first) ? inKairos[1] : first
  return folderName(raw.replace(/[.:]+$/, '')) || null
}
const sessionArg = value('session')
const asJson = flag('json')
const writeTo = value('write')
// A date-time with no zone is read as UTC, the zone the transcripts use.
const sinceRaw = value('since')
const since = sinceRaw ? Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(sinceRaw) ? sinceRaw : `${sinceRaw}Z`) : null

const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')
const projectsDir = path.join(configDir, 'projects')
// Claude Code names a project directory after its path with every non-alphanumeric character as '-'.
const projectKey = (dir) => dir.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()

const safeReaddir = (dir) => {
  try { return fs.readdirSync(dir, { withFileTypes: true }) } catch { return [] }
}

// The orchestrator can be started from the project root or from a folder below it (a feature folder, a
// sub-package), and the transcripts live under the folder the session was started in. So look at the working
// directory and every ancestor. With --feature the agent calls are filtered by the folder name anyway, so every
// match is read; without it, only the nearest one is, so "latest session" stays the latest of this project.
// Windows drive letters differ in case between sessions ('C--varie-kairos' and 'c--varie-kairos').
const known = safeReaddir(projectsDir).filter((e) => e.isDirectory())
let projectDirs = []
for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
  const key = projectKey(dir)
  const hit = known.filter((e) => e.name.toLowerCase() === key).map((e) => path.join(projectsDir, e.name))
  projectDirs = projectDirs.concat(hit)
  if ((hit.length > 0 && !feature) || path.dirname(dir) === dir) break
}

if (projectDirs.length === 0) {
  console.log(`No Claude Code transcripts found for ${process.cwd()} or a folder above it under ${projectsDir}.`)
  process.exit(0)
}

const sessions = []
for (const dir of projectDirs) {
  for (const e of safeReaddir(dir)) {
    if (!e.isDirectory()) continue
    const subDir = path.join(dir, e.name, 'subagents')
    const main = path.join(dir, `${e.name}.jsonl`)
    let mtime = 0
    try { mtime = fs.statSync(fs.existsSync(main) ? main : path.join(dir, e.name)).mtimeMs } catch { /* keep 0 */ }
    sessions.push({ id: e.name, dir: path.join(dir, e.name), subDir, main: fs.existsSync(main) ? main : null, mtime })
  }
}
sessions.sort((a, b) => b.mtime - a.mtime)

let chosen
if (sessionArg) chosen = sessions.filter((s) => s.id === sessionArg)
else if (feature) chosen = sessions
else chosen = sessions.slice(0, 1)

// Read one transcript: models by turn count, usage per distinct response, first/last timestamp, first user text.
function readTranscript(file) {
  const byResponse = new Map()
  const models = new Map()
  let first = null
  let last = null
  let firstUser = ''
  let agentSetting = null
  let text
  try { text = fs.readFileSync(file, 'utf8') } catch { return null }
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let o
    try { o = JSON.parse(line) } catch { continue }
    if (!agentSetting && typeof o.agentSetting === 'string') agentSetting = o.agentSetting
    const m = o.message
    // A subagent's transcript opens with attachments copied from the parent session, stamped when the parent got them:
    // the call starts at its first message.
    if (first === null && !m?.role) continue
    if (o.timestamp) {
      const t = Date.parse(o.timestamp)
      if (!Number.isNaN(t)) {
        if (first === null || t < first) first = t
        if (last === null || t > last) last = t
      }
    }
    if (!m || typeof m !== 'object') continue
    if (m.role === 'user' && !firstUser) {
      firstUser = typeof m.content === 'string'
        ? m.content
        : Array.isArray(m.content) ? m.content.map((c) => (typeof c?.text === 'string' ? c.text : '')).join('\n') : ''
    }
    if (m.role === 'assistant' && m.usage) {
      // A response is written once per content block, each line repeating its usage: count it once.
      const key = m.id || o.uuid || `${file}:${byResponse.size}`
      const u = m.usage
      const prev = byResponse.get(key) || { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, model: null, request: 0, advisor: [] }
      // With an advisor call one response holds several requests: `iterations` lists them, and the top-level
      // usage is the sum of the agent's own ('message'), so it is not the size of any one prompt.
      const iterations = Array.isArray(u.iterations) ? u.iterations : []
      const own = iterations.filter((i) => i?.type === 'message')
      // The advisor's tokens are in no top-level field: they are read from its own iterations.
      const advisor = iterations.filter((i) => i?.type === 'advisor_message')
      byResponse.set(key, {
        request: Math.max(prev.request, ...own.map(promptSize)),
        advisor: advisor.length >= prev.advisor.length ? advisor : prev.advisor,
        input: Math.max(prev.input, u.input_tokens || 0),
        output: Math.max(prev.output, u.output_tokens || 0),
        cacheWrite: Math.max(prev.cacheWrite, u.cache_creation_input_tokens || 0),
        cacheRead: Math.max(prev.cacheRead, u.cache_read_input_tokens || 0),
        model: m.model || prev.model,
      })
    }
  }
  const total = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 }
  const advisor = []
  let peak = 0
  for (const r of byResponse.values()) {
    peak = Math.max(peak, r.request || r.input + r.cacheWrite + r.cacheRead)
    for (const a of r.advisor) {
      advisor.push({ model: a.model || 'unknown', calls: 1, input: a.input_tokens || 0, output: a.output_tokens || 0, cacheWrite: a.cache_creation_input_tokens || 0, cacheRead: a.cache_read_input_tokens || 0 })
    }
    total.input += r.input
    total.output += r.output
    total.cacheWrite += r.cacheWrite
    total.cacheRead += r.cacheRead
    if (r.model && r.model !== '<synthetic>') models.set(r.model, (models.get(r.model) || 0) + 1)
  }
  return { total, models, turns: byResponse.size, first, last, firstUser, agentSetting, peak, advisor: byModel(advisor) }
}

// The prompt of one request is all its input tokens, cache reads and writes included.
function promptSize(u) {
  return (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0)
}

// Advisor usage summed per advisor model.
function byModel(entries) {
  const map = new Map()
  for (const e of entries) {
    const sum = map.get(e.model) || { model: e.model, calls: 0, input: 0, output: 0, cacheWrite: 0, cacheRead: 0 }
    for (const k of ['calls', 'input', 'output', 'cacheWrite', 'cacheRead']) sum[k] += e[k]
    map.set(e.model, sum)
  }
  return [...map.values()]
}

// The project is the nearest folder at or above the working directory that holds a .kairos/: the orchestrator may run
// from inside the feature folder. A relative --write and the project's settings file are both resolved from it.
const projectRoot = (() => {
  for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, '.kairos'))) return dir
    if (path.dirname(dir) === dir) return process.cwd()
  }
})()

// What the model should have been: the model settings first, in the order the orchestrator reads them
// (project .kairos-cfg/config, then ~/.kairos-cfg/config), then the agent's own `model:` frontmatter.
// The first file covering an agent wins; inside one file a `model.<group>` line beats a
// `model.<agent>` line. An alias outside the four is ignored.
const MODEL_FILES = [
  { file: path.join(projectRoot, '.kairos-cfg', 'config'), source: '.kairos-cfg/config' },
  { file: path.join(os.homedir(), '.kairos-cfg', 'config'), source: '~/.kairos-cfg/config' }
]
// Agents renamed in v10.2.0: older transcripts and config lines still carry the old name.
const RENAMED = { 'qa-plan-agent': 'qa-agent' }
const ALIASES = new Set(['opus', 'sonnet', 'haiku', 'fable'])
// The same groups as **Model override** in agents/orchestrator-agent.md.
const GROUPS = {
  analysis: ['pm-agent', 'architect-agent', 'impact-assessment-agent', 'bug-triage-agent'],
  security: ['security-reviewer-agent'],
  reviewers: ['code-reviewer-agent', 'test-verifier-agent'],
  implementers: ['implementer-tdd-agent', 'implementer-coder-agent', 'teammate-tests-agent', 'teammate-backend-agent', 'teammate-frontend-agent', 'teammate-database-agent'],
  delivery: ['documentation-agent', 'qa-agent', 'release-planner-agent']
}
function readModelsFiles() {
  const map = new Map()
  for (const { file, source } of MODEL_FILES) {
    let text
    try { text = fs.readFileSync(file, 'utf8') } catch { continue }
    const lines = []
    for (const raw of text.split('\n')) {
      const m = /^model\.([\w:-]+)\s*:\s*(\w+)$/.exec(raw.trim())
      if (m && ALIASES.has(m[2].toLowerCase())) lines.push([RENAMED[m[1]] ?? m[1], m[2].toLowerCase()])
    }
    for (const byGroup of [true, false]) {
      for (const [key, alias] of lines) {
        if (Object.hasOwn(GROUPS, key) !== byGroup) continue
        for (const name of byGroup ? GROUPS[key] : [key]) if (!map.has(name)) map.set(name, { alias, source })
      }
    }
  }
  return map
}
const overrides = readModelsFiles()
const AGENT_PREFIX = /^kairos(-v10)?:(team:)?/
const agentsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'agents')
function expectedAlias(agentType, frontmatterOnly = false) {
  const team = /^kairos(-v10)?:team:/.test(agentType)
  const bare = agentType.replace(AGENT_PREFIX, '')
  const name = RENAMED[bare] ?? bare
  // The orchestrator never reads the models files (they set the model of agents it dispatches), so its
  // expected model is its own frontmatter only.
  if (!frontmatterOnly && overrides.has(name)) return overrides.get(name)
  try {
    const front = fs.readFileSync(path.join(agentsDir, team ? 'team' : '', `${name}.md`), 'utf8').split('---')[1] || ''
    const m = /^model:\s*(\S+)/m.exec(front)
    if (m) return { alias: m[1].toLowerCase(), source: 'frontmatter' }
  } catch { /* agent file not next to the script */ }
  return null
}
const family = (modelId) => (/(opus|sonnet|haiku|fable)/i.exec(modelId || '') || [])[1]?.toLowerCase() || null

const rows = []
// With --feature, the primary session of every session that dispatched an agent for that feature: a session
// total, kept out of the agent table and its total.
const primary = []
for (const s of chosen) {
  const before = rows.length
  if (!feature && s.main) {
    const t = readTranscript(s.main)
    // Wall-clock time of the primary session includes every wait for a human, so it is not reported.
    if (t && t.turns) rows.push({ session: s.id, agent: 'primary session', feature: null, ...summarize(t, null), seconds: null })
  }
  for (const e of safeReaddir(s.subDir)) {
    if (!e.isFile() || !/^agent-.*\.jsonl$/.test(e.name)) continue
    const file = path.join(s.subDir, e.name)
    let meta = {}
    try { meta = JSON.parse(fs.readFileSync(file.replace(/\.jsonl$/, '.meta.json'), 'utf8')) } catch { /* meta is optional */ }
    const agentType = meta.agentType || meta.agent_type || 'unknown'
    if (!/^kairos(-v10)?:/.test(agentType)) continue
    const t = readTranscript(file)
    if (!t || !t.turns) continue
    const featureFolder = promptFolder(t.firstUser)
    if (feature && !features.includes(featureFolder)) continue
    if (since && !Number.isNaN(since) && t.first !== null && t.first < since) continue
    rows.push({ session: s.id, agent: agentType, description: meta.description || '', feature: featureFolder, ...summarize(t, agentType) })
  }
  if (feature && s.main && rows.length > before) {
    const t = readTranscript(s.main)
    if (t && t.turns) {
      // Checked against the orchestrator's frontmatter only when the transcript says it was started as that agent.
      const asOrchestrator = t.agentSetting === 'kairos:orchestrator-agent'
      primary.push({ session: s.id, agent: 'primary session', feature: null, ...summarize(t, asOrchestrator ? 'kairos:orchestrator-agent' : null, true), seconds: null })
    }
  }
}

function summarize(t, agentType, frontmatterOnly = false) {
  const ranked = [...t.models.entries()].sort((a, b) => b[1] - a[1])
  const model = ranked.length ? ranked.map(([m]) => m).join(' + ') : 'unknown'
  const exp = agentType ? expectedAlias(agentType, frontmatterOnly) : null
  let verdict = ''
  if (exp && exp.alias !== 'inherit' && ranked.length) {
    verdict = ranked.every(([m]) => family(m) === exp.alias) ? 'ok' : `expected ${exp.alias} (${exp.source})`
  }
  return {
    model, verdict, turns: t.turns, peak: t.peak, ...t.total, advisor: t.advisor,
    start: t.first, seconds: t.first !== null && t.last !== null ? Math.round((t.last - t.first) / 1000) : null,
  }
}

rows.sort((a, b) => (a.start || 0) - (b.start || 0))

const isLayered = (r) => /^kairos(-v10)?:team:/.test(r.agent)
function groupLayered(list) {
  const members = list.filter(isLayered)
  if (members.length === 0) return list
  const counts = new Map()
  for (const m of members) {
    const name = m.agent.replace(AGENT_PREFIX, '')
    counts.set(name, (counts.get(name) || 0) + 1)
  }
  const models = [...new Set(members.flatMap((m) => m.model.split(' + ')))]
  const flags = [...new Set(members.filter((m) => m.verdict && m.verdict !== 'ok')
    .map((m) => `${m.agent.replace(AGENT_PREFIX, '')} ${m.verdict}`))]
  const sumOf = (k) => members.reduce((a, m) => a + m[k], 0)
  const timed = members.filter((m) => m.seconds !== null)
  const grouped = {
    session: members[0].session,
    agent: 'kairos:Layered Mode',
    description: `${members.length} call${members.length === 1 ? '' : 's'}: ${[...counts].map(([k, c]) => `${k} x${c}`).join(', ')}`,
    feature: members[0].feature,
    model: models.join(' + '),
    verdict: flags.length ? flags.join('; ') : members.some((m) => m.verdict === 'ok') ? 'ok' : '',
    turns: sumOf('turns'),
    peak: Math.max(...members.map((m) => m.peak)),
    advisor: byModel(members.flatMap((m) => m.advisor)),
    input: sumOf('input'), output: sumOf('output'), cacheWrite: sumOf('cacheWrite'), cacheRead: sumOf('cacheRead'),
    start: Math.min(...members.map((m) => m.start ?? Infinity)),
    seconds: timed.length ? timed.reduce((a, m) => a + m.seconds, 0) : null,
  }
  if (!Number.isFinite(grouped.start)) grouped.start = null
  const rest = list.filter((r) => !isLayered(r))
  rest.push(grouped)
  return rest.sort((a, b) => (a.start || 0) - (b.start || 0))
}
const callCount = rows.length

if (asJson) {
  console.log(JSON.stringify(rows.concat(primary), null, 2))
  process.exit(0)
}
const tableRows = groupLayered(rows)
const n = (x) => x.toLocaleString('en-US')
const dur = (s) => (s === null ? '-' : s >= 60 ? `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s` : `${s}s`)
const out = []

if (rows.length === 0) {
  out.push(feature
    ? `No KAIROS subagent transcripts found for feature folder "${feature}" in this project.`
    : 'No KAIROS subagent transcripts found in the latest session of this project.')
  // Nothing measured: never leave an empty report file behind.
  console.log(out[0])
  process.exit(0)
}

const kt = (x) => `${Math.round(x / 1000)}K`
out.push('| # | Agent | Model | Check | Turns | Peak ctx | Input | Output | Cache write | Cache read | Time |')
out.push('|---|-------|-------|-------|-------|----------|-------|--------|-------------|------------|------|')
const sum = { turns: 0, input: 0, output: 0, cacheWrite: 0, cacheRead: 0 }
tableRows.forEach((r, i) => {
  for (const k of Object.keys(sum)) sum[k] += r[k]
  const check = r.verdict === 'ok' ? 'ok' : r.verdict ? `⚠ ${r.verdict}` : '-'
  const label = `${r.agent.replace(/^kairos(-v10)?:/, '')}${r.description ? ` (${r.description.replace(/\|/g, '/')})` : ''}`
  out.push(`| ${i + 1} | ${label} | ${r.model} | ${check} | ${r.turns} | ${kt(r.peak)} | ${n(r.input)} | ${n(r.output)} | ${n(r.cacheWrite)} | ${n(r.cacheRead)} | ${dur(r.seconds)} |`)
})
out.push(`| | **Total** | | | ${sum.turns} | | ${n(sum.input)} | ${n(sum.output)} | ${n(sum.cacheWrite)} | ${n(sum.cacheRead)} | |`)
out.push('')
out.push('One row per agent call, except Layered Mode: the lead and the layer agents are one row, with its members and call count in the Agent cell, tokens and time summed, Peak ctx the largest of its calls. Tokens are counted once per response and kept apart because they are billed differently: cache reads are the cheapest, cache writes and output the dearest. Peak ctx is the largest prompt one request of that agent carried: every turn rereads its whole context, so tokens grow with turns times context, and a peak far above the others marks a call worth splitting or compacting.')
if (feature && primary.length) {
  out.push('')
  out.push('Orchestrator, primary session (a session total, not part of the table above or its total):')
  out.push('')
  out.push('| Session | Model | Check | Turns | Peak ctx | Input | Output | Cache write | Cache read |')
  out.push('|---------|-------|-------|-------|----------|-------|--------|-------------|------------|')
  for (const p of primary) {
    const check = p.verdict === 'ok' ? 'ok' : p.verdict ? `⚠ ${p.verdict}` : '-'
    out.push(`| ${p.session.slice(0, 8)} | ${p.model} | ${check} | ${p.turns} | ${kt(p.peak)} | ${n(p.input)} | ${n(p.output)} | ${n(p.cacheWrite)} | ${n(p.cacheRead)} |`)
  }
  out.push('')
  out.push('A transcript holds one session whatever was said in it: this row also covers any other feature run in the same session and any conversation after the run, so read it as an upper bound for this feature.')
}

// Printed only when an advisor was called, so a report without one reads as before.
const isPrimary = (r) => r.agent === 'primary session'
const advisorRows = [['agent calls', rows.filter((r) => !isPrimary(r))], ['orchestrator session', rows.concat(primary).filter(isPrimary)]]
  .flatMap(([where, list]) => byModel(list.flatMap((r) => r.advisor)).map((a) => ({ where, ...a })))
if (advisorRows.length) {
  out.push('')
  out.push('Advisor calls (a second model reading the whole context; its tokens are in no figure above):')
  out.push('')
  out.push('| Where | Advisor model | Calls | Input | Output | Cache write | Cache read |')
  out.push('|-------|---------------|-------|-------|--------|-------------|------------|')
  for (const a of advisorRows) out.push(`| ${a.where} | ${a.model} | ${a.calls} | ${n(a.input)} | ${n(a.output)} | ${n(a.cacheWrite)} | ${n(a.cacheRead)} |`)
}

// The orchestrator types this path, and from inside the feature folder it types `_usage.md` alone. With --feature the
// script knows the folder (top level, or one level down under an epic), so a report aimed outside it, or at .kairos/
// itself, goes there.
const featureDir = (name) => {
  if (!name || /[\\/]|^\.\.?$/.test(name)) return null
  const base = path.join(projectRoot, '.kairos')
  const nested = safeReaddir(base).filter((e) => e.isDirectory()).map((e) => path.join(base, e.name, name))
  return [path.join(base, name), ...nested].find((dir) => fs.existsSync(dir)) || null
}

if (writeTo) {
  let target = path.resolve(projectRoot, writeTo)
  const folder = path.basename(target) === '_usage.md' ? featureDir(feature) : null
  const kairosRoot = path.join(projectRoot, '.kairos')
  if (folder && (path.dirname(target) === kairosRoot || !target.startsWith(kairosRoot + path.sep))) target = path.join(folder, '_usage.md')
  // The report belongs in .kairos/. A path still outside it (no feature folder found, another file name) is refused,
  // so a wrong command never leaves a file in the project root.
  const kairosDir = path.join(projectRoot, '.kairos') + path.sep
  if (!target.startsWith(kairosDir)) {
    console.log(`Refused to write ${target}: --write must name a path under ${kairosDir}`)
    process.exit(1)
  }
  const header = [
    `# Usage — ${feature || 'latest session'}`,
    '',
    `Measured from the session transcripts by \`scripts/usage.mjs\`, not reported by any agent. Rewritten whole after every agent call; generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC. No agent reads this file.`,
    '',
  ]
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, header.concat(out).join('\n') + '\n', 'utf8')
    console.log(`Usage written to ${target} (${callCount} agent call${callCount === 1 ? '' : 's'}).`)
  } catch (err) {
    console.log(`Could not write ${target}: ${err.message}`)
  }
} else {
  console.log(out.join('\n'))
}
