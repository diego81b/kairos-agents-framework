---
description: The rule every KAIROS agent follows about secrets. Never read, print or search a credential file or an environment value, which names are blocked, which existence checks and names-only searches are allowed, what to do when a value reaches the conversation, what the Claude Code hook enforces, and what it cannot catch. Every agent carries the rule in its own body and opens this file only for the searches that need it.
---

# Secrets Access

Shared reference for every agent in `agents/` and `agents/team/`. Each agent body carries the rule itself; the names, the allowed forms and the search commands live here once.

## 1. The rule

Never read, print or search a credential file or an environment variable. A value that reaches the conversation reaches the model provider, and the only fix is rotating it.

- **Glob is allowed** on any path (names only, no content).
- **An existence check is allowed** only in the forms of section 3: the answer is present or absent, never a value.
- **Never put a value** in an artifact, a ledger row, a log line, a commit message, a tracker comment or a question to the person. Name the file or variable and the rule it falls under, nothing more.
- **The written rule is the main control.** The hook in section 6 is extra protection: it is a heuristic filter on the call the model writes, not a boundary that holds against someone trying to get past it (section 8).

## 2. Blocked names

The source of truth is the `RULES` block of `scripts/secrets-guard.mjs`. The block below is generated from it by `node scripts/secrets-guard.mjs --print-skill-block`; it is never edited by hand, and a diff against that command's output must be empty.

Names are matched on the base name, lower-cased, with `\` read as `/`. An example file is allowed: a base name ending in `example`, `sample` or `template` after a `.`, `-` or `_`, or holding `.example.`, `.sample.` or `.template.` before `json`, `config`, `runsettings`, `pubxml` or `tfvars`. It is read and written with placeholder values only. `settings.json` is blocked except under `.claude/` and `.vscode/`. `/proc/<pid>/environ` is blocked as well. For Read and the Grep `path` the hook also resolves a symlink and the OS-canonical name (a Windows 8.3 short name such as `APPSET~1.JSO` reads as its long name), and blocks a base name that contains `:` or ends in a dot or a space (`.env::$DATA`, `.env.`). That resolution covers Read and the Grep path only: a symlink read through Bash or PowerShell is a limit (section 8).

```
<!-- generated:secrets-guard -->
names: .env, .env.*, .env-*, .env_*, appsettings.json, appsettings.*.json, web.config, launchsettings.json, *.runsettings, *.pubxml, .npmrc, secrets.json, secrets.yaml, secrets.yml, secrets.toml, secrets.env, settings.json, .netrc, _netrc, .git-credentials, .pgpass, .envrc, local.settings.json, web.*.config, *.pubxml.user, *.pem, *.pfx, id_rsa, id_ed25519, id_ecdsa, *.key, *.p12, .mcp.json, .claude.json, .claude/settings.local.json, .pypirc, .docker/config.json, .kube/config, *.tfvars, .aws/credentials, /proc/<pid>/environ
tracked pathspec: ':(glob,icase)**/.env' ':(glob,icase)**/.env.*' ':(glob,icase)**/.env-*' ':(glob,icase)**/.env_*' ':(glob,icase)**/appsettings.json' ':(glob,icase)**/appsettings.*.json' ':(glob,icase)**/web.config' ':(glob,icase)**/launchsettings.json' ':(glob,icase)**/*.runsettings' ':(glob,icase)**/*.pubxml' ':(glob,icase)**/.npmrc' ':(glob,icase)**/secrets.json' ':(glob,icase)**/secrets.yaml' ':(glob,icase)**/secrets.yml' ':(glob,icase)**/secrets.toml' ':(glob,icase)**/secrets.env' ':(glob,icase)**/settings.json' ':(glob,icase)**/.netrc' ':(glob,icase)**/_netrc' ':(glob,icase)**/.git-credentials' ':(glob,icase)**/.pgpass' ':(glob,icase)**/.envrc' ':(glob,icase)**/local.settings.json' ':(glob,icase)**/web.*.config' ':(glob,icase)**/*.pubxml.user' ':(glob,icase)**/*.pem' ':(glob,icase)**/*.pfx' ':(glob,icase)**/id_rsa' ':(glob,icase)**/id_ed25519' ':(glob,icase)**/id_ecdsa' ':(glob,icase)**/*.key' ':(glob,icase)**/*.p12' ':(glob,icase)**/.mcp.json' ':(glob,icase)**/.claude.json' ':(glob,icase)**/.claude/settings.local.json' ':(glob,icase)**/.pypirc' ':(glob,icase)**/.docker/config.json' ':(glob,icase)**/.kube/config' ':(glob,icase)**/*.tfvars' ':(glob,icase)**/.aws/credentials' ':(exclude,glob,icase)**/*.example' ':(exclude,glob,icase)**/*-example' ':(exclude,glob,icase)**/*_example' ':(exclude,glob,icase)**/*.example.json' ':(exclude,glob,icase)**/*.example.config' ':(exclude,glob,icase)**/*.example.runsettings' ':(exclude,glob,icase)**/*.example.pubxml' ':(exclude,glob,icase)**/*.example.tfvars' ':(exclude,glob,icase)**/*.sample' ':(exclude,glob,icase)**/*-sample' ':(exclude,glob,icase)**/*_sample' ':(exclude,glob,icase)**/*.sample.json' ':(exclude,glob,icase)**/*.sample.config' ':(exclude,glob,icase)**/*.sample.runsettings' ':(exclude,glob,icase)**/*.sample.pubxml' ':(exclude,glob,icase)**/*.sample.tfvars' ':(exclude,glob,icase)**/*.template' ':(exclude,glob,icase)**/*-template' ':(exclude,glob,icase)**/*_template' ':(exclude,glob,icase)**/*.template.json' ':(exclude,glob,icase)**/*.template.config' ':(exclude,glob,icase)**/*.template.runsettings' ':(exclude,glob,icase)**/*.template.pubxml' ':(exclude,glob,icase)**/*.template.tfvars'
diff pathspec: ':(exclude,glob,icase)**/.env' ':(exclude,glob,icase)**/.env.*' ':(exclude,glob,icase)**/.env-*' ':(exclude,glob,icase)**/.env_*' ':(exclude,glob,icase)**/appsettings.json' ':(exclude,glob,icase)**/appsettings.*.json' ':(exclude,glob,icase)**/web.config' ':(exclude,glob,icase)**/launchsettings.json' ':(exclude,glob,icase)**/*.runsettings' ':(exclude,glob,icase)**/*.pubxml' ':(exclude,glob,icase)**/.npmrc' ':(exclude,glob,icase)**/secrets.json' ':(exclude,glob,icase)**/secrets.yaml' ':(exclude,glob,icase)**/secrets.yml' ':(exclude,glob,icase)**/secrets.toml' ':(exclude,glob,icase)**/secrets.env' ':(exclude,glob,icase)**/settings.json' ':(exclude,glob,icase)**/.netrc' ':(exclude,glob,icase)**/_netrc' ':(exclude,glob,icase)**/.git-credentials' ':(exclude,glob,icase)**/.pgpass' ':(exclude,glob,icase)**/.envrc' ':(exclude,glob,icase)**/local.settings.json' ':(exclude,glob,icase)**/web.*.config' ':(exclude,glob,icase)**/*.pubxml.user' ':(exclude,glob,icase)**/*.pem' ':(exclude,glob,icase)**/*.pfx' ':(exclude,glob,icase)**/id_rsa' ':(exclude,glob,icase)**/id_ed25519' ':(exclude,glob,icase)**/id_ecdsa' ':(exclude,glob,icase)**/*.key' ':(exclude,glob,icase)**/*.p12' ':(exclude,glob,icase)**/.mcp.json' ':(exclude,glob,icase)**/.claude.json' ':(exclude,glob,icase)**/.claude/settings.local.json' ':(exclude,glob,icase)**/.pypirc' ':(exclude,glob,icase)**/.docker/config.json' ':(exclude,glob,icase)**/.kube/config' ':(exclude,glob,icase)**/*.tfvars' ':(exclude,glob,icase)**/.aws/credentials'
grep exclusion glob: !**/{.[eE][nN][vV],.[eE][nN][vV].*,.[eE][nN][vV]-*,.[eE][nN][vV]_*,[aA][pP][pP][sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],[aA][pP][pP][sS][eE][tT][tT][iI][nN][gG][sS].*.[jJ][sS][oO][nN],[wW][eE][bB].[cC][oO][nN][fF][iI][gG],[lL][aA][uU][nN][cC][hH][sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],*.[rR][uU][nN][sS][eE][tT][tT][iI][nN][gG][sS],*.[pP][uU][bB][xX][mM][lL],.[nN][pP][mM][rR][cC],[sS][eE][cC][rR][eE][tT][sS].[jJ][sS][oO][nN],[sS][eE][cC][rR][eE][tT][sS].[yY][aA][mM][lL],[sS][eE][cC][rR][eE][tT][sS].[yY][mM][lL],[sS][eE][cC][rR][eE][tT][sS].[tT][oO][mM][lL],[sS][eE][cC][rR][eE][tT][sS].[eE][nN][vV],[sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],.[nN][eE][tT][rR][cC],_[nN][eE][tT][rR][cC],.[gG][iI][tT]-[cC][rR][eE][dD][eE][nN][tT][iI][aA][lL][sS],.[pP][gG][pP][aA][sS][sS],.[eE][nN][vV][rR][cC],[lL][oO][cC][aA][lL].[sS][eE][tT][tT][iI][nN][gG][sS].[jJ][sS][oO][nN],[wW][eE][bB].*.[cC][oO][nN][fF][iI][gG],*.[pP][uU][bB][xX][mM][lL].[uU][sS][eE][rR],*.[pP][eE][mM],*.[pP][fF][xX],[iI][dD]_[rR][sS][aA],[iI][dD]_[eE][dD]25519,[iI][dD]_[eE][cC][dD][sS][aA],*.[kK][eE][yY],*.[pP]12,.[mM][cC][pP].[jJ][sS][oO][nN],.[cC][lL][aA][uU][dD][eE].[jJ][sS][oO][nN],.[pP][yY][pP][iI][rR][cC],*.[tT][fF][vV][aA][rR][sS]} !**/.[cC][lL][aA][uU][dD][eE]/[sS][eE][tT][tT][iI][nN][gG][sS].[lL][oO][cC][aA][lL].[jJ][sS][oO][nN] !**/.[dD][oO][cC][kK][eE][rR]/[cC][oO][nN][fF][iI][gG].[jJ][sS][oO][nN] !**/.[kK][uU][bB][eE]/[cC][oO][nN][fF][iI][gG] !**/.[aA][wW][sS]/[cC][rR][eE][dD][eE][nN][tT][iI][aA][lL][sS]
<!-- /generated -->
```

- `names:` every blocked name; `*` is any run of characters.
- `tracked pathspec:` for `git ls-files`, to list tracked files or untracked files that are not ignored. It already skips the example files.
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
- Checking whether a credential file is tracked: `git ls-files -- <tracked pathspec>` and `git ls-files --others --exclude-standard -- <tracked pathspec>`, then `git check-ignore --no-index -q -- <file>` for each. These print names only and pass the hook. They pass only with the names written out in the command itself: an array, a variable or a `for` loop that holds them is blocked, so repeat the list, and run one `git check-ignore` per file. Write a file whose text names a blocked file with the Write tool, not with a heredoc.

## 5. If a value reached the conversation

Tell the person at once. Name the file or the variable, never repeat the value, and say it must be rotated: rotating the value and removing it from tracked files (and from history, if it was committed) is the only real fix. That is the person's job: KAIROS neither rewrites history nor rotates anything.

A committed credential file found by review never counts in `issues_critical_high`: the fix starts with a person rotating the value, so it must not enter the automatic fix loop.

## 6. The hook (Claude Code plugin only)

`scripts/secrets-guard.mjs` checks `Read`, `Grep`, `Bash` and `PowerShell` calls before they run, and fails open. A block names the rule and says what to do instead: do that. Details in [`hook.md`](hook.md).

## 7. Hosts without the hook

OpenCode, Kimi Code and Claude Code without the plugin have no hook: the rule in section 1 is the only control there. Add your own deny rules in the host's settings where it has them, and rotate a value that was exposed.

## 8. Limits

The hook is a heuristic and some calls get past it (list in [`hook.md`](hook.md)), so the rule in section 1 holds whether or not a call is refused.
