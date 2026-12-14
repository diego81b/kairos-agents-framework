# Dashboard

`/kairos:dashboard` reads the `.kairos/` folders of one or more projects on your machine and renders one self-contained HTML page: where every issue stands, what it cost in tokens, how long it took, and how often KAIROS asked you something. It is read-only. Nothing is written inside any `.kairos/` folder, no model is involved and no number is retyped: `scripts/dashboard.mjs` counts what is on disk.

Claude Code only, because it is a plugin command. The script itself is plain Node 18 or later with no dependencies, so `node scripts/dashboard.mjs` runs anywhere you have the repository.

## Running it

```
/kairos:dashboard [root ...] [--since <date>] [--project <name>]
```

| Argument | Effect |
|----------|--------|
| `root` (repeatable) | A folder to search. Default: the current working directory. Pass the parent of several projects (`C:/varie`) to see all of them. Write Windows roots with forward slashes: backslashes are lost when the arguments reach Bash |
| `--since <date>` | Only issues whose last activity is on or after the date (`2026-11-01`) |
| `--project <name>` | Only the project whose folder name equals `<name>` (case ignored), or whose path contains it |
| `--out <file>` | Where to write the HTML. Default: a file in the system temp folder, its path printed. Must end in `.html`; refused when the path is inside a `.kairos/` folder (any letter case) |
| `--depth <n>` | How deep to look for `.kairos/` folders under each root. Default 4 |
| `--no-timeline` | Leave the per-issue log timelines out of the page (and of `--json`) so it stays small. The command uses it for the Artifact |
| `--json` | Print the aggregated data (the JSON only, no path or counts line) instead of writing HTML |

Published as an Artifact, the page is regenerated with `--no-timeline`, its size is checked first and it must stay under about 60 KB so Read returns it whole; otherwise the command keeps the local file, which keeps the timelines.

The search finds `<project>/.kairos/<feature_folder>/ledger/run.md`. It skips `node_modules`, `.git`, `dist`, `.vitepress` and `.claude` (agent worktrees there hold copies). Projects are grouped by the folder that contains `.kairos/`.

## What it shows

**Per issue (a snapshot).** The feature folder, run status, the last phase reached, whether a gate is waiting for you (`gate_pending` in `ledger/run.md` is not `-`), effort and size, the run number and how many earlier runs were archived, areas, tokens as a total per issue (per model only in the aggregate table and in `--json`), open questions and open constraints, the acceptance criteria by state (`covered`, `manual`, `gap`, `changed`, `dropped`, `later`, `pending`), review loop iterations and fix passes.

**Aggregates.** Issues by status, tokens by agent, by model and by size. The size table is there to calibrate sizes: for each of `XS` to `XL`, how many issues, mean tokens, mean elapsed days and mean gates asked.

**Log and trend.** From the `## Log` of each `_tracking.md`: elapsed time per phase, gates asked against gates that `continued automatically`, the off-recommendation rate, loop iterations, fix passes, Escalates and events logged `after run`. A weekly trend (tokens, issues closed, mean elapsed days, asked against automatic gates) and a timeline per issue.

## Data sources

| Source | Gives |
|--------|-------|
| `.kairos/<folder>/ledger/run.md` frontmatter | status, effort, size, run, areas, `gate_pending` |
| `.kairos/<folder>/_usage.md` and `runs/run-<k>/_usage.md` | token buckets per agent call (input, output, cache write, cache read), model |
| `.kairos/<folder>/_tracking.md` | `## Issue Alignment` table, `## Log` |
| `ledger/open-questions.md`, `ledger/constraints.md` | open counts: a row marked `🔴`, `open`, `reopened` or `aperta` |
| the phase files in the folder | the last phase reached |

## How the numbers are read

- **Elapsed includes human wait.** The time between two log lines is the time the run waited for you as much as the time agents worked. It is labeled `elapsed`, never `work time`. A date-only timestamp (`2026-10-10`) counts in whole days, and any total that includes one is marked with `~`. A timestamp of `unknown` is ignored for times.
- **Gates.** A line counts as `continued automatically` when it says so; as asked when its phase or verdict names a gate or its choice is an answer (`Approve`, `Request changes`, `Stop`, `Start`). Log lines are free text written by a model, so these are counts by pattern, good for a trend and not for an audit.
- **Off-recommendation rate.** Lines with `off-recommendation:` set to anything but `none`, over the lines that carry the key at all.
- **Tokens.** Taken from `_usage.md` as written by `scripts/usage.mjs`. The four buckets stay apart; cache reads are shown separately because they dwarf the rest and cost far less. The orchestrator's own session row is an upper bound and stays out of the totals. A folder with no `_usage.md` shows `n/a`, never zero.
- **A line the parser cannot read** (no date and not `unknown`) is skipped and counted as `unreadable lines`. It never stops the run.
- **Legacy folders.** A folder with no `ledger/run.md`, or with `_recap.md` or `ledger/audit-log.md`, comes from KAIROS before 8.5. It is listed as `legacy` and not parsed.

## Limits

- `.kairos/` is local and gitignored by default, so the view covers this machine only. A colleague's runs, or yours on another machine, do not appear.
- Tokens come from `_usage.md`, which exists only when the transcripts were measurable. A run with no transcripts shows `n/a`.
- Weekly figures are assigned to the week of an issue's last logged event, not spread across the days it ran.
- Log lines are free-form. A phase name or choice that does not follow the usual `date | phase | verdict | choice | note` shape lands in the counts that read the whole line and may be missed by the ones that read one field.
