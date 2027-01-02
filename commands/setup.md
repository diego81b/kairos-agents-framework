---
description: Guided KAIROS setup — models and effort by agent group, or a pipeline profile and the close-out answers, written to .kairos-cfg/config (this project or your home folder)
allowed-tools: AskUserQuestion, Read, Glob, Grep
---

# KAIROS Setup — guided configuration

You are configuring KAIROS for this project or for the user. Work through the steps below in order, and never touch anything outside them.

## Step 0 — What to set up

Ask once with `AskUserQuestion` (header `Setup`):

- **Models (Recommended)** — which model and effort each group of agents uses. Go on with the steps below.
- **Pipeline profile and close-out answers** — the agents a project always skips or adds, and the two questions asked at the end of every run. Go to the **Profile path** at the end of this file and skip everything else, the Advanced path included.

## How models are chosen

Every core agent ships with a `model:` and an `effort:` in its frontmatter (the orchestrator has no `effort:`). The orchestrator can override both per group of agents by passing the `model` and `effort` parameters on the call, read from the `model.<group>` and `effort.<group>` lines of `config`: `.kairos-cfg/config` in the project (committed, shared with the team), then `~/.kairos-cfg/config` in the user's home directory, the first file that covers an agent winning. A `model.<agent>` line, the form written before 10.2.0, is still read when the same file has no group line for that agent. Claude Code ranks the parameters above frontmatter, so the files work on a plugin install without touching the plugin cache and without project copies of the agents. Models are aliases only: `opus`, `sonnet`, `haiku`, `fable`. Effort is `low`, `medium`, `high`, `xhigh` or `max` and needs Claude Code 2.1.292 or later. `inherit` and full model IDs are not accepted by the parameter; the Advanced path below covers them.

## Group map (canonical defaults)

| Group | Agents the orchestrator dispatches (covered by the group lines) | Shipped |
|-------|------|------|
| `analysis` | `pm-agent`, `architect-agent`, `impact-assessment-agent`, `bug-triage-agent` | `opus` `medium` |
| `security` | `security-reviewer-agent` | `opus` `medium` |
| `reviewers` | `code-reviewer-agent`, `test-verifier-agent` | `sonnet` `medium` |
| `implementers` | `implementer-tdd-agent`, `implementer-coder-agent`, the four `teammate-*` of Layered Mode | `sonnet` `medium` |
| `delivery` | `documentation-agent`, `qa-agent`, `release-planner-agent` | `haiku` `high` (`documentation-agent`: `haiku` `medium`; `qa-agent`: `sonnet` `high`) |

Not covered, frontmatter only: `orchestrator-agent` (the session's own model: its `opus` applies only when nothing sets one, because a `--model` flag on the command that started the session outranks it), the agents you start yourself (`context-extractor-agent`, `retrospective-agent`, `improvement-advisor-agent`, `dependency-audit-agent`), and `implementer-lead-agent` (`opus` `medium`). This command writes no line for them; a hand-written `model.implementer-lead-agent` line does apply to the lead.

## Step 1 — Look at what exists

Read each model source that exists and show its model lines under its label: `project` (`model.` and `effort.` lines of `.kairos-cfg/config`) and `user` (the same lines of `~/.kairos-cfg/config`; resolve the home directory with Bash, `printf '%s' "${HOME:-$USERPROFILE}"`). Tell the user that applying a strategy replaces the `model.` and `effort.` lines at the scope they choose in Step 2 (every other line of `config` stays), so hand-written per-agent lines are lost.

## Step 2 — Choose the scope and the strategy

Ask both in one `AskUserQuestion` call. First the scope:

- **Only me, every project (Recommended)** — writes `~/.kairos-cfg/config`. Nothing is committed, so it cannot change anyone else's models.
- **This project, shared with the team** — writes `.kairos-cfg/config` in the project, which is meant to be committed. It beats each person's own file for the agents it names, so choose it only when the team means to share the models.

Then the strategy:

1. **Default (Recommended)** — the shipped values of the group map, so nothing needs to be written: remove the `model.` and `effort.` lines from `config` at the chosen scope (the file itself only when nothing else is left in it), since these lines only exist to differ from the defaults, and go to Step 4.
2. **Economy** — `analysis` and `security` = `sonnet` `medium`; `reviewers` and `implementers` = `haiku` `high`; `delivery` as shipped, with no line. The cheapest setup, with weaker review and implementation: more fix passes are possible.
3. **Custom** — one question per group (five groups: two `AskUserQuestion` calls, four questions then one). Each option is a pair: **as shipped**, `opus medium`, `sonnet medium`, `haiku high`, leaving out the one that equals the shipped pair; the free field takes any other alias and level.
4. **Advanced** — you need `inherit`, a full model ID, or a model for an agent the file does not cover. Go to the Advanced path at the end and skip Steps 3-4.

## Step 3 — Write the group lines

Create `.kairos-cfg/` at the chosen scope if it is missing (the project root, or the home directory). Write one `model.<group>` line and one `effort.<group>` line for each group that does not keep its shipped values, always as a pair, into `.kairos-cfg/config` there: read the file if it exists, drop its `model.` and `effort.` lines, keep every other line as it is, add the new ones, and create the file when it is missing. Never write a key, token or password into this folder: it is committed, and no setting needs one. Never touch `.gitignore`: `.kairos-cfg/` is meant to be committed.

```
# KAIROS settings: one "key: value" line each. The model and effort lines are written by /kairos:setup, safe to edit by hand.
# Groups: analysis, security, reviewers, implementers, delivery. Delete a pair to use the shipped values.
# No keys, tokens or passwords in this folder.
model.analysis: sonnet
effort.analysis: medium
model.implementers: haiku
effort.implementers: high
...
```

Preserve the file's line endings if it already existed. Never edit an agent file in this path.

## Step 4 — Report

Print what is in effect, reading the sources again: agent → model and effort, where each value came from (`project`, `user`, or `shipped` when no line covers the agent), marking each one that differs from the shipped value. A file at the other scope may still set lines the chosen strategy did not touch (a Default at the project scope leaves the user's file in force): say so by name. Then remind the user:

- The orchestrator reads the settings before every dispatch, so a run in progress picks up an edit at its next call.
- It is Claude Code only. OpenCode and Kimi Code ignore them (their own model settings are on their setup pages).
- The lines cover the agents of the group map. The orchestrator, the Layered Mode lead and the agents started by hand keep their frontmatter values.
- On Amazon Bedrock, Google Cloud and Microsoft Foundry `haiku` is Haiku 4.5 (200K context): suggest `model.delivery: sonnet` alone, with no `effort.delivery` line, which would lower `qa-agent` too.
- The project file is meant to be committed, so the team gets the same settings; the home file is only this user's. `docs/customizing.md` lists every setting and the order the files are read in.
- `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` in `settings.json` overrides these files.

## Profile path — a standing pipeline shape and the close-out answers

Writes only `profile.*`, `cleanup` and `project-summary` lines. Never write `autonomy`, a model or effort line, a key, a token or a password, and never touch `.gitignore`. `docs/customizing.md` lists every key; `effort` and `auto-fix` of a profile are written by hand there.

1. **Look.** Read the `profile.`, `cleanup` and `project-summary` lines of `.kairos-cfg/config` in the project and in the home folder (`printf '%s' "${HOME:-$USERPROFILE}"`), and show them under `project` and `user`.
2. **The close-out answers.** One `AskUserQuestion` call with three questions: what to do with the phase files at the end of a run (header `Cleanup`: **Ask each time (Recommended)**, **Keep them** = `cleanup: keep`, **Delete when it is safe** = `cleanup: delete`), whether to write a project summary (header `Summary`: **Ask each time (Recommended)**, **Yes** = `project-summary: yes`, **No** = `project-summary: no`), and where to keep the answers (header `Scope`: **Only me, every project (Recommended)** = home file, **This project, shared with the team** = project file). An answer of `ask` writes no line and removes an existing one at that scope.
3. **A profile.** Ask whether to define one for this project (header `Profile`: **Yes**, **No, close-out answers only**). On **Yes**, one call with four questions: the name (options `backend`, `frontend`, `maintenance`; the free field takes another `a-z0-9_-` name), the agents to always skip and the agents to always add (both `multiSelect`; offer `qa-agent`, `documentation-agent`, `security-reviewer-agent` and `release-planner-agent`, the free field takes any other agent name), and the areas (header `Areas`: **All areas (Recommended)** writes no line, **Development and review**, **Analysis, development and review**). Then ask whether it is the default (header `Default`: **Yes (Recommended)** writes `profile.default: <name>`, **No, ask when two or more exist**). Say plainly that a skip of an agent whose rule fires is allowed and printed at the gate every time.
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

1. **Materialize project copies (Recommended)** — copy the 17 core agents into this project's `.claude/agents/`, then set model and effort per group there. Full control per group, including `inherit` and full model IDs.
2. **One global subagent model** — write `CLAUDE_CODE_SUBAGENT_MODEL` and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` to `settings.json`. Coarse: every subagent (architect and security review included) runs on that single model, and the model lines stop having any effect. Without the FORCE variable the model would only apply to agents with no `model:` of their own, which is none of ours.
3. **Cancel** — stop here.

**If option 2:** ask which model (`opus`, `sonnet`, `haiku`, `inherit`, or a full model ID) and which scope (project `.claude/settings.json` — committed, shared with the team; or global `~/.claude/settings.json` — this machine only). Read the chosen file if it exists, merge `"env": { "CLAUDE_CODE_SUBAGENT_MODEL": "<model>", "CLAUDE_CODE_SUBAGENT_MODEL_FORCE": "1" }` preserving every existing key, write it back, confirm to the user, and STOP here.

**If option 1:** locate the newest plugin cache agents directory, e.g. with Bash `ls -d ~/.claude/plugins/cache/kairos/kairos/*/agents | sort -V | tail -1`. Copy the 17 core agent files (NOT `team/`) into `.claude/agents/`. Then, in every copied file, rewrite each `@kairos:<name>` call to `@<name>` for the 17 core agent names only — leave any `@kairos:team:*` reference untouched (Layered Mode still resolves through the plugin). Continue to C.

### C — Choose the model strategy

The frontmatter groups cover all 17 core agents:

| Group | Agents | Shipped `model:` `effort:` |
|-------|--------|------------------|
| `analysis` | `pm-agent`, `architect-agent`, `impact-assessment-agent`, `bug-triage-agent`, `context-extractor-agent`, `improvement-advisor-agent` | `opus` `medium` |
| `security` | `security-reviewer-agent` | `opus` `medium` |
| `reviewers` | `code-reviewer-agent`, `test-verifier-agent` | `sonnet` `medium` |
| `implementers` | `implementer-tdd-agent`, `implementer-coder-agent` | `sonnet` `medium` |
| `delivery` | `documentation-agent`, `qa-agent`, `release-planner-agent` | `haiku` `high` (`documentation-agent`: `haiku` `medium`; `qa-agent`: `sonnet` `high`) |
| standalone (follows the `reviewers` choice) | `retrospective-agent`, `dependency-audit-agent` | `sonnet` `medium` |

`orchestrator-agent` ships `opus` with no `effort:`: set its model with the `analysis` choice and leave its effort to the session.

Ask via `AskUserQuestion`:

1. **Default (Recommended)** — the shipped values. If the copies are unmodified, no edits needed.
2. **Economy** — `analysis` and `security` = `sonnet` `medium`; `reviewers`, `implementers` and standalone = `haiku` `high`; `delivery` as shipped.
3. **Inherit** — every agent `model: inherit` (follows the main conversation's model; simplest, single model for the whole pipeline). Leave the `effort:` lines.
4. **Custom** — ask once per group; accept `opus`, `sonnet`, `haiku`, `inherit` or a full model ID (e.g. `claude-opus-5-5`), with an effort level.

### D — Apply

For each of the 17 core files in `.claude/agents/`, set the frontmatter `model:` and `effort:` lines according to the group map and the chosen strategy. Edit **only** those two lines inside the YAML frontmatter — never the body. Preserve each file's formatting and line endings.

### E — Report

Print the resulting 17-row table (agent → model and effort). Then remind the user:

- Project copies are local forks of the agent files: after a KAIROS update, re-copy the agents (or re-run `/kairos:setup` after materializing fresh copies) and re-apply.
- If copies were materialized from the plugin in B, the pipeline now runs on the **project** orchestrator: invoke `@orchestrator-agent` (bare name), not `@kairos:orchestrator-agent` — the scoped plugin orchestrator would route to the plugin's agents with the shipped models.
- A `model.` or `effort.` line in `.kairos-cfg/config` or the home folder's still outranks these frontmatter edits for the agents it covers. Delete the line if you want the frontmatter value to apply.
