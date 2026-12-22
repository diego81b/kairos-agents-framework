---
description: Read-only dashboard over the .kairos folders of one or more projects, rendered as one HTML page
allowed-tools: Bash, Read, Skill, Artifact, AskUserQuestion
---

# KAIROS Dashboard — status, tokens, time and gates across issues

**Claude Code only** — this is a plugin command. Offering the page as an Artifact needs the `Artifact` tool, which this host provides and others do not. If you are not running in Claude Code, stop and say so.

Arguments: `[root ...] [--since <date>] [--project <name>]`, plus `--out <file>`, `--depth <n>`, `--no-timeline` and `--json` for the script. Without a root it searches the current folder. Write a Windows root with forward slashes (`C:/varie`): backslashes are lost when `$ARGUMENTS` reaches Bash.

Run the script and print its two output lines, unchanged (with `--json` it prints the JSON only, no path and no counts line):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/dashboard.mjs" $ARGUMENTS
```

The script is deterministic and read-only: it reads `ledger/run.md`, `_usage.md`, `_tracking.md` and the ledger tables of every `.kairos/<feature_folder>/` it finds, and writes only the HTML file, never inside a `.kairos/` folder. It prints the path of that file (a temp file unless `--out` is given) and how many projects, issues, legacy folders and unreadable log lines it found. No model reads or retypes a number.

If `node` is missing, say so and stop: it needs Node 18 or later. If it finds no projects, relay that and suggest passing the parent folder of the projects as `root`. Never estimate anything the script did not print.

After the script returns, add at most three lines, and only from its output: the counts it printed, a reminder that `.kairos/` is local so the view covers this machine only, and, when the unreadable-line count is above zero, that those log lines were skipped.

## Offer the Artifact

Ask once with `AskUserQuestion`: **Publish as an Artifact** (Recommended: it opens in the Claude app without a file browser; the page stays private) or **Keep the local file** (the path above opens in any browser). Recommended reason: the page is self-contained, so it needs no server.

On **Publish as an Artifact**:

1. Run the script again with the same arguments plus `--no-timeline --out <a second temp file ending in .html>`: the Artifact page leaves the per-issue timelines out so it stays small. Check its size first (`wc -c`) and Read it only when it is under about 60 KB, so Read returns it whole. Above that, say so and keep the local file, which has the timelines, instead.
2. Call the `Skill` tool with `artifact-design` before publishing, as `/kairos:view` does.
3. Publish the file's content unchanged through the `Artifact` tool. Title `KAIROS dashboard`, description one sentence with the project and issue counts. Do not rewrite, summarize or restyle the page: the numbers in it come from the script.
4. Return the link with one line saying what it shows. Do not paste the page into the chat.

The artifact is a snapshot of the moment the script ran. To refresh it, run the command again.
