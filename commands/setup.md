---
description: Guided KAIROS setup — per-tier models, or a pipeline profile and the close-out answers, written to .kairos-cfg/config (this project or your home folder)
allowed-tools: AskUserQuestion, Read, Write, Edit, Glob, Grep, Bash
---

# KAIROS Setup — guided configuration

You are configuring KAIROS for this project or for the user. Work through the steps below in order, and never touch anything outside them.

## Step 0 — What to set up

Ask once with `AskUserQuestion` (header `Setup`):

- **Models (Recommended)** — which model each agent uses. Go on with the steps below.
- **Pipeline profile and close-out answers** — the agents a project always skips or adds, and the two questions asked at the end of every run. Go to the **Profile path** at the end of this file and skip everything else, the Advanced path included.

## How models are chosen

Every core agent ships with a `model:` in its frontmatter (`opus` or `sonnet`). The orchestrator can override it per agent by passing a `model` parameter on the call, read from the `model.<agent>` lines of `config`: `.kairos-cfg/config` in the project (committed, shared with the team), then `~/.kairos-cfg/config` in the user's home directory, the first line naming an agent winning. Claude Code ranks that parameter above frontmatter, so the files work on a plugin install without touching the plugin cache and without project copies of the agents. It takes aliases only: `opus`, `sonnet`, `haiku`, `fable`. `inherit` and full model IDs are not accepted by the parameter; the Advanced path below covers them.

## Tier map (canonical defaults)

| Tier | Agents the orchestrator dispatches (covered by the model lines) | Shipped `model:` |
|------|------|------|
| Reasoning | `architect-agent`, `impact-assessment-agent`, `security-reviewer-agent`, `bug-triage-agent` | `opus` |
| Execution | `pm-agent`, `implementer-tdd-agent`, `implementer-coder-agent`, `code-reviewer-agent`, `test-verifier-agent`, `qa-plan-agent`, `release-planner-agent`, `documentation-agent` | `sonnet` |

Not covered, frontmatter only: `orchestrator-agent` (the session's own model: its `opus` applies only when nothing sets one, because a `--model` flag on the command that started the session outranks it), the agents you start yourself (`context-extractor-agent`, `retrospective-agent`, `improvement-advisor-agent`, `dependency-audit-agent`), and the Layered Mode files in `agents/team/`, which keep their frontmatter models (`opus` for the lead, `haiku` for the layer agents). This command writes no line for them. The orchestrator dispatches the lead and each layer agent itself, so a hand-written `model.` line (`model.implementer-lead-agent`, `model.teammate-backend-agent` and so on) does apply to them.

## Step 1 — Look at what exists

Read each model source that exists and show its model lines under its label: `project` (`model.` lines of `.kairos-cfg/config`) and `user` (`model.` lines of `~/.kairos-cfg/config`; resolve the home directory with Bash, `printf '%s' "${HOME:-$USERPROFILE}"`). Tell the user that applying a strategy replaces the `model.` lines at the scope they choose in Step 2 (every other line of `config` stays), so hand-written per-agent lines are lost.

## Step 2 — Choose the scope and the strategy

Ask both in one `AskUserQuestion` call. First the scope:

- **Only me, every project (Recommended)** — writes `~/.kairos-cfg/config`. Nothing is committed, so it cannot change anyone else's models.
- **This project, shared with the team** — writes `.kairos-cfg/config` in the project, which is meant to be committed. It beats each person's own file for the agents it names, so choose it only when the team means to share the models.

Then the strategy:

1. **Default (Recommended)** — reasoning = `opus`, execution = `sonnet`. As shipped, so nothing needs to be written: remove the `model.` lines from `config` at the chosen scope (the file itself only when nothing else is left in it), since model lines only exist to differ from the defaults, and go to Step 4.
2. **Economy** — reasoning = `sonnet`, execution = `haiku`. Biggest token savings while keeping the two-tier split.
3. **Custom** — ask once per tier (both questions in one `AskUserQuestion` call); accept `opus`, `sonnet`, `haiku` or `fable`.
4. **Advanced** — you need `inherit`, a full model ID, or a model for an agent the file does not cover. Go to the Advanced path at the end and skip Steps 3-4.

## Step 3 — Write the model lines

Create `.kairos-cfg/` at the chosen scope if it is missing (the project root, or the home directory). Expand each tier choice into one `model.<agent>: <alias>` line per covered agent (the 12 agents in the tier map) and write them into `.kairos-cfg/config` there: read the file if it exists, drop its `model.` lines, keep every other line as it is, add the new ones, and create the file when it is missing. Never write a key, token or password into this folder: it is committed, and no setting needs one. Never touch `.gitignore`: `.kairos-cfg/` is meant to be committed.

```
# KAIROS settings: one "key: value" line each. The model lines are written by /kairos:setup, safe to edit by hand.
# model.<agent>: aliases only (opus, sonnet, haiku, fable). Delete a line to use that agent's own model.
# No keys, tokens or passwords in this folder.
model.architect-agent: sonnet
model.impact-assessment-agent: sonnet
model.security-reviewer-agent: sonnet
model.bug-triage-agent: sonnet
model.pm-agent: haiku
...
```

Preserve the file's line endings if it already existed. Never edit an agent file in this path.

## Step 4 — Report

Print the models in effect, reading the sources again: agent → model, where each line came from (`project`, `user`, or `shipped` when none names the agent), marking each line that differs from the shipped model. A file at the other scope may still set lines the chosen strategy did not touch (a Default at the project scope leaves the user's file in force): say so by name. Then remind the user:

- The orchestrator reads the settings before every dispatch, so a run in progress picks up an edit at its next call.
- It is Claude Code only. OpenCode and Kimi Code ignore them (their own model settings are on their setup pages).
- This command writes lines only for the agents in the tier map. The orchestrator and the agents started by hand keep their frontmatter model, and so do the Layered Mode agents unless a line for them is added by hand.
- The project file is meant to be committed, so the team gets the same models; the home file is only this user's. `docs/customizing.md` lists every setting and the order the files are read in.
- `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` in `settings.json` overrides these files.

## Profile path — a standing pipeline shape and the close-out answers

Writes only `profile.*`, `cleanup` and `project-summary` lines. Never write `autonomy`, a model line, a key, a token or a password, and never touch `.gitignore`. `docs/customizing.md` lists every key; `effort` and `auto-fix` of a profile are written by hand there.

1. **Look.** Read the `profile.`, `cleanup` and `project-summary` lines of `.kairos-cfg/config` in the project and in the home folder (`printf '%s' "${HOME:-$USERPROFILE}"`), and show them under `project` and `user`.
2. **The close-out answers.** One `AskUserQuestion` call with three questions: what to do with the phase files at the end of a run (header `Cleanup`: **Ask each time (Recommended)**, **Keep them** = `cleanup: keep`, **Delete when it is safe** = `cleanup: delete`), whether to write a project summary (header `Summary`: **Ask each time (Recommended)**, **Yes** = `project-summary: yes`, **No** = `project-summary: no`), and where to keep the answers (header `Scope`: **Only me, every project (Recommended)** = home file, **This project, shared with the team** = project file). An answer of `ask` writes no line and removes an existing one at that scope.
3. **A profile.** Ask whether to define one for this project (header `Profile`: **Yes**, **No, close-out answers only**). On **Yes**, one call with four questions: the name (options `backend`, `frontend`, `maintenance`; the free field takes another `a-z0-9_-` name), the agents to always skip and the agents to always add (both `multiSelect`; offer `qa-plan-agent`, `documentation-agent`, `security-reviewer-agent` and `release-planner-agent`, the free field takes any other agent name), and the areas (header `Areas`: **All areas (Recommended)** writes no line, **Development and review**, **Analysis, development and review**). Then ask whether it is the default (header `Default`: **Yes (Recommended)** writes `profile.default: <name>`, **No, ask when two or more exist**). Say plainly that a skip of an agent whose rule fires is allowed and printed at the gate every time.
4. **Write.** Create `.kairos-cfg/` at the scope if it is missing. Profile lines go to the project file only (committed, shared with the team); close-out lines go to the scope chosen in step 2. Read the file if it exists, drop only the lines this path owns for what was answered (the `profile.<name>.*` lines of that name, `profile.default` when asked, `cleanup`, `project-summary`), keep every other line, add the new ones, and preserve the line endings.
5. **Report.** Print the lines written and the file of each. Remind the user: a profile ranks below the issue's `## KAIROS Pipeline` section, the words typed to start a run and anything typed at a gate; `profile <name>` or `no profile` in the launch prompt picks one for a run; the orchestrator reads the file at each run and never writes it.

## Advanced path — frontmatter or one global model

Use this only when the user picked **Advanced**. It changes agent files or `settings.json` instead of the model lines.

### A — Detect install mode

Glob for `.claude/agents/*-agent.md` in the current project root.

- **All 17 core files present** → copy-install mode. Go to C.
- **Missing (or only some present)** → plugin mode. Go to B.

### B — Plugin mode only: choose how to apply models

Briefly explain to the user, then ask via `AskUserQuestion`:

- The plugin cache (`~/.claude/plugins/cache/...`) must never be edited — updates overwrite it.
- The plugin's orchestrator routes via scoped calls (`@kairos:pm-agent`, …), so per-agent frontmatter models require project-level copies of the agents; project `.claude/agents/` files outrank the plugin for the bare names.

Options:

1. **Materialize project copies (Recommended)** — copy the 17 core agents into this project's `.claude/agents/`, then set per-tier models there. Full two-tier control, including `inherit` and full model IDs.
2. **One global subagent model** — write `CLAUDE_CODE_SUBAGENT_MODEL` and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` to `settings.json`. Coarse: every subagent (architect and security review included) runs on that single model, and the model lines stop having any effect. Without the FORCE variable the model would only apply to agents with no `model:` of their own, which is none of ours.
3. **Cancel** — stop here.

**If option 2:** ask which model (`opus`, `sonnet`, `haiku`, `inherit`, or a full model ID) and which scope (project `.claude/settings.json` — committed, shared with the team; or global `~/.claude/settings.json` — this machine only). Read the chosen file if it exists, merge `"env": { "CLAUDE_CODE_SUBAGENT_MODEL": "<model>", "CLAUDE_CODE_SUBAGENT_MODEL_FORCE": "1" }` preserving every existing key, write it back, confirm to the user, and STOP here.

**If option 1:** locate the newest plugin cache agents directory, e.g. with Bash `ls -d ~/.claude/plugins/cache/kairos/kairos/*/agents | sort -V | tail -1`. Copy the 17 core agent files (NOT `team/`) into `.claude/agents/`. Then, in every copied file, rewrite each `@kairos:<name>` call to `@<name>` for the 17 core agent names only — leave any `@kairos:team:*` reference untouched (Layered Mode still resolves through the plugin). Continue to C.

### C — Choose the model strategy

The frontmatter tiers cover all 17 core agents:

| Tier | Agents | Shipped `model:` |
|------|--------|------------------|
| Reasoning | `orchestrator-agent`, `architect-agent`, `context-extractor-agent`, `impact-assessment-agent`, `security-reviewer-agent`, `improvement-advisor-agent`, `bug-triage-agent` | `opus` |
| Execution | `pm-agent`, `implementer-tdd-agent`, `implementer-coder-agent`, `code-reviewer-agent`, `test-verifier-agent`, `qa-plan-agent`, `release-planner-agent`, `documentation-agent`, `retrospective-agent`, `dependency-audit-agent` | `sonnet` |

Ask via `AskUserQuestion`:

1. **Default (Recommended)** — reasoning = `opus`, execution = `sonnet`. As shipped; if the copies are unmodified, no edits needed.
2. **Economy** — reasoning = `sonnet`, execution = `haiku`.
3. **Inherit** — every agent `inherit` (follows the main conversation's model; simplest, single model for the whole pipeline).
4. **Custom** — ask once per tier; accept `opus`, `sonnet`, `haiku`, `inherit`, or a full model ID (e.g. `claude-opus-5-5`).

### D — Apply

For each of the 17 core files in `.claude/agents/`, set the frontmatter `model:` line according to the tier map and the chosen strategy. Edit **only** the `model:` line inside the YAML frontmatter — never the body. Preserve each file's formatting and line endings.

### E — Report

Print the resulting 17-row table (agent → model). Then remind the user:

- Project copies are local forks of the agent files: after a KAIROS update, re-copy the agents (or re-run `/kairos:setup` after materializing fresh copies) and re-apply.
- If copies were materialized from the plugin in B, the pipeline now runs on the **project** orchestrator: invoke `@orchestrator-agent` (bare name), not `@kairos:orchestrator-agent` — the scoped plugin orchestrator would route to the plugin's agents with the shipped models.
- A model line (`model.<agent>` in `.kairos-cfg/config` or the home folder's) still outranks these frontmatter edits for the agents it names. Delete the line if you want the frontmatter value to apply.
