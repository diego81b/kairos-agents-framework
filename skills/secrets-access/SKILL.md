---
description: The rule every KAIROS agent follows about secrets. Never read, print or search a credential file or an environment value, which names are blocked, which existence checks and names-only searches are allowed, what to do when a value reaches the conversation, what the Claude Code hook enforces, and what it cannot catch. Read by all 22 agents through one link line in each body.
---

# Secrets Access

Shared reference for every agent in `agents/` and `agents/team/`. The agent body carries one sentence and a link to this file; the detail lives here once.

## 1. The rule

Never read, print or search a credential file or an environment variable. A value that reaches the conversation reaches the model provider, and the only fix is rotating it.

- **Glob is allowed** on any path (names only, no content).
- **An existence check is allowed** only in the forms of section 3: the answer is present or absent, never a value.
- **Never put a value** in an artifact, a ledger row, a log line, a commit message, a tracker comment or a question to the person. Name the file or variable and the rule it falls under, nothing more.
- **The written rule is the main control.** The hook in section 6 is extra protection: it is a heuristic filter on the call the model writes, not a boundary that holds against someone trying to get past it (section 8).

## 2. Blocked names

The source of truth is the `RULES` block of `scripts/secrets-guard.mjs`. The block below is generated from it by `node scripts/secrets-guard.mjs --print-skill-block`; it is never edited by hand, and a diff against that command's output must be empty.

Names are matched on the base name, lower-cased, with `\` read as `/`. A base name ending in `.example`, `.sample` or `.template` is allowed. `settings.json` is blocked except under `.claude/` and `.vscode/`. `/proc/<pid>/environ` is blocked as well. For Read and the Grep `path` the hook also resolves a symlink and the OS-canonical name (a Windows 8.3 short name such as `APPSET~1.JSO` reads as its long name), and blocks a base name that contains `:` or ends in a dot or a space (`.env::$DATA`, `.env.`). That resolution covers Read and the Grep path only: a symlink read through Bash or PowerShell is a limit (section 8).

```
<!-- generated:secrets-guard -->
names: .env, .env.*, .env-*, .env_*, appsettings.json, appsettings.*.json, web.config, launchsettings.json, *.runsettings, *.pubxml, .npmrc, secrets.json, secrets.yaml, secrets.yml, secrets.toml, secrets.env, settings.json, .netrc, _netrc, .git-credentials, .pgpass, .envrc, local.settings.json, web.*.config, *.pubxml.user, *.pem, *.pfx, id_rsa, id_ed25519, id_ecdsa, *.key, *.p12, .mcp.json, .claude.json, .claude/settings.local.json, .pypirc, .docker/config.json, .kube/config, *.tfvars, .aws/credentials, /proc/<pid>/environ
tracked pathspec: ':(glob,icase)**/.env' ':(glob,icase)**/.env.*' ':(glob,icase)**/.env-*' ':(glob,icase)**/.env_*' ':(glob,icase)**/appsettings.json' ':(glob,icase)**/appsettings.*.json' ':(glob,icase)**/web.config' ':(glob,icase)**/launchsettings.json' ':(glob,icase)**/*.runsettings' ':(glob,icase)**/*.pubxml' ':(glob,icase)**/.npmrc' ':(glob,icase)**/secrets.json' ':(glob,icase)**/secrets.yaml' ':(glob,icase)**/secrets.yml' ':(glob,icase)**/secrets.toml' ':(glob,icase)**/secrets.env' ':(glob,icase)**/settings.json' ':(glob,icase)**/.netrc' ':(glob,icase)**/_netrc' ':(glob,icase)**/.git-credentials' ':(glob,icase)**/.pgpass' ':(glob,icase)**/.envrc' ':(glob,icase)**/local.settings.json' ':(glob,icase)**/web.*.config' ':(glob,icase)**/*.pubxml.user' ':(glob,icase)**/*.pem' ':(glob,icase)**/*.pfx' ':(glob,icase)**/id_rsa' ':(glob,icase)**/id_ed25519' ':(glob,icase)**/id_ecdsa' ':(glob,icase)**/*.key' ':(glob,icase)**/*.p12' ':(glob,icase)**/.mcp.json' ':(glob,icase)**/.claude.json' ':(glob,icase)**/.claude/settings.local.json' ':(glob,icase)**/.pypirc' ':(glob,icase)**/.docker/config.json' ':(glob,icase)**/.kube/config' ':(glob,icase)**/*.tfvars' ':(glob,icase)**/.aws/credentials' ':(exclude,glob,icase)**/*.example' ':(exclude,glob,icase)**/*.sample' ':(exclude,glob,icase)**/*.template'
diff pathspec: ':(exclude,glob,icase)**/.env' ':(exclude,glob,icase)**/.env.*' ':(exclude,glob,icase)**/.env-*' ':(exclude,glob,icase)**/.env_*' ':(exclude,glob,icase)**/appsettings.json' ':(exclude,glob,icase)**/appsettings.*.json' ':(exclude,glob,icase)**/web.config' ':(exclude,glob,icase)**/launchsettings.json' ':(exclude,glob,icase)**/*.runsettings' ':(exclude,glob,icase)**/*.pubxml' ':(exclude,glob,icase)**/.npmrc' ':(exclude,glob,icase)**/secrets.json' ':(exclude,glob,icase)**/secrets.yaml' ':(exclude,glob,icase)**/secrets.yml' ':(exclude,glob,icase)**/secrets.toml' ':(exclude,glob,icase)**/secrets.env' ':(exclude,glob,icase)**/settings.json' ':(exclude,glob,icase)**/.netrc' ':(exclude,glob,icase)**/_netrc' ':(exclude,glob,icase)**/.git-credentials' ':(exclude,glob,icase)**/.pgpass' ':(exclude,glob,icase)**/.envrc' ':(exclude,glob,icase)**/local.settings.json' ':(exclude,glob,icase)**/web.*.config' ':(exclude,glob,icase)**/*.pubxml.user' ':(exclude,glob,icase)**/*.pem' ':(exclude,glob,icase)**/*.pfx' ':(exclude,glob,icase)**/id_rsa' ':(exclude,glob,icase)**/id_ed25519' ':(exclude,glob,icase)**/id_ecdsa' ':(exclude,glob,icase)**/*.key' ':(exclude,glob,icase)**/*.p12' ':(exclude,glob,icase)**/.mcp.json' ':(exclude,glob,icase)**/.claude.json' ':(exclude,glob,icase)**/.claude/settings.local.json' ':(exclude,glob,icase)**/.pypirc' ':(exclude,glob,icase)**/.docker/config.json' ':(exclude,glob,icase)**/.kube/config' ':(exclude,glob,icase)**/*.tfvars' ':(exclude,glob,icase)**/.aws/credentials'
grep exclusion glob: !**/{.[eE][nN][vV],.[eE][nN][vV].*,.[eE][nN][vV]-*,.[eE][nN][vV]_*,[aA][pP][pP][sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],[aA][pP][pP][sS][eE][tT][tT][iI][nN][gG][sS].*.[jJ][sS][oO][nN],[wW][eE][bB].[cC][oO][nN][fF][iI][gG],[lL][aA][uU][nN][cC][hH][sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],*.[rR][uU][nN][sS][eE][tT][tT][iI][nN][gG][sS],*.[pP][uU][bB][xX][mM][lL],.[nN][pP][mM][rR][cC],[sS][eE][cC][rR][eE][tT][sS].[jJ][sS][oO][nN],[sS][eE][cC][rR][eE][tT][sS].[yY][aA][mM][lL],[sS][eE][cC][rR][eE][tT][sS].[yY][mM][lL],[sS][eE][cC][rR][eE][tT][sS].[tT][oO][mM][lL],[sS][eE][cC][rR][eE][tT][sS].[eE][nN][vV],[sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],.[nN][eE][tT][rR][cC],_[nN][eE][tT][rR][cC],.[gG][iI][tT]-[cC][rR][eE][dD][eE][nN][tT][iI][aA][lL][sS],.[pP][gG][pP][aA][sS][sS],.[eE][nN][vV][rR][cC],[lL][oO][cC][aA][lL].[sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],[wW][eE][bB].*.[cC][oO][nN][fF][iI][gG],*.[pP][uU][bB][xX][mM][lL].[uU][sS][eE][rR],*.[pP][eE][mM],*.[pP][fF][xX],[iI][dD]_[rR][sS][aA],[iI][dD]_[eE][dD]25519,[iI][dD]_[eE][cC][dD][sS][aA],*.[kK][eE][yY],*.[pP]12,.[mM][cC][pP].[jJ][sS][oO][nN],.[cC][lL][aA][uU][dD][eE].[jJ][sS][oO][nN],.[pP][yY][pP][iI][rR][cC],*.[tT][fF][vV][aA][rR][sS]} !**/.[cC][lL][aA][uU][dD][eE]/[sS][eE][tT][tT][iI][nN][gG][sS].[lL][oO][cC][aA][lL].[jJ][sS][oO][nN] !**/.[dD][oO][cC][kK][eE][rR]/[cC][oO][nN][fF][iI][gG].[jJ][sS][oO][nN] !**/.[kK][uU][bB][eE]/[cC][oO][nN][fF][iI][gG] !**/.[aA][wW][sS]/[cC][rR][eE][dD][eE][nN][tT][iI][aA][lL][sS]
<!-- /generated -->
```

- `names:` every blocked name; `*` is any run of characters.
- `tracked pathspec:` for `git ls-files`, to list tracked files or untracked files that are not ignored. It already skips the `.example`, `.sample` and `.template` variants.
- `diff pathspec:` appended to `git diff <range> -- .` it hides every blocked name from a diff.
- `grep exclusion glob:` passed as the Grep `glob` argument it keeps a content search off every blocked name. The per-letter classes are deliberate: Grep applies an exclusion case-sensitively.

## 3. Allowed existence checks

Only these exact forms, and only when the segment holds no `$(`, backtick, `<`, escaped quote or parenthesis outside quotes (PowerShell grouping). The same condition applies to the names-only git commands, file management and the `.gitignore` write. Git also loses that exemption with `-c`, `--stdin`, `--error-unmatch`, and `commit` with `-F`, `--file` or `-t`:

- `test -f P`, `test -d P`, `test -e P`, `test -s P`, and the same inside `[ ... ]` or `[[ ... ]]`
- `Test-Path P`, `Test-Path -Path P` or `-LiteralPath P`, with an optional `-PathType Leaf|Container|Any`
- `Test-Path Env:NAME` or `Test-Path Env:\NAME`
- `[ -n "${NAME:+x}" ]`, `[ -z "${NAME:+x}" ]`, `test -n "${NAME:+x}"`
- `[[ -v NAME ]]`

Print only a fixed word, for example `test -f P && echo yes || echo no`. Glob answers the same question for files.

Reading a variable's value is never allowed: `echo $NAME`, `printenv NAME`, `$env:NAME` and the like are blocked for a name that looks sensitive (password, token, key, secret, connection string, credential, DSN, a pass or PAT name, a database, Redis, MongoDB, AMQP, Postgres or MySQL URL or URI). `printenv HOME`, `$env:USERPROFILE` and `set -e` are not secrets and pass. A sensitive-looking variable as the argument of a command that prints its argument or echoes it in an error (`cat`, `type`, `head`, `tail`, `less`, `more`, `stat`, `ls`, `echo`, `basename`, `dirname`, `realpath`, `readlink`, `expr`, `cd`, `file`, `wc`, `git commit -m`) is blocked as well, and so is one in the file operands of `grep`, `rg` and the other search commands; a command that only consumes it passes (`curl -H "Authorization: Bearer $NAME"`). A redirection is not an operand: `env >&2`, `env 2>&1 | head`, `printenv > /dev/stderr` and `printenv 2>/dev/null | grep -i token` list the whole environment and are blocked, while `printenv HOME 2>/dev/null` and `npm test > out.txt 2>&1` pass.

## 4. Searching

- Start with Grep `output_mode: files_with_matches` or `count`. Both return names or counts, never text, and pass even on a blocked file.
- A content search over a directory takes either the `grep exclusion glob` from section 2, or a `glob` whose last path segment selects no blocked name (`*.md`, `src/**/*.ts`; `src/**` and `tests/**/*.json` reach every file or every JSON file below the folder and are blocked), or a `type` from `ts`, `js`, `md`, `cs`, `py`. Every other `type`, `all` included, is blocked. An exclusion piece counts only when it has no `/` or starts with `**/`: `!/.env` and `!src/x` are anchored and exclude nothing. The pieces are read from the last to the first and the last piece that matches a name decides, as in ripgrep: `*.json` followed by the exclusion glob passes, the exclusion glob followed by `*` or `*.json` is blocked. A literal last segment that names a blocked file (`.env.production`, `appsettings.Development.json`, `.env.qa`) is blocked even when it is not one of the names the hook tests a wildcard against.
- Read a diff with `git diff <range> -- . <diff pathspec>`.
- To get the line numbers of a pattern in a file that is not blocked, use `rg -n -o -r '' -e '<pattern>' -- <file>`, or `grep -n -o -E '<pattern>' <file> | cut -d: -f1`. Both print the line number and no matched text.
- A blocked file is cited by name alone: no line, no quote.
- Checking whether a credential file is tracked: `git ls-files -- <tracked pathspec>` and `git ls-files --others --exclude-standard -- <tracked pathspec>`, then `git check-ignore --no-index -q -- <file>` for each. These print names only and pass the hook.

## 5. If a value reached the conversation

Tell the person at once. Name the file or the variable, never repeat the value, and say it must be rotated: rotating the value and removing it from tracked files (and from history, if it was committed) is the only real fix. That is the person's job: KAIROS neither rewrites history nor rotates anything.

## 6. The hook (Claude Code plugin only)

`hooks/hooks.json` registers `scripts/secrets-guard.mjs` as a PreToolUse command hook on `Read|Grep|Bash|PowerShell`, with `timeout: 10`. Each fact below is read from the Claude Code documentation (code.claude.com/docs/en/hooks, /plugins-reference, checked 2026-12-11). None has been confirmed by a live run yet: the status of each stays "documented, not confirmed here" until the person records a pass for the live check named in it.

| Fact | What the documentation says | Status |
|------|-----------------------------|--------|
| Discovery | `hooks/hooks.json` at the plugin root is found automatically when the plugin is enabled; `plugin.json` needs no `hooks` key | documented, not confirmed here (live check L1 pending) |
| Matcher | a list of exact tool names separated by `\|`; PowerShell is a tool of its own; Glob is not registered, because it returns names only | documented, not confirmed here (L1, L8 pending) |
| Block signal | exit 0 with `permissionDecision: "deny"` in the JSON on stdout; the script never exits 2, which becomes 1 under PowerShell and 1 does not block | documented, not confirmed here (L1 pending; the exact wording the model sees is recorded there) |
| Subagents | plugin hooks also run inside subagents, so one hook covers every KAIROS agent | documented, not confirmed here (L2 pending) |
| Shell and `node` | the command runs as `node "${CLAUDE_PLUGIN_ROOT}/scripts/secrets-guard.mjs"` in the host's default shell (Git Bash on Windows, PowerShell on Windows without Git Bash, `sh` elsewhere); no `shell` field is set | documented, not confirmed here (L5 pending) |

The PowerShell tool's `tool_input` field names are not documented, so the script scans every string value of a PowerShell call (L8 records the real names). A host that does not run plugin hooks on subagent calls falls back to the written rule alone.

- **It fails open.** If `node` is missing, the script crashes before any rule matched, or the call times out, the host lets the call through. The script blocks after a crash only when a rule had already matched. This is the chosen behaviour: blocking on every failure would stop every Read in every session when `node` is missing.
- **The plugin must be enabled** (`defaultEnabled: false`). The hook then applies to every Claude Code session in that project, KAIROS or not.
- A shell wrapper (`bash -c`, `sh -c`, `cmd /c`, `pwsh -Command`) and the body of a command substitution (`$( )`, backticks, `<( )`) have the string they run checked by the same rules, up to three levels deep; a deeper nest is blocked. The closing parenthesis of a substitution is the first one outside quotes and not escaped, so `echo "$(echo ')'; env)"` is checked as `echo ')'; env`. `cmd` takes the rest of its switch token as the start of the command (`cmd /cset`, `cmd /c"set"`, `cmd //cset`). Under `cmd`, `set NAME` lists variables and is blocked.
- The command string is read up to three ways, and any reading can block: backslash and backtick as ordinary characters (Windows paths), a backslash as an escape with `$'...'` as an ANSI-C span (bash), and a backtick as an escape so that a backtick-quote opens or closes no span (PowerShell). The extra readings run only when a backslash or a backtick sits next to a quote or an operator. The verb is also read with backslash, backtick and caret removed (`e\nv`, ``g`ci``, `s^et`). A `word)` at the start of a segment is dropped as a case label only inside a `case ... in` statement or right after `;;`; elsewhere it closes a group and `word` is the command. A dropped word is still checked as an environment dump or read, because the case test can be spoofed (a case header after a comment, in a heredoc line or behind an escaped `;`): `(true; env)` blocks.
- A block shows the model a message that starts `KAIROS secrets guard blocked this <Tool> call:`, names the rule and the matched base name or variable name only (never the command text), and says what to do instead.

## 7. Hosts without the hook

OpenCode, Kimi Code and Claude Code without the plugin have no hook: the rule in section 1 is the only control there. Add your own deny rules in the host's settings where it has them, and rotate a value that was exposed.

## 8. Limits

The hook is a heuristic. These calls get past it, so only the rule holds:

- a name built in pieces (`.` and `env` joined by the shell, a variable holding the name)
- `cp` to a neutral name, then a read of the copy
- `cd ~/.aws && cat credentials`: the name `credentials` is blocked only together with its `.aws` folder in the same piece
- `git diff`, `git log -p` or `git show <rev>` on a tracked secret file with no blocked name in the command: use the `diff pathspec`
- recursive content searches run in Bash or PowerShell (`grep -r`, `rg`, `Select-String -Recurse`) over a directory
- MCP file tools: the hook watches Read, Grep, Bash and PowerShell only
- a hardcoded secret inside a normal source file read during review
- the narrowing of the Grep rule: `files_with_matches` and `count` pass even on a blocked path, and a narrowing `glob` (judged on its last path segment) or a `type` from the safe list counts as an exclusion, because without them the names-only searches in section 4 could not run
- a symlink read through Bash or PowerShell: the symlink check of section 2 covers Read and the Grep path only
- shell expansion and indirection that hides the name or the value: `ls | xargs cat`, a name held in a variable, `eval`
- a Grep exclusion depends on how the host passes `glob` to ripgrep (split on whitespace and commas outside braces, case-sensitive); a host update could change that
- a wildcard is tested against a fixed list of common names (`.env.production`, `appsettings.Development.json`, `Web.Debug.config` and the like) and, for a Grep glob, against its literal last segment: a wildcard that can only match an uncommon name (`.env.q*` for `.env.qa`, `cat .e*.qa`) passes
- a runner, keyword or assignment in front of the verb (`timeout 5 env`, `time env`, `nice printenv`, `FOO=1 env`, `if true; then env; fi`, `! env`) and an ANSI-C spelling of a verb or a name (`$'e'nv`, `$'\x65nv'`, `cat $'.env'`): accepted at the review gate
- a PowerShell command written with typographic (curly) quotes, and an encoded one (`-EncodedCommand`), are not modelled; the reading of `cmd`'s caret and of `cmd /cset` is taken from its documentation and was not run

Eight false positives are known and accepted:

- a `git commit -m` whose message contains `process.env`, `os.environ`, `getenv(` or `GetEnvironmentVariable` is blocked, because the environment-access check runs on the whole segment
- a commit message written as a heredoc that names a blocked file is blocked, because each heredoc line is read as a command of its own
- a `gh issue comment` or `glab issue note` body that names a blocked file in quotes is blocked, because the body is one argument read like any other
- a glob that can match a blocked name (`cat *.json`, `git add *`, `--testPathPattern=src/**`) is blocked in every command except a listing or `echo` with no parenthesis grouping and no substitution (`echo (gc .env*)` is blocked); use Glob for the names or spell the files out
- a variable whose name looks sensitive, used as the argument of a reader, a listing, a search, `cd`, `basename` or a commit message (`cat "$SECRET_DIR/x"`, `ls "$TOKENIZER_PATH"`), is blocked, because the hook cannot tell a path from a value
- under `cmd`, a `set` with an operand that holds no `=` is blocked, `cmd /c set /a 1+2` included
- a case label that is exactly `env`, `printenv`, `set`, `declare`, `typeset` or `export` with nothing after it on its line is blocked, because it is read as the command it spells
- a command string that costs more than 600,000 characters to scan, counting every nested shell and every reading of its backslashes, is blocked

A committed credential file found by review never counts in `issues_critical_high`: the fix starts with a person rotating the value, so it must not enter the automatic fix loop.
