# Dashboard

One page with every issue KAIROS has worked on: where it stands, what it used in tokens, what is waiting for you. Claude Code only.

```
/kairos:dashboard
```

It only reads. No model is involved: a script counts what is in your `.kairos/` folders. At the end you choose whether to open the page as an Artifact or keep the local file.

## Options

| Option | Effect |
|---|---|
| a folder | where to look. Give the folder above your projects to see them all. On Windows use forward slashes: `C:/projects` |
| `--since 2026-12-01` | only issues active from that day |
| `--project <name>` | only that project |
| `--out <file>` | where to save the page |
| `--depth <n>` | how many folders deep to look. 4 by default |
| `--no-timeline` | leaves out the log of each issue, for a smaller page |
| `--json` | prints the data instead of the page |

```
/kairos:dashboard C:/projects --since 2026-12-01
```

## What it shows

| Section | What it tells you |
|---|---|
| Top figures | issues, runs waiting for you, tokens, times KAIROS asked |
| Waiting for you | gates still open |
| Issues | status, size, tokens, open points and last activity. Click a row for criteria, reviews and log |
| Tokens | by agent and by model |
| Typical cost by size | the middle value, the lowest and the highest, from `XS` to `XL` |
| Weekly trend | issues, tokens, gates asked and continued |
| How the runs went | fixes, escalations, answers different from the recommended one |

## Reading the numbers

- **It covers this computer only.** `.kairos/` is local, so the runs of your colleagues are not here.
- **Tokens** are input, output and cache writes. Cache reads are shown apart. `n/a` means they were not measured. The orchestrator's own session is not in the totals.
- **Gates and answers** are counted from a log written in free text. Good for a trend, not for an audit.
- **There are no durations.** The log includes the time spent waiting for you, so they would be wrong.
- **Typical cost** varies a lot within the same size. Do not judge from one issue.
- **Runs older than version 8.5** are listed as `legacy`, without details.

Without the plugin, run `node scripts/dashboard.mjs` from the KAIROS repository. It needs Node 18 or later.
