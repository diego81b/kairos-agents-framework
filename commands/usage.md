---
description: Show which model each KAIROS agent really used and how many tokens it spent, measured from the session transcripts
---

# KAIROS Usage — model and tokens per agent

**Claude Code only** — this reads the subagent transcripts Claude Code writes under `~/.claude/projects/`. If you are not running in Claude Code, stop and say so.

Run the script from the project root and print what it prints, unchanged:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/usage.mjs" $ARGUMENTS
```

The table has one row per **agent call**, never an aggregate per agent type, except Layered Mode: the lead and the layer agents (`implementer-lead-agent`, `teammate-*`) are one row naming its members and call count, with tokens and time summed and Peak ctx the largest of its calls, and its Check flags any member on a model other than expected. The last row is the total. With an advisor on, one response holds several requests: Peak ctx is the largest single one, and the advisor's own tokens, which are in no other figure, get a second table (where, advisor model, calls, four token buckets), printed only when there are any. **Peak ctx** is the largest prompt one request of that call carried: every turn rereads its whole context, so a peak far above the others marks a call worth splitting or compacting earlier. With no arguments it reports the latest session of this project, the primary session included. `--feature <feature_folder>` reports every session but only the agents dispatched for that feature, followed by a second table with the primary session (the orchestrator) of each session that dispatched one: a session total, outside the agent total, that also covers other features run in the same session and any conversation after the run, so read it as an upper bound. `--feature <feature_folder> --write <file>` writes the same report to a file under the project's `.kairos/` (any other path is refused), which is how the orchestrator keeps `.kairos/<feature_folder>/_usage.md` current in a run: after every agent that returns, written by the script and never retyped by a model. `--session <id>` picks one session, `--json` prints machine-readable rows.

If `node` is missing, say so and stop: the script has no dependencies but needs Node 18 or later. If the script reports nothing found, relay that and do not estimate anything.

After the table, add at most three lines, and only from the table:
- every row whose Check column is not `ok` or `-`: the agent, the model it ran on and the model it was expected to run on. A mismatch means a model line (`model.<group>` or `model.<agent>` in `.kairos-cfg/config`, the home folder's) or the agent's `model:` was not the model that answered;
- which agent spent the most output tokens;
- that cache-read tokens are billed far below the others, so a large cache-read figure is not a large cost.

The figures are read from the transcript file, never reported by an agent about itself; Claude Code does not document that file's format, so a Claude Code update can break the script. Say so if the table looks empty for a session you know ran agents.
