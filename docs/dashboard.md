# Dashboard

`/kairos:dashboard` reads the `.kairos/` folders of one or more projects on your machine and renders one self-contained HTML page: where every issue stands, what it cost in tokens and how often KAIROS asked you something. It is read-only. Nothing is written inside any `.kairos/` folder, no model is involved and no number is retyped: `scripts/dashboard.mjs` counts what is on disk.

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

The page opens in a dark theme whatever the system or the viewer is set to. `Light theme`, top right, switches it until the next reload.

**Four figures on top.** Issues found (and in how many projects), runs waiting for you, tokens, and how many times KAIROS stopped to ask you something.

**Waiting for you.** Listed only when a gate is open (`gate_pending` in `ledger/run.md` is not `-`).

**Issues.** One row each: the issue number and title read from the folder name, status, size, tokens, open points (questions plus constraints still open) and the date of the last logged event. The size column shows the effort level when the run recorded no size. The newest 25 rows are shown, `Show all` opens the rest, and filters and sorting work on all of them. A click on a row opens its details: the folder name, last phase, areas, runs, acceptance criteria by state (`covered`, `manual`, `gap`, `changed`, `dropped`, `later`, `pending`), open points, tokens with cache read, review rounds, how often it asked you, first and last day, and the log when the page was built with timelines.

**Tokens** by agent and by model.

**Typical cost by size.** For each of `XS` to `XL`: how many issues, the median tokens and the lowest and highest. Use the median to judge an estimate; the ranges overlap widely, so one issue says little.

**Weekly trend.** Issues active and closed, tokens, gates asked and gates that continued on their own.

**How the runs went.** Five counts read from the logs, each with one line saying what it means: review results after a fix, fix rounds, escalations, events logged after a run closed, and answers that differed from the recommended option. Missing token data, unreadable log lines and legacy folders are listed under it, only when there are any.

## Data sources

| Source | Gives |
|--------|-------|
| `.kairos/<folder>/ledger/run.md` frontmatter | status, effort, size, run, areas, `gate_pending` |
| `.kairos/<folder>/_usage.md` and `runs/run-<k>/_usage.md` | token buckets per agent call (input, output, cache write, cache read), model |
| `.kairos/<folder>/_tracking.md` | `## Issue Alignment` table, `## Log` |
| `ledger/open-questions.md`, `ledger/constraints.md` | open counts: a row marked `🔴`, `open`, `reopened` or `aperta` |
| the phase files in the folder | the last phase reached |

## How the numbers are read

- **No durations.** The page shows days, never how long something took. Log stamps are often a date with no time and always include the wait for a person, so a duration computed from them was wrong, sometimes below zero. A timestamp of `unknown` is ignored for dates.
- **Gates.** A line counts as `continued automatically` when it says so; as asked when its phase or verdict names a gate or its choice is an answer (`Approve`, `Request changes`, `Stop`, `Start`). Log lines are free text written by a model, so these are counts by pattern, good for a trend and not for an audit.
- **Off-recommendation rate.** Lines with `off-recommendation:` set to anything but `none`, over the lines that carry the key at all.
- **Tokens.** Taken from `_usage.md` as written by `scripts/usage.mjs`. The figure shown is input, output and cache write together; cache reads are shown beside it because they dwarf the rest and cost far less. `--json` keeps the four buckets apart. The orchestrator's own session row is an upper bound and stays out of the totals. A folder with no `_usage.md` shows `n/a`, never zero.
- **A line the parser cannot read** (no date and not `unknown`) is skipped and counted as `unreadable lines`. It never stops the run.
- **Legacy folders.** A folder with no `ledger/run.md`, or with `_recap.md` or `ledger/audit-log.md`, comes from KAIROS before 8.5. It is listed as `legacy` and not parsed.

## Limits

- `.kairos/` is local and gitignored by default, so the view covers this machine only. A colleague's runs, or yours on another machine, do not appear.
- Tokens come from `_usage.md`, which exists only when the transcripts were measurable. A run with no transcripts shows `n/a`.
- Weekly figures are assigned to the week of an issue's last logged event, not spread across the days it ran.
- Log lines are free-form. A phase name or choice that does not follow the usual `date | phase | verdict | choice | note` shape lands in the counts that read the whole line and may be missed by the ones that read one field.
