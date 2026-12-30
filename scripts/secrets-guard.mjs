#!/usr/bin/env node
// KAIROS secrets guard: a PreToolUse hook that refuses Read, Grep, Bash and PowerShell calls that
// would put a credential file or an environment value in front of the model.
//
//   node secrets-guard.mjs                       hook JSON on stdin; prints a deny decision or nothing
//   node secrets-guard.mjs --print-skill-block   the generated block pasted into skills/secrets-access/SKILL.md
//
// A pass prints nothing (never an allow decision, which would skip the person's own permission
// prompts). A block prints the deny JSON and exits 0: exit 2 turns into 1 under the PowerShell
// fallback shell, and 1 fails open. The script fails open on any error unless a rule had already
// matched. It reads no file content and no environment value, only stat and realpath.
//
// The blocked list is the RULES block below; the skill carries a copy generated from it.

import fs from 'node:fs'
import path from 'node:path'

// An example file carries one of these words at the end of its name (`.env.example`, `.env-sample`) or right
// before a configuration extension (`appsettings.example.json`). `.env.example.local` stays blocked.
const EXAMPLE_WORDS = ['example', 'sample', 'template']
const EXAMPLE_EXTS = ['json', 'config', 'runsettings', 'pubxml', 'tfvars']

const RULES = {
  allowSuffixes: EXAMPLE_WORDS.flatMap((w) => ['.', '-', '_'].map((s) => s + w).concat(EXAMPLE_EXTS.map((e) => `.${w}.${e}`))),
  files: [
    { id: 'dotenv', re: /^\.env(\..+)?$/, globs: ['.env', '.env.*'], samples: ['.env', '.env.local', '.env.development', '.env.production', '.env.staging', '.env.test', '.env.development.local'] },
    { id: 'dotenv-dash', re: /^\.env[-_].+$/, globs: ['.env-*', '.env_*'], samples: ['.env-local', '.env_production'] },
    { id: 'appsettings', re: /^appsettings\.json$/, globs: ['appsettings.json'], samples: ['appsettings.json', 'appSettings.json'] },
    { id: 'appsettings-env', re: /^appsettings\..+\.json$/, globs: ['appsettings.*.json'], samples: ['appsettings.Production.json', 'appsettings.production.json', 'appsettings.Development.json', 'appsettings.Staging.json', 'appsettings.Development.Local.json'] },
    { id: 'web-config', re: /^web\.config$/, globs: ['web.config'], samples: ['Web.config', 'web.config'] },
    { id: 'launch-settings', re: /^launchsettings\.json$/, globs: ['launchsettings.json'], samples: ['launchSettings.json', 'launchsettings.json'] },
    { id: 'runsettings', re: /\.runsettings$/, globs: ['*.runsettings'], samples: ['local.runsettings'] },
    { id: 'pubxml', re: /\.pubxml$/, globs: ['*.pubxml'], samples: ['prod.pubxml'] },
    { id: 'npmrc', re: /^\.npmrc$/, globs: ['.npmrc'], samples: ['.npmrc'] },
    { id: 'secrets-data', re: /^secrets\.(json|ya?ml|toml|env)$/, globs: ['secrets.json', 'secrets.yaml', 'secrets.yml', 'secrets.toml', 'secrets.env'], samples: ['secrets.json', 'secrets.yaml', 'secrets.yml', 'secrets.toml', 'secrets.env'] },
    { id: 'settings-json', re: /^settings\.json$/, globs: ['settings.json'], samples: ['settings.json'], exceptDirs: ['.claude', '.vscode'] },
    { id: 'netrc', re: /^[._]netrc$/, globs: ['.netrc', '_netrc'], samples: ['.netrc', '_netrc'] },
    { id: 'git-credentials', re: /^\.git-credentials$/, globs: ['.git-credentials'], samples: ['.git-credentials'] },
    { id: 'pgpass', re: /^\.pgpass$/, globs: ['.pgpass'], samples: ['.pgpass'] },
    { id: 'envrc', re: /^\.envrc$/, globs: ['.envrc'], samples: ['.envrc'] },
    { id: 'local-settings', re: /^local\.settings\.json$/, globs: ['local.settings.json'], samples: ['local.settings.json'] },
    { id: 'web-config-env', re: /^web\..+\.config$/, globs: ['web.*.config'], samples: ['Web.Release.config', 'web.release.config', 'Web.Debug.config', 'Web.Release.Local.config'] },
    { id: 'pubxml-user', re: /\.pubxml\.user$/, globs: ['*.pubxml.user'], samples: ['prod.pubxml.user'] },
    { id: 'pem', re: /\.pem$/, globs: ['*.pem'], samples: ['server.pem'] },
    { id: 'pfx', re: /\.pfx$/, globs: ['*.pfx'], samples: ['client.pfx'] },
    { id: 'id-rsa', re: /^id_rsa$/, globs: ['id_rsa'], samples: ['id_rsa'] },
    { id: 'id-ed25519', re: /^id_ed25519$/, globs: ['id_ed25519'], samples: ['id_ed25519'] },
    { id: 'id-ecdsa', re: /^id_ecdsa$/, globs: ['id_ecdsa'], samples: ['id_ecdsa'] },
    { id: 'key-file', re: /\.key$/, globs: ['*.key'], samples: ['server.key'] },
    { id: 'p12', re: /\.p12$/, globs: ['*.p12'], samples: ['client.p12'] },
    { id: 'mcp-json', re: /^\.mcp\.json$/, globs: ['.mcp.json'], samples: ['.mcp.json'] },
    { id: 'claude-json', re: /^\.claude\.json$/, globs: ['.claude.json'], samples: ['.claude.json'] },
    { id: 'claude-settings-local', re: /^settings\.local\.json$/, dir: '.claude', globs: ['.claude/settings.local.json'], samples: ['.claude/settings.local.json'] },
    { id: 'pypirc', re: /^\.pypirc$/, globs: ['.pypirc'], samples: ['.pypirc'] },
    { id: 'docker-config', re: /^config\.json$/, dir: '.docker', globs: ['.docker/config.json'], samples: ['.docker/config.json'] },
    { id: 'kube-config', re: /^config$/, dir: '.kube', globs: ['.kube/config'], samples: ['.kube/config'] },
    { id: 'tfvars', re: /\.tfvars$/, globs: ['*.tfvars'], samples: ['prod.tfvars'] },
    { id: 'aws-credentials', re: /^credentials$/, dir: '.aws', globs: ['.aws/credentials'], samples: ['.aws/credentials'] },
  ],
  procEnviron: /^\/proc\/[^/]+\/environ$/,
  sensitiveVar: /(sql|conn|password|passwd|secret|token|credential|dsn)|(^|_)(api_?)?key(_|$)|(database|db|redis|mongo(db)?|amqp|postgres(ql)?|mysql)_?(url|uri)|(^|_)(pass|pat)(_|$)/i,
  safeGrepTypes: ['ts', 'js', 'md', 'cs', 'py'],
}

const ALL_SAMPLES = RULES.files.flatMap((r) => r.samples)
const KNOWN_TOOLS = new Set(['Read', 'Grep', 'Bash', 'PowerShell'])
const SEARCH_VERBS = new Set(['grep', 'egrep', 'fgrep', 'rg', 'ag', 'ack', 'select-string', 'sls', 'findstr'])
const ECHO_VERBS = new Set(['echo', 'printf', 'write-output', 'write-host'])
const PS_READ_VERBS = new Set(['get-item', 'gi', 'get-childitem', 'gci', 'get-content', 'gc', 'dir', 'ls'])
const COPY_VERBS = new Set(['cp', 'copy', 'copy-item', 'cpi', 'mv', 'move', 'move-item', 'mi'])
const DELETE_VERBS = new Set(['rm', 'del', 'erase', 'remove-item', 'ri', 'rmdir', 'rd', 'touch'])
const NAMES_ONLY_VERBS = new Set(['echo', 'printf', 'write-output', 'write-host', 'ls', 'dir', 'gci', 'get-childitem', 'tree'])
const WRAPPERS = new Set(['command', 'builtin', 'exec'])
const POSIX_SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh'])
const PS_SHELLS = new Set(['pwsh', 'powershell'])
const MAX_SHELL_DEPTH = 3
const ENV_CODE = ['process.env', 'os.environ', 'getenv(', 'getenvironmentvariable']
const GIT_NAMES_ONLY = new Set(['ls-files', 'check-ignore', 'status', 'commit'])
const GIT_REFUSED = /^(--stdin|--error-unmatch|--file(=.*)?|--template(=.*)?|-[A-Za-z]*[cFt].*)$/
const PIECE_SEP = /[\s=:,()<>'"`;&|{}]+/
const PATHSPEC_EXCLUDE = /^:(\([^)]*\bexclude\b[^)]*\)|[!^])/i
const VAR_RE = /\$\{?env:([A-Za-z_]\w{0,128})|\$\{([A-Za-z_]\w{0,128})([^}]{0,64})\}|\$([A-Za-z_]\w{0,128})|%([A-Za-z_]\w{0,128})%/gi
const RAW_GUARD = /\$\(|`|<|>\(|\\["']/
const WILD_SEP = /[\s=:()<>'"`;&|]+/
const GREP_VALUE_LETTERS = 'ABCmdDf'
const RG_VALUE_LETTERS = 'ABCmdgtTjMErf'
const LONG_VALUE_OPTS = new Set(['--max-count', '--glob', '--type', '--type-not', '--include', '--exclude', '--context', '--after-context', '--before-context', '--file', '--max-depth', '-path', '-literalpath', '-include', '-exclude', '-context', '-encoding'])

let matched = false

function hit(rule, name, kind) {
  matched = true
  return { rule, name: String(name).replace(/[^A-Za-z0-9._ -]/g, '').slice(0, 64), kind }
}

function normalise(p) {
  return String(p).replace(/\\/g, '/').toLowerCase()
}

function ruleFor(p) {
  const n = normalise(p)
  const slash = n.lastIndexOf('/')
  const base = n.slice(slash + 1)
  if (!base) return null
  for (const s of RULES.allowSuffixes) if (base.endsWith(s)) return null
  if (RULES.procEnviron.test(n)) return hit('proc-environ', 'environ', 'file')
  const parent = slash > 0 ? n.slice(0, slash).split('/').pop() : ''
  for (const row of RULES.files) {
    if (!row.re.test(base)) continue
    if (row.dir && parent !== row.dir) continue
    if (row.exceptDirs && row.exceptDirs.some((d) => `/${path.posix.normalize(n)}`.includes(`/${d}/`))) continue
    return hit(row.id, base, 'file')
  }
  return null
}

function aliasHit(p) {
  const base = normalise(p).split('/').pop()
  if (!base || base === '.' || base === '..') return null
  return /:|[. ]$/.test(base) ? hit('path-alias', base, 'file') : null
}

function pathHit(p, cwd) {
  const direct = ruleFor(p) || aliasHit(p)
  if (direct) return direct
  try {
    return ruleFor(fs.realpathSync.native(path.resolve(cwd, p)))
  } catch {
    return null
  }
}

// ---- glob engine (Grep `glob` reachability) ----

function splitGlob(glob) {
  const out = []
  let cur = ''
  let depth = 0
  for (const c of glob) {
    if (c === '{') depth++
    else if (c === '}' && depth > 0) depth--
    if (depth === 0 && (c === ',' || /\s/.test(c))) {
      if (cur) out.push(cur)
      cur = ''
    } else cur += c
  }
  if (cur) out.push(cur)
  return out
}

// A run of `*` and `?` compiles to one bounded class, and a path may hold at most MAX_STARS star runs,
// so a model-written glob cannot make the regex backtrack for seconds (the hook fails open on timeout).
const MAX_STARS = 3
const MAX_PIECES = 32

function compileGlob(src, ignoreCase) {
  let pos = 0
  let wild = 0
  const esc = (c) => c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  function seq(inBrace) {
    let r = ''
    let own = 0
    let widest = 0
    while (pos < src.length) {
      const c = src[pos]
      if (inBrace && (c === ',' || c === '}')) break
      if (c === '*' || c === '?') {
        wild++
        let j = pos
        let q = 0
        while (src[j] === '*' || src[j] === '?') { if (src[j] === '?') q++; j++ }
        const run = src.slice(pos, j)
        if (run.includes('*')) own++
        if (/^\*\*+$/.test(run)) {
          const atStart = pos === 0 || src[pos - 1] === '/'
          if (atStart && src[j] === '/') { r += '(?:.*/)?'; j++ } else r += '.*'
        } else if (run === '*') r += '[^/]*'
        else r += run.includes('*') ? `[^/]{${q},}` : `[^/]{${q}}`
        pos = j
      }
      else if (c === '[') {
        const close = src.indexOf(']', pos + 2)
        if (close < 0) { r += '\\['; pos++ } else {
          let body = src.slice(pos + 1, close)
          let neg = ''
          if (body[0] === '!' || body[0] === '^') { neg = '^'; body = body.slice(1) }
          r += `[${neg}${body.replace(/[\\\]^[]/g, '\\$&')}]`
          pos = close + 1
        }
      } else if (c === '{') {
        wild++
        pos++
        const alts = []
        let deepest = 0
        for (;;) {
          const inner = seq(true)
          alts.push(inner.r)
          deepest = Math.max(deepest, inner.stars)
          if (src[pos] === ',') { pos++; continue }
          if (src[pos] === '}') { pos++; break }
          throw new Error('unterminated brace')
        }
        widest += deepest
        r += `(?:${alts.join('|')})`
      } else if (c === '\\' && pos + 1 < src.length) { r += esc(src[pos + 1]); pos += 2 }
      else { r += esc(c); pos++ }
      if (wild > 24 || own + widest > MAX_STARS) throw new Error('glob too complex')
    }
    return { r, stars: own + widest }
  }
  return new RegExp(`^${seq(false).r}$`, ignoreCase ? 'i' : '')
}

// The text after the last `/` outside braces; an empty or brace-spanning tail reaches everything.
function lastSegment(glob) {
  let depth = 0
  let cut = 0
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '{') depth++
    else if (c === '}' && depth > 0) depth--
    else if (c === '/' && depth === 0) cut = i + 1
  }
  const tail = glob.slice(cut)
  return tail === '' || tail.includes('/') ? '**' : tail
}

// An inclusion piece reaches a blocked name when its last segment matches the name or a folder of it.
function includeMatcher(piece) {
  const re = compileGlob(lastSegment(piece), true)
  return (sample) => sample.split('/').some((s) => re.test(s))
}

// ripgrep anchors an exclusion that has a `/` anywhere but a leading `**/`, so it excludes nothing here.
function excludeMatcher(piece) {
  const g = piece.slice(1)
  if (g.startsWith('/') || (g.includes('/') && !g.startsWith('**/'))) return null
  const re = compileGlob(g, false)
  const slashy = g.includes('/')
  return (sample) => {
    const segs = sample.split('/')
    if (!slashy) return segs.some((s) => re.test(s))
    for (let k = 1; k <= segs.length; k++) if (re.test(segs.slice(0, k).join('/'))) return true
    return false
  }
}

function reachable(glob, type) {
  const pieces = glob.trim() ? splitGlob(glob) : []
  if (pieces.length) {
    if (pieces.length > MAX_PIECES) return true
    try {
      // A literal last segment that names a blocked file is a candidate of its own, so a name outside the samples (`.env.qa`) still counts.
      const extra = []
      for (const p of pieces) {
        if (p[0] === '!') continue
        const seg = lastSegment(p)
        if (!/[*?[{\\]/.test(seg) && ruleFor(seg)) extra.push(seg)
      }
      const rules = pieces.map((p) => (p[0] === '!' ? { neg: true, match: excludeMatcher(p) } : { neg: false, match: includeMatcher(p) }))
      const hasInclude = rules.some((r) => !r.neg)
      // ripgrep: the last glob that matches a path decides; a path no glob matches is kept only when no inclusion glob exists.
      return ALL_SAMPLES.concat(extra).some((s) => {
        for (let k = rules.length - 1; k >= 0; k--) if (rules[k].match && rules[k].match(s)) return !rules[k].neg
        return !hasInclude
      })
    } catch {
      return true
    }
  }
  if (type) return !RULES.safeGrepTypes.includes(type)
  return true
}

// ---- generated skill block ----

const letters = (s) => s.replace(/[a-z]/gi, (ch) => `[${ch.toLowerCase()}${ch.toUpperCase()}]`)

function skillBlock() {
  const globs = [...new Set(RULES.files.flatMap((r) => r.globs))]
  const flat = globs.filter((g) => !g.includes('/'))
  const slashed = globs.filter((g) => g.includes('/'))
  const exclusion = [`!**/{${flat.map(letters).join(',')}}`, ...slashed.map((g) => `!**/${letters(g)}`)].join(' ')
  const spec = (magic, g) => `':(${magic}glob,icase)**/${g}'`
  const tracked = [...globs.map((g) => spec('', g)), ...RULES.allowSuffixes.map((s) => spec('exclude,', `*${s}`))].join(' ')
  const diff = globs.map((g) => spec('exclude,', g)).join(' ')
  return [
    `names: ${[...globs, '/proc/<pid>/environ'].join(', ')}`,
    `tracked pathspec: ${tracked}`,
    `diff pathspec: ${diff}`,
    `grep exclusion glob: ${exclusion}`,
  ].join('\n')
}

const EXCLUSION_GLOB = skillBlock().split('\n')[3].replace('grep exclusion glob: ', '')

// ---- shell matching (Bash and PowerShell) ----

// `mode` picks how an escape is read. '' keeps a backslash an ordinary character (PowerShell, Windows paths).
// 'bash' reads a backslash outside single quotes as an escape of the next character and `$'...'` as an ANSI-C span
// in which a backslash escapes too. 'ps' reads a backtick outside single quotes as an escape, so a backtick-quote does
// not open or close a span. The caller runs the extra readings when a backslash or a backtick sits next to a quote or an
// operator. The escape stays in the token so a path such as C:\proj\Web.config still matches. A redirection keeps its
// ampersand (`>&2`, `2>&1`, `&>f`) instead of splitting the command.
function segmentsOf(cmd, mode = '') {
  const segs = []
  let toks = []
  let buf = ''
  let quoted = false
  let start = 0
  let noDouble = false
  let noAnsi = false
  const endTok = () => {
    if (buf !== '' || quoted) toks.push(buf)
    buf = ''
    quoted = false
  }
  const endSeg = (i) => {
    endTok()
    const raw = cmd.slice(start, i)
    if (toks.length || raw.trim()) segs.push({ raw, toks, start })
    toks = []
    start = i + 1
  }
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i]
    if ((mode === 'bash' && c === '\\') || (mode === 'ps' && c === '`')) {
      buf += cmd.slice(i, i + 2)
      i++
    } else if (mode === 'bash' && c === '$' && cmd[i + 1] === "'" && !noAnsi) {
      const j = ansiEnd(cmd, i + 2)
      if (j >= 0) { buf += cmd.slice(i + 2, j); quoted = true; i = j } else { noAnsi = true; buf += c }
    } else if (c === "'" || c === '"') {
      let j = cmd.indexOf(c, i + 1)
      if (mode && c === '"') {
        j = -1
        if (!noDouble) {
          const escape = mode === 'bash' ? '\\' : '`'
          j = i + 1
          while (j < cmd.length && cmd[j] !== '"') j += cmd[j] === escape ? 2 : 1
          if (j >= cmd.length) { j = -1; noDouble = true }
        }
      }
      if (j >= 0) { buf += cmd.slice(i + 1, j); quoted = true; i = j } else buf += c
    } else if (c === '&' && (cmd[i - 1] === '>' || cmd[i - 1] === '<' || cmd[i + 1] === '>')) buf += c
    else if (c === ';' || c === '|' || c === '&' || c === '\n' || c === '\r') endSeg(i)
    else if (c === ' ' || c === '\t') endTok()
    else buf += c
  }
  endSeg(cmd.length)
  return segs
}

// Index of the `'` that closes an ANSI-C span whose body starts at `from`, or -1.
function ansiEnd(text, from) {
  let j = from
  while (j < text.length && text[j] !== "'") j += text[j] === '\\' ? 2 : 1
  return j < text.length ? j : -1
}

const lower = (s) => (typeof s === 'string' ? s.toLowerCase() : '')
const sensitive = (name) => RULES.sensitiveVar.test(name)

function verbOf(tok) {
  return normalise(tok).split('/').pop().replace(/^[({]+|[)}`]+$/g, '').replace(/\.exe$/, '')
}

// The verb as written (path reading) and, when the token holds a shell escape (backslash, backtick, caret), the verb
// the shell runs after removing it: `e\nv` is env, `g\`ci` is gci, `s^et` is set.
function verbsOf(tok) {
  const a = verbOf(tok)
  const bare = tok.replace(/[\\`^]/g, '')
  const b = bare === tok ? a : verbOf(bare)
  return a === b ? [a] : [a, b]
}

const REDIRECTION = /^(?:\d*|&)(?:>>?|<)(.*)$/

// Drops redirection tokens (`>`, `>>`, `<`, `N>`, `&>`, `>&2`, `2>/dev/null`, `>file`) and the target of a bare operator.
function dropRedirs(args) {
  const out = []
  for (let i = 0; i < args.length; i++) {
    const m = REDIRECTION.exec(args[i])
    if (!m) out.push(args[i])
    else if (m[1] === '' || m[1] === '&') i++
  }
  return out
}

// Splits a search command's arguments into options, option values and file operands, dropping the
// pattern. A short bundle is read like getopt: `e` ends it with the pattern attached or next, a
// value letter ends it with the value attached or next. Every token after `--` is an operand.
function stripPattern(args, verb) {
  const kept = []
  const operands = []
  const ps = verb === 'select-string' || verb === 'sls'
  const letters = verb === 'rg' ? RG_VALUE_LETTERS : GREP_VALUE_LETTERS
  let hasPattern = false
  let operandsOnly = false
  for (let i = 0; i < args.length; i++) {
    const t = args[i]
    const l = t.toLowerCase()
    if (operandsOnly) operands.push(t)
    else if (t === '--') operandsOnly = true
    else if (l === '--regexp' || l === '-pattern') {
      hasPattern = true
      i++
    } else if (l.startsWith('--regexp=') || l.startsWith('-pattern:') || l.startsWith('/c:')) hasPattern = true
    else if (l === '--file' || l.startsWith('--file=')) {
      hasPattern = true
      kept.push(t)
      if (l === '--file' && i + 1 < args.length) kept.push(args[++i])
    } else if (LONG_VALUE_OPTS.has(l) || (verb === 'rg' && l === '--replace')) {
      kept.push(t)
      if (i + 1 < args.length) kept.push(args[++i])
    } else if (!ps && /^-[A-Za-z]/.test(t)) {
      let isPattern = false
      let takesValue = false
      for (let k = 1; k < t.length; k++) {
        const ch = t[k]
        if (ch === 'e') {
          hasPattern = true
          isPattern = true
          if (k === t.length - 1) i++
          break
        }
        if (letters.includes(ch)) {
          if (ch === 'f') hasPattern = true
          takesValue = k === t.length - 1
          if (!takesValue) kept.push(t.slice(k + 1))
          break
        }
      }
      if (!isPattern) {
        kept.push(t)
        if (takesValue && i + 1 < args.length) kept.push(args[++i])
      }
    } else if (t.startsWith('-') || (verb === 'findstr' && t.startsWith('/') && t.length <= 3)) kept.push(t)
    else operands.push(t)
  }
  if (!hasPattern) operands.shift()
  return kept.concat(operands)
}

function envCode(text) {
  const l = text.toLowerCase()
  return ENV_CODE.some((w) => l.includes(w)) ? hit('env-code', 'environment access in code', 'env') : null
}

// A listing of the whole environment: bare env, printenv, set, export, declare, typeset.
function envDump(verb, toks) {
  const args = dropRedirs(toks.slice(1).filter((a) => !/^[)}`]+$/.test(a)))
  const opts = args.filter((a) => a.startsWith('-'))
  const ops = args.filter((a) => !a.startsWith('-'))
  if (verb === 'env') {
    const rest = []
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-u' || args[i] === '--unset' || args[i] === '-C' || args[i] === '--chdir') i++
      else if (!args[i].startsWith('-')) rest.push(args[i])
    }
    return rest.length === 0
  }
  if (verb === 'printenv' || verb === 'export') return ops.length === 0
  if (verb === 'set') return args.length === 0
  if (verb === 'declare' || verb === 'typeset') return ops.length === 0 && (opts.length === 0 || opts.some((o) => /[xp]/.test(o)))
  return false
}

function scanVars(text, echoing, depth = 0) {
  for (const m of text.matchAll(VAR_RE)) {
    if (m[1]) {
      if (sensitive(m[1])) return hit('env-read', m[1], 'env')
    } else if (echoing) {
      const word = m[2] && m[3] ? m[3].replace(/^:?[-+=?]?/, '') : ''
      const test = m[2] && /^:?\+/.test(m[3])
      const name = m[2] || m[4] || m[5]
      if (!test && sensitive(name)) return hit('env-read', name, 'env')
      if (word && depth < 3) {
        const inner = scanVars(word, echoing, depth + 1)
        if (inner) return inner
      }
    }
  }
  return null
}

// Commands that print an argument or a name back (file readers, names-only listings, a commit message).
const PRINTS_ARG = new Set(['cat', 'type', 'gc', 'get-content', 'head', 'tail', 'less', 'more', 'stat', 'basename', 'dirname', 'realpath', 'readlink', 'expr', 'cd', 'file', 'wc'])

function printsArgument(verb, toks) {
  if (ECHO_VERBS.has(verb) || PRINTS_ARG.has(verb) || NAMES_ONLY_VERBS.has(verb)) return true
  return verb === 'git' && toks.slice(1).some((t) => /^(--message(=.*)?|-[A-Za-z]*m.*)$/.test(t)) && toks.some((t, k) => k > 0 && lower(t) === 'commit')
}

function envRead(verb, toks, raw, echoing = false) {
  if (verb === 'printenv') {
    for (const op of dropRedirs(toks.slice(1))) if (!op.startsWith('-') && sensitive(op)) return hit('env-read', op, 'env')
  }
  if ((verb === 'declare' || verb === 'typeset') && toks.some((t) => /^-[A-Za-z]*p/.test(t))) {
    for (const op of toks.slice(1)) if (!op.startsWith('-') && sensitive(op.split('=')[0])) return hit('env-read', op.split('=')[0], 'env')
  }
  if (PS_READ_VERBS.has(verb)) {
    for (const t of toks.slice(1)) {
      const m = /^env:[\\/]?(.*)$/i.exec(t.replace(/`/g, ''))
      if (!m) continue
      const rest = m[1].replace(/\).*$/, '')
      if (rest === '' || /[*?[]/.test(rest)) return hit('env-dump', verb, 'env')
      const name = /^[A-Za-z_]\w{0,128}/.exec(rest)
      if (name && sensitive(name[0])) return hit('env-read', name[0], 'env')
    }
  }
  return scanVars(raw, echoing || printsArgument(verb, toks) || raw.includes('<<<'))
}

function isExistence(verb, toks) {
  const nameTest = /^\$\{[A-Za-z_]\w{0,128}:?\+[^}]{0,64}\}$/
  const forms = (t) => {
    if (t.length === 2 && /^-[fdes]$/.test(t[0])) return true
    if (t.length === 2 && /^-[nz]$/.test(t[0]) && nameTest.test(t[1])) return true
    return t.length === 2 && t[0] === '-v' && /^[A-Za-z_]\w{0,128}$/.test(t[1])
  }
  if (verb === 'test') return forms(toks.slice(1))
  if (verb === '[' && toks[toks.length - 1] === ']') return forms(toks.slice(1, -1))
  if (verb === '[[' && toks[toks.length - 1] === ']]') return forms(toks.slice(1, -1))
  if (verb === 'test-path') {
    let p = null
    for (let i = 1; i < toks.length; i++) {
      const l = toks[i].toLowerCase()
      if (l === '-path' || l === '-literalpath') {
        if (p !== null || i + 1 >= toks.length) return false
        p = toks[++i]
      } else if (l === '-pathtype') {
        if (!/^(leaf|container|any)$/i.test(toks[++i] || '')) return false
      } else if (l.startsWith('-') || p !== null) return false
      else p = toks[i]
    }
    return p !== null
  }
  return false
}

function gitNamesOnly(toks) {
  if (toks.slice(1).some((t) => GIT_REFUSED.test(t))) return false
  let i = 1
  while (i < toks.length && toks[i].startsWith('-')) i += toks[i] === '-C' || toks[i] === '-c' ? 2 : 1
  const sub = lower(toks[i])
  return GIT_NAMES_ONLY.has(sub) || (sub === 'rm' && toks.includes('--cached'))
}

function gitignoreWrite(verb, toks, raw) {
  if (!['echo', 'printf', 'add-content', 'set-content'].includes(verb) || guarded(raw) || raw.includes('$')) return false
  let target = null
  for (let i = 1; i < toks.length && target === null; i++) {
    const t = toks[i]
    if (t === '>>' || t === '>') target = toks[i + 1] ?? ''
    else if (t.startsWith('>>')) target = t.slice(2)
    else if (t.startsWith('>')) target = t.slice(1)
  }
  if (target === null && verb.endsWith('-content')) {
    const at = toks.findIndex((t) => ['-path', '-literalpath'].includes(t.toLowerCase()))
    target = at >= 0 ? toks[at + 1] ?? '' : toks.slice(1).find((t) => !t.startsWith('-')) ?? ''
  }
  return target !== null && normalise(target).split('/').pop() === '.gitignore'
}

const piecesOf = (tok) => tok.split(PIECE_SEP).filter((p) => p && p[0] !== '!')

// Command substitution, backtick, `<` and an escaped quote always count; parentheses count only outside quotes
// (PowerShell grouping), so a commit message such as "fix(scope): ..." keeps its exemption.
const guarded = (raw) => RAW_GUARD.test(raw) || /[()]/.test(raw.replace(/"[^"]*"|'[^']*'/g, ''))

const wildCache = new Map()
const MAX_WILD_PIECES = 200

// True when a glob piece can match a blocked base name. A glob too complex to compile counts as a match;
// any other compile error (a lone brace, say) is a literal to the shell, so it does not.
function wildMatches(seg) {
  let v = wildCache.get(seg)
  if (v === undefined && wildCache.size >= MAX_WILD_PIECES) return true
  if (v === undefined) {
    try {
      const re = compileGlob(seg, true)
      v = ALL_SAMPLES.some((s) => re.test(s.split('/').pop()))
    } catch (e) {
      v = e instanceof Error && e.message === 'glob too complex'
    }
    wildCache.set(seg, v)
  }
  return v
}

function wildHit(tok) {
  if (!/[*?[{]/.test(tok)) return null
  for (const piece of tok.split(WILD_SEP)) {
    if (!piece || piece[0] === '-' || !/[*?[{]/.test(piece)) continue
    const seg = piece.split(/[\\/]/).pop()
    if (seg && wildMatches(seg)) return hit('wildcard', 'glob that can match a blocked name', 'file')
  }
  return null
}

// A blocked name in one token: literally, with shell escapes (backslash, backtick) removed, or as a
// wildcard or brace form that can expand to one. `wild` is off for verbs that only print names.
function tokenHit(tok, wild = true) {
  if (PATHSPEC_EXCLUDE.test(tok)) return null
  const bare = tok.replace(/[`\\]/g, '')
  for (const form of bare === tok ? [tok] : [tok, bare]) {
    for (const p of piecesOf(form)) {
      const h = ruleFor(p)
      if (h) return h
    }
    const w = wild ? wildHit(form) : null
    if (w) return w
  }
  return null
}

function filePieces(toks, wild = true) {
  for (const tok of toks) {
    const h = tokenHit(tok, wild)
    if (h) return h
  }
  return null
}

function fileManagement(verb, toks, raw) {
  if (guarded(raw)) return false
  if (DELETE_VERBS.has(verb)) return true
  if (!COPY_VERBS.has(verb)) return false
  const operands = toks.slice(1).filter((t) => !t.startsWith('-'))
  return !operands.slice(0, -1).some((s) => tokenHit(s))
}

// Drops a leading group opener or a `command`/`builtin`/`exec` prefix so the real verb is read.
// A `case` header and a `pattern)` label hold glob text that is not an argument, so they are cut away.
// `label` is true only inside a case statement (after a `case ... in` header of an earlier segment, before `esac`)
// or right after `;;`; anywhere else a leading `word)` closes a group and `word` stays the command.
function effective(toks, label = false) {
  let t = toks
  if (t.length && verbOf(t[0]) === 'case') {
    const k = t.findIndex((x, n) => n > 1 && x.endsWith(')'))
    t = k < 0 ? [] : t.slice(k + 1)
  }
  if (label && t.length && /^[^(]*\)$/.test(t[0]) && t[0][0] !== '$') t = t.slice(1)
  while (t.length > 1 && (/^[({]+$/.test(t[0]) || (WRAPPERS.has(verbOf(t[0])) && !t[1].startsWith('-')))) t = t.slice(1)
  return t
}

// The command string a shell wrapper runs: `bash -c`, `cmd /c`, `pwsh -Command`.
function innerCommand(verb, toks) {
  const at = (re) => toks.findIndex((t, k) => k > 0 && re.test(t))
  let i = -1
  let whole = false
  if (POSIX_SHELLS.has(verb)) i = at(/^-[A-Za-z]*c[A-Za-z]*$/)
  else if (verb === 'cmd') {
    // cmd takes the rest of the switch token as the start of the command: `/cset`, `/c"set"`, `//cset`.
    i = at(/^\/{1,2}[ck]/i)
    if (i < 0) return null
    const text = [toks[i].replace(/^\/{1,2}[ck]/i, ''), ...toks.slice(i + 1)].filter((t) => t !== '').join(' ')
    return text === '' ? null : text
  } else if (PS_SHELLS.has(verb)) {
    i = at(/^-c(?:o(?:m(?:m(?:a(?:nd?)?)?)?)?)?$/i)
    whole = true
  }
  if (i < 0) return null
  let j = i + 1
  if (!whole) while (j < toks.length && toks[j].startsWith('-')) j++
  if (j >= toks.length) return null
  return whole ? toks.slice(j).join(' ') : toks[j]
}

const MAX_SUBSTITUTIONS = 256

// Index of the `)` that closes the group opened just before `from`, or raw.length. A parenthesis inside '...' or
// "..." (a nested `$( )` inside double quotes counts again) or after a backslash (escaping reading) does not count.
// Iterative on purpose: a hundred thousand nested openers must not blow the stack.
function closeParen(raw, from, esc) {
  const stack = ['p']
  let j = from
  while (j < raw.length) {
    const c = raw[j]
    const top = stack[stack.length - 1]
    if (esc && c === '\\') {
      j += 2
      continue
    }
    if (top === 'd') {
      if (c === '"') stack.pop()
      else if (c === '$' && raw[j + 1] === '(') {
        stack.push('p')
        j++
      }
    } else if (esc && c === '$' && raw[j + 1] === "'" && ansiEnd(raw, j + 2) >= 0) j = ansiEnd(raw, j + 2)
    else if (c === "'") {
      const k = raw.indexOf("'", j + 1)
      if (k >= 0) j = k
    } else if (c === '"') stack.push('d')
    else if (c === '(') stack.push('p')
    else if (c === ')') {
      stack.pop()
      if (!stack.length) return j
    }
    j++
  }
  return raw.length
}

// The bodies of `$( )`, backtick pairs, `<( )` and `>( )` in a segment, outside single quotes (an apostrophe inside double
// quotes is literal). Nested ones stay inside their outer body and are found when that body is checked.
function substitutionBodies(raw, esc) {
  const bodies = []
  let inDouble = false
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i]
    if (esc && c === '\\') i++
    else if (esc && !inDouble && c === '$' && raw[i + 1] === "'" && ansiEnd(raw, i + 2) >= 0) i = ansiEnd(raw, i + 2)
    else if (c === '"') inDouble = !inDouble
    else if (c === "'" && !inDouble) {
      const j = raw.indexOf("'", i + 1)
      if (j >= 0) i = j
    } else if (c === '`') {
      const j = raw.indexOf('`', i + 1)
      if (j >= 0) {
        bodies.push(raw.slice(i + 1, j))
        i = j
      }
    } else if ((c === '$' || c === '<' || c === '>') && raw[i + 1] === '(') {
      const close = closeParen(raw, i + 2, esc)
      bodies.push(raw.slice(i + 2, close))
      i = close
    }
    if (bodies.length > MAX_SUBSTITUTIONS) break
  }
  return bodies
}

function substitutionHit(raw, depth) {
  if (!/\$\(|[<>]\(|`/.test(raw)) return null
  const bodies = substitutionBodies(raw, false)
  if (raw.includes('\\')) bodies.push(...substitutionBodies(raw, true))
  if (!bodies.length) return null
  if (bodies.length > MAX_SUBSTITUTIONS || depth >= MAX_SHELL_DEPTH) return hit('nested-shell', 'nested shell command', 'shell')
  for (const body of bodies) {
    const h = decideShell(body, depth + 1)
    if (h) return h
  }
  return null
}

function checkSegment({ raw, toks: rawToks }, depth, inCmd = false, label = false) {
  const sub = substitutionHit(raw, depth)
  if (sub) return sub
  const toks = effective(rawToks, label)
  for (const t of rawToks.slice(0, rawToks.length - toks.length)) {
    const h = tokenHit(t, false)
    if (h) return h
  }
  // A leading `word)` dropped as a case label is still read as a command for the environment checks: the label
  // test can be spoofed (a case header after a comment, in a heredoc line, behind an escaped `;`), and `(true; env)` closes a group.
  if (label && toks.length < rawToks.length && /^[^(]*\)$/.test(rawToks[0]) && rawToks[0][0] !== '$') {
    const word = [rawToks[0].slice(0, -1), ...rawToks.slice(1)]
    for (const verb of verbsOf(word[0])) {
      const h = envChecks(verb, word, raw)
      if (h) return h
    }
  }
  if (!toks.length) return null
  for (const verb of verbsOf(toks[0])) {
    const h = checkVerb(verb, toks, raw, depth, inCmd)
    if (h) return h
  }
  return null
}

// The environment checks of one verb: a dump, a read of one variable, environment access in code.
function envChecks(verb, toks, raw) {
  if (envDump(verb, toks) || (verb === 'dotnet' && lower(toks[1]) === 'user-secrets' && lower(toks[2]) === 'list')) {
    return hit('env-dump', verb, 'env')
  }
  return envRead(verb, toks, raw) || envCode(raw)
}

// One reading of the verb. A null is a pass for this reading only; the caller still runs the other reading.
function checkVerb(verb, toks, raw, depth, inCmd) {
  const gitGrep = verb === 'git' && lower(toks[1]) === 'grep'

  const inner = innerCommand(verb, toks)
  if (inner !== null) {
    if (depth >= MAX_SHELL_DEPTH) return hit('nested-shell', 'nested shell command', 'shell')
    const h = decideShell(inner, depth + 1, verb === 'cmd')
    if (h) return h
  }

  // In cmd, `set NAME` lists every variable starting with NAME.
  if (inCmd && verb === 'set' && toks.slice(1).some((a) => !a.includes('=') && !/^\/[A-Za-z]$/.test(a))) return hit('env-read', 'set', 'env')

  if (SEARCH_VERBS.has(verb) || gitGrep) {
    const rest = stripPattern(toks.slice(gitGrep ? 2 : 1), verb)
    const text = rest.join(' ')
    return envCode(text) || envRead('', [], text, true) || filePieces(rest)
  }

  const found = envChecks(verb, toks, raw)
  if (found) return found

  const exempt = !guarded(raw)
  if (exempt && isExistence(verb, toks)) return null
  if (verb === 'git' && !RAW_GUARD.test(raw) && gitNamesOnly(toks)) return null
  if (fileManagement(verb, toks, raw)) return null
  if (gitignoreWrite(verb, toks, raw)) return null
  const namesOnly = !guarded(raw) && (NAMES_ONLY_VERBS.has(verb) || (verb === 'find' && !toks.some((t) => /^-(exec|execdir|ok|okdir)$/.test(t))))
  return filePieces(toks, !namesOnly)
}

// Characters handed to the segment scanner across every reading and nesting level of one call; past the budget
// the call is blocked, so a model-written command cannot push the hook past its timeout (which fails open).
const MAX_WORK = 600000
let work = 0

// The characters after which `#` opens a comment; HIDES lists the same ones.
const BEFORE_COMMENT = /[\s;&|()<>]/

// The command without its comments, or null when none holds a quote. The segment scanner has no comments: a quote in one
// opens a span that hides the lines after it (`git status # it's` and then a read).
function withoutComments(cmd) {
  if (!cmd.includes('#')) return null
  let out = ''
  let i = 0
  let cut = false
  // A quote that never closes is an ordinary character here, so it cannot swallow the lines after it; the flags keep
  // the search for its end from running again.
  let openAnsi = false
  let openSingle = false
  let openDouble = false
  while (i < cmd.length) {
    const c = cmd[i]
    let j = i + 1
    if (c === '\\') j = i + 2
    else if (c === '$' && cmd[i + 1] === "'" && !openAnsi) {
      const end = ansiEnd(cmd, i + 2)
      if (end < 0) openAnsi = true
      else j = end + 1
    } else if (c === "'" && !openSingle) {
      const end = cmd.indexOf("'", i + 1)
      if (end < 0) openSingle = true
      else j = end + 1
    } else if (c === '"' && !openDouble) {
      let end = i + 1
      while (end < cmd.length && cmd[end] !== '"') end += cmd[end] === '\\' ? 2 : 1
      if (end >= cmd.length) openDouble = true
      else j = end + 1
    } else if (c === '#' && (i === 0 || BEFORE_COMMENT.test(cmd[i - 1]))) {
      const end = cmd.indexOf('\n', i)
      j = end < 0 ? cmd.length : end
      if (/['"]/.test(cmd.slice(i, j))) cut = true
      i = j
      continue
    }
    out += cmd.slice(i, j)
    i = j
  }
  return cut ? out : null
}

function decideShell(cmd, depth = 0, inCmd = false, stripped = false) {
  work += cmd.length
  if (work > MAX_WORK) return hit('too-large', 'command too large to check', 'shell')
  const bare = stripped ? null : withoutComments(cmd)
  if (bare !== null) {
    const h = decideShell(bare, depth, inCmd, true)
    if (h) return h
  }
  const readings = ['']
  if (/\\["';|&\n\r]/.test(cmd)) readings.push('bash')
  if (/`["';|&\n\r]/.test(cmd)) readings.push('ps')
  work += cmd.length * readings.length
  if (work > MAX_WORK) return hit('too-large', 'command too large to check', 'shell')
  for (const mode of readings) {
    let cases = 0
    for (const seg of segmentsOf(cmd, mode)) {
      const label = cases > 0 || (seg.start > 1 && cmd[seg.start - 1] === ';' && cmd[seg.start - 2] === ';')
      const h = checkSegment(seg, depth, inCmd, label)
      if (h) return h
      const first = verbOf(seg.toks[0] ?? '')
      if (first === 'case' && seg.toks.includes('in')) cases++
      else if (first === 'esac' && cases > 0) cases--
    }
  }
  return null
}

// ---- second look at a blocked Bash call ----
// These run only on a call the checks above refuse, so they can let one through and never add a block. They recognise
// a few plain forms and keep the block on any doubt: extend a list here only with a form that cannot be read two ways.

// Commands that handle names and print no file content. A filter counts only when it has no file operand.
const NAME_WORDS = new Set(['done', 'fi', 'read', 'true', 'false', ':', 'cd', 'echo', 'printf', 'test', '['])
const NAME_FILTERS = new Set(['sort', 'uniq', 'wc', 'head', 'tail'])
const KEYWORDS = new Set(['do', 'then', 'else', 'elif', 'if', 'while', '!'])
const GIT_NAME_LISTS = new Set(['ls-files', 'check-ignore', 'status'])
// Shell text that can hide a command from the segment scanner: substitutions of any kind, escapes, a carriage return,
// and comments (a quote in one hides the lines after it).
const HIDES = /[`\\\r]|\$\(|\$'|[<>]\(|(^|[\s;&|()<>])#/
// Nothing in single quotes is read by the shell, so their text is emptied first. That pairing of quotes holds because
// any escape left outside them, inside double quotes too, is refused. A substitution is refused in single quotes as
// well, and so is `${name@P}`: `test -v 'a[$( )]'` and that expansion evaluate their text a second time.
const ambiguous = (text) => /\$\(|`|\$\{[^}]*@[A-Za-z]/.test(text) || HIDES.test(text.replace(/'[^']*'|"[^"]*"/g, (q) => (q[0] === "'" ? "'q'" : q)))
const unquoted = (raw) => raw.trim().replace(/'[^']*'|"[^"]*"/g, 'q')

// True when every command of the call only lists, tests or prints names (`P=(<pathspecs>); git ls-files -- "${P[@]}"`,
// `for f in <names>; do git check-ignore -q -- "$f"; done`): a blocked name in it cannot bring a value back.
function handlesNamesOnly(cmd) {
  if (ambiguous(cmd) || cmd.includes('<') || !/\bgit\b/.test(cmd)) return false
  let inArray = false
  for (const seg of segmentsOf(cmd, '')) {
    // An array may span lines. Nothing may follow its closing parenthesis: `P=(x) cat .env` runs `cat`. The
    // parentheses of a quoted pathspec are not the array's, so quoted text is taken out first.
    const open = unquoted(seg.raw)
    if (inArray || /^[A-Za-z_]\w*=\(/.test(open)) {
      const items = inArray ? open : open.slice(open.indexOf('(') + 1)
      const close = items.indexOf(')')
      if (/['"(]/.test(items) || (close >= 0 && close !== items.length - 1)) return false
      inArray = close < 0
      continue
    }
    if (/['"()]/.test(open)) return false
    let toks = seg.toks
    while (toks.length && KEYWORDS.has(toks[0])) toks = toks.slice(1)
    if (!toks.length) continue
    if (toks.length === 1 && /^[A-Za-z_]\w*=/.test(toks[0])) continue
    const verb = toks[0]
    if (envChecks(verb, toks, seg.raw) || evaluatesName(verb, toks)) return false
    if (verb === 'git') {
      let i = 1
      while (i < toks.length && toks[i].startsWith('-')) i += toks[i] === '-C' ? 2 : 1
      if (!GIT_NAME_LISTS.has(toks[i]) || !gitNamesOnly(toks)) return false
    } else if (NAME_FILTERS.has(verb)) {
      if (!dropRedirs(toks.slice(1)).every((t) => /^-?[\w-]*$/.test(t) && (t.startsWith('-') || /^\d+$/.test(t)))) return false
    } else if (verb === 'set') {
      if (toks.slice(1).join(' ') !== '-f' && toks.slice(1).join(' ') !== '+f') return false
    } else if (verb === 'for') {
      if (!/^[A-Za-z_]\w*$/.test(toks[1] ?? '') || toks[2] !== 'in') return false
    } else if (!NAME_WORDS.has(verb)) return false
  }
  return !inArray
}

// True when shell text ends outside every quote, comment and escape, so what follows is read as a new command.
function endsNeutral(text) {
  let i = 0
  while (i < text.length) {
    const c = text[i]
    if (c === '\\') {
      if (i + 1 >= text.length) return false
      i += 2
      continue
    }
    if (c === "'") {
      const j = text.indexOf("'", i + 1)
      if (j < 0) return false
      i = j
    } else if (c === '"') {
      let j = i + 1
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1
      if (j >= text.length) return false
      i = j
    } else if (c === '#' && (i === 0 || BEFORE_COMMENT.test(text[i - 1]))) {
      const j = text.indexOf('\n', i)
      if (j < 0) return false
      i = j
    }
    i++
  }
  return true
}

const HEREDOC = /(?:^|&&|;)\s*(cat|python3?|py|node)((?:\s[^|;&<`()]*)?)<<(-?)\s*(?:'(\w+)'|"(\w+)"|(\w+))([^|<`()]*)$/
const CODE_RUNNERS = new Set(['node', 'python', 'python3', 'py'])
const PLAIN_VERBS = new Set(['cat', 'echo', 'printf', 'ls', 'mkdir', 'cd', 'pwd', 'date', 'true', 'test', '[', 'wc', 'head', 'tail', 'sort', 'uniq', 'cut', 'grep'])
const PLAIN_GIT = new Set(['add', 'status', 'diff', 'log', 'ls-files', 'rev-parse', 'check-ignore'])
const CODE_FILE = /\.(mjs|cjs|js|ts|tsx|jsx|vue|py|rb|php|cs|sql|json|ya?ml|toml|xml|md|txt|csv|html|css|scss|patch|diff)$/i

// Builtins that evaluate a subscript in a variable name they are given (`test -v 'a[...]'`, `printf -v`, `read 'a[...]'`).
function evaluatesName(verb, toks) {
  if (['test', '[', 'printf'].includes(verb)) return toks.slice(1).some((t) => t.startsWith('-v'))
  return verb === 'read' && toks.slice(1).some((t) => !/^(-[a-zA-Z]+|[A-Za-z_]\w*)$/.test(t))
}

// What the commands around the heredocs can do with a file: 'plain' cannot run one, 'code' runs a script with an
// interpreter, null is anything else.
function surroundings(rest) {
  // The opener itself (`<<'EOF'`) is known by now; no other input redirection is.
  const text = rest.replace(/<<-?\s*(?:'\w+'|"\w+"|\w+)/g, '')
  if (ambiguous(text) || unquoted(text).includes('<') || !endsNeutral(text)) return null
  let kind = 'plain'
  for (const seg of segmentsOf(text, '')) {
    const toks = seg.toks
    if (!toks.length || (toks.length === 1 && /^[A-Za-z_]\w*=/.test(toks[0]))) continue
    if (/[(){}]/.test(unquoted(seg.raw).replace(/\$\{\w+\}/g, ''))) return null
    const verb = toks[0]
    if (CODE_RUNNERS.has(verb)) {
      // Source given on the command line can start anything, a shell on the file included.
      if (toks.slice(1).some((t) => /^(-[a-zA-Z]*[cemprx].*|--(eval|print|import|require|loader).*)$/.test(t))) return null
      kind = 'code'
    } else if (verb === 'git') {
      const at = toks[1] === '-C' ? 3 : 1
      if (!PLAIN_GIT.has(toks[at]) || toks.some((t) => t.startsWith('--ext') || t.startsWith('--textconv'))) return null
      // Git can run a hook or a configured command the call has just written, wherever a variable or a `cd` put it.
      kind = 'code'
    } else if (!PLAIN_VERBS.has(verb) || evaluatesName(verb, toks)) return null
  }
  return kind
}

// The call without the heredoc bodies that no shell executes. A body written to a file is text the model wrote, as with
// the Write tool; one that an interpreter runs in the same call is returned in `code` for its own check. An unquoted
// delimiter counts only when the body has nothing to expand. The first heredoc of any other kind stops the walk, since
// the lines after it can no longer be told from commands.
function dropHeredocs(cmd) {
  if (cmd.includes('\r')) return null
  const lines = cmd.split('\n')
  const kept = []
  const bodies = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    kept.push(line)
    if (!line.includes('<<')) continue
    const m = HEREDOC.exec(line)
    const word = m && (m[4] || m[5] || m[6])
    const end = m ? lines.findIndex((l, k) => k > i && (m[3] ? l.replace(/^\t+/, '') : l) === word) : -1
    if (end < 0 || bodies.length >= 32 || /[#\\]/.test(m[2] + m[7])) return null
    // The opener must be a command of its own (neutral before it), outside quotes, on a line that closes its own.
    const before = kept.slice(0, -1).join('\n')
    if (![line.slice(0, m.index), line.slice(0, line.indexOf('<<')), line].every((l) => endsNeutral(`${before}\n${l}`))) return null
    const body = lines.slice(i + 1, end).join('\n')
    if (m[6] && /[$`]/.test(body)) return null
    let target = null
    if (m[1] === 'cat') {
      const redirs = `${m[2]} ${m[7].split(/&&|;/)[0]}`.match(/>>?\s*(?:"[^"]*"|'[^']*'|[^\s;&>]+)/g) || []
      target = redirs.length === 1 ? redirs[0].replace(/^>>?\s*/, '').replace(/^["']|["']$/g, '') : ''
      if (!target || /^(&|\/dev\/|\/proc\/)/.test(target)) return null
    }
    bodies.push({ body, target })
    i = end
  }
  if (!bodies.length) return null
  const rest = kept.join('\n')
  const kind = surroundings(rest)
  if (!kind) return null
  const code = []
  for (const { body, target } of bodies) {
    const base = target === null ? '' : target.split(/[\\/]/).pop()
    // Git runs commands named in its own files, so a call that writes one keeps the block.
    if (target !== null && (/(^|[\\/])\.git/i.test(target) || /^(config|attributes)/i.test(base))) return null
    if (target !== null && (!base || base.includes('$'))) return null
    // The file is used again in the same call: only source or text an interpreter or a reader takes.
    if (target !== null && rest.split(base).length > 2 && !CODE_FILE.test(base)) return null
    if (target === null || kind === 'code') code.push(body)
  }
  return { rest, code }
}

// Source text an interpreter runs: a blocked name or an environment access counts as in a command, a wildcard only when
// it spells part of a name (`.env*`, `*.json`), because in code a bare `.*` or `[^"]*` is a regular expression. Source
// that expands globs or starts processes gets the full wildcard check. A bare `exec(` is left out: in JavaScript it is
// the regular expression method, and the one that starts a process comes with `child_process`.
const EXPANDS = /\b(r?glob\w*|iglob|fnmatch|subprocess|system|popen\w*|exec(Sync|File\w*|[vl]\w*)|spawn\w*|child_process)\b/i
function codeHit(body) {
  const expands = EXPANDS.test(body)
  const env = envCode(body)
  if (env) return env
  for (const tok of body.split(/\s+/)) {
    const bare = tok.replace(/[`\\]/g, '')
    for (const form of bare === tok ? [tok] : [tok, bare]) {
      for (const p of piecesOf(form)) {
        const h = ruleFor(p)
        if (h) return h
      }
      const w = expands ? wildHit(form) : null
      if (w) return w
      for (const piece of form.split(WILD_SEP)) {
        const seg = piece.split(/[\\/]/).pop()
        if (/[*?]/.test(seg) && /[a-z]{3}/i.test(seg) && wildMatches(seg)) return hit('wildcard', 'glob that can match a blocked name', 'file')
      }
    }
  }
  return null
}

function decideBash(cmd) {
  const h = decideShell(cmd)
  if (!h || h.rule === 'too-large') return h
  if (handlesNamesOnly(cmd)) return null
  const split = dropHeredocs(cmd)
  if (!split) return h
  for (const body of split.code) {
    const c = codeHit(body)
    if (c) return c
  }
  const again = decideShell(split.rest)
  return again && !handlesNamesOnly(split.rest) ? again : null
}

// ---- per-tool dispatch ----

function isFile(p, cwd) {
  try {
    return fs.statSync(path.resolve(cwd, p)).isFile()
  } catch {
    return false
  }
}

function decideGrep(ti, cwd) {
  const mode = typeof ti.output_mode === 'string' ? ti.output_mode : 'files_with_matches'
  if (mode !== 'content') return null
  const p = typeof ti.path === 'string' ? ti.path : ''
  if (p) {
    const h = pathHit(p, cwd)
    if (h) return h
    if (isFile(p, cwd)) return null
  }
  const glob = typeof ti.glob === 'string' ? ti.glob : ''
  const type = typeof ti.type === 'string' ? ti.type : ''
  return reachable(glob, type) ? hit('grep-content', 'directory-wide content search', 'grep') : null
}

function allStrings(v, out = [], depth = 0) {
  if (typeof v === 'string') out.push(v)
  else if (depth < 4 && v && typeof v === 'object') for (const x of Object.values(v)) allStrings(x, out, depth + 1)
  return out
}

function decide(input) {
  const tool = typeof input?.tool_name === 'string' ? input.tool_name : ''
  const ti = input?.tool_input && typeof input.tool_input === 'object' ? input.tool_input : {}
  const cwd = typeof input?.cwd === 'string' && input.cwd ? input.cwd : process.cwd()
  switch (tool) {
    case 'Read':
      return typeof ti.file_path === 'string' ? pathHit(ti.file_path, cwd) : null
    case 'Grep':
      return decideGrep(ti, cwd)
    case 'Bash':
      return typeof ti.command === 'string' ? decideBash(ti.command) : null
    case 'PowerShell':
      return decideShell(allStrings(ti).join('\n'))
    default:
      return null
  }
}

function reasonFor(tool, h) {
  let hint = 'Check presence with Glob or "test -f <path>".'
  if (h.kind === 'grep') hint = `Use output_mode "files_with_matches" or "count", or add glob "${EXCLUSION_GLOB}".`
  else if (h.kind === 'env') hint = 'Check one variable with [ -n "${NAME:+x}" ] && echo yes || echo no, or Test-Path Env:NAME.'
  const shown = KNOWN_TOOLS.has(tool) ? tool : 'tool'
  return `KAIROS secrets guard blocked this ${shown} call: ${h.rule} (${h.name}). Secret values must not reach the conversation. ${hint} Rule: skills/secrets-access. If you need the value, ask the person.`
}

function denyJson(reason) {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } })
}

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8')
  } catch {
    return ''
  }
}

try {
  if (process.argv.includes('--print-skill-block')) process.stdout.write(`${skillBlock()}\n`)
  else {
    const input = JSON.parse(readStdin())
    const h = decide(input)
    if (h) process.stdout.write(denyJson(reasonFor(input.tool_name, h)))
  }
} catch {
  if (matched) process.stdout.write(denyJson('KAIROS secrets guard failed after matching a blocked pattern; blocked to be safe.'))
}
process.exitCode = 0
