# Secrets Access: the hook and its limits

Sections 6 and 8 of [`secrets-access`](SKILL.md), for a person or a maintainer of the hook. No agent needs them to work: the rule is in `SKILL.md`.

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
- A shell wrapper (`bash -c`, `sh -c`, `cmd /c`, `pwsh -Command`) and the body of a command substitution (`$( )`, backticks, `<( )`, `>( )`) have the string they run checked by the same rules, up to three levels deep; a deeper nest is blocked. The closing parenthesis of a substitution is the first one outside quotes and not escaped, so `echo "$(echo ')'; env)"` is checked as `echo ')'; env`. `cmd` takes the rest of its switch token as the start of the command (`cmd /cset`, `cmd /c"set"`, `cmd //cset`). Under `cmd`, `set NAME` lists variables and is blocked.
- The command string is read up to three ways, and any reading can block: backslash and backtick as ordinary characters (Windows paths), a backslash as an escape with `$'...'` as an ANSI-C span (bash), and a backtick as an escape so that a backtick-quote opens or closes no span (PowerShell). The extra readings run only when a backslash or a backtick sits next to a quote or an operator. The verb is also read with backslash, backtick and caret removed (`e\nv`, ``g`ci``, `s^et`). A `word)` at the start of a segment is dropped as a case label only inside a `case ... in` statement or right after `;;`; elsewhere it closes a group and `word` is the command. A dropped word is still checked as an environment dump or read, because the case test can be spoofed (a case header after a comment, in a heredoc line or behind an escaped `;`): `(true; env)` blocks.
- A blocked Bash call gets a second look, which can only let it through and keeps the block on any doubt. Two forms pass. One: every command in the call lists, tests or prints names (`git ls-files`, `git check-ignore`, `git status`, `echo`, `test`, `for <name> in`, an array of pathspecs, `sort` or `head` with no file operand). Two: the blocked text is the body of `cat > <file> <<'EOF'` and every other command is a plain one that runs no file (`cat`, `ls`, `mkdir`, `grep`, `git add`, `git diff` and the like). With `node`, `python` or `git` in the call, the body is checked as source: a blocked name, an environment access or a wildcard that spells part of a name still blocks, and any wildcard does when the source expands globs or starts processes. A substitution, an escape outside single quotes, a comment, a carriage return or any other command (`npm`, `make`, a shell) keeps the block. On 180 calls blocked in real runs 17 now pass; 75 of the others are content searches over a directory, blocked by design.
- A comment that holds a quote is removed for an extra reading, because the quote would hide the lines after it.
- A block shows the model a message that starts `KAIROS secrets guard blocked this <Tool> call:`, names the rule and the matched base name or variable name only (never the command text), and says what to do instead.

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
- a script written to a file by a heredoc and run by a later call, as with a script written by the Write tool, and a bare `*` or `glob('*')` inside a script
- in PowerShell, a read hidden after a comment whose quotes are escaped with a backtick, after a `<# #>` block comment or after a lone carriage return
- a runner, keyword or assignment in front of the verb (`timeout 5 env`, `time env`, `nice printenv`, `FOO=1 env`, `if true; then env; fi`, `! env`) and an ANSI-C spelling of a verb or a name (`$'e'nv`, `$'\x65nv'`, `cat $'.env'`): accepted at the review gate
- a PowerShell command written with typographic (curly) quotes, and an encoded one (`-EncodedCommand`), are not modelled; the reading of `cmd`'s caret and of `cmd /cset` is taken from its documentation and was not run

Eight false positives are known and accepted:

- a `git commit -m` whose message contains `process.env`, `os.environ`, `getenv(` or `GetEnvironmentVariable` is blocked, because the environment-access check runs on the whole segment
- a commit message written as a heredoc that names a blocked file is blocked, because only a heredoc written to a file is left out of the check
- a `gh issue comment` or `glab issue note` body that names a blocked file in quotes is blocked, because the body is one argument read like any other
- a glob that can match a blocked name (`cat *.json`, `git add *`, `--testPathPattern=src/**`) is blocked in every command except a listing or `echo` with no parenthesis grouping and no substitution (`echo (gc .env*)` is blocked); use Glob for the names or spell the files out
- a variable whose name looks sensitive, used as the argument of a reader, a listing, a search, `cd`, `basename` or a commit message (`cat "$SECRET_DIR/x"`, `ls "$TOKENIZER_PATH"`), is blocked, because the hook cannot tell a path from a value
- under `cmd`, a `set` with an operand that holds no `=` is blocked, `cmd /c set /a 1+2` included
- a case label that is exactly `env`, `printenv`, `set`, `declare`, `typeset` or `export` with nothing after it on its line is blocked, because it is read as the command it spells
- a command string that costs more than 600,000 characters to scan, counting every nested shell and every reading of its backslashes, is blocked
