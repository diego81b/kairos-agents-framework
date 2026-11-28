---
name: orchestrator-profiles
description: "Standing pipeline profiles for orchestrator-agent: the profile.* keys of the project's .kairos-cfg/config, which profile a run takes, how its skip, add, areas, effort and auto-fix lines rank against the issue's section, the prompt and the facts, and what the Start Gate prints. Read at Step 0e when the project config holds a profile. key."
---

# Orchestrator: profiles

Text moved out of `orchestrator-agent`, which names the point where it applies. Terms such as `overrides`, `areas`, `corrected`, `Add:` and `run.md` keep the meaning they have there. A profile is a pipeline shape a team wants on most of its runs ("backend work: no QA plan, no documentation"), written once in the project's `config` so nobody retypes it in every issue. It is a set of overrides of the lowest rank: derivation stays on, every rule still fires, and a person's words for this issue or this run always win.

## 1. The keys

Project `.kairos-cfg/config` only. A home file's `profile.` lines are not read: an agent set written for one repository would land on repositories that lack those agents' preconditions. All lines are optional.

```
profile.default: backend
profile.backend.skip: qa-plan, documentation
profile.backend.add: security-reviewer
profile.backend.areas: analysis, development, review
profile.backend.effort: medium
profile.backend.auto-fix: 1
```

- A name is made of `a-z0-9_-`. `skip` and `add` take agent names with or without the `-agent` suffix, the same names as `Skip:` and `Add:` in the issue's block, and mean the same thing, with the two rules of section 3. `areas` takes the words of `Areas:`. `effort` takes `simple_fix`, `medium` or `significant_rework`. `auto-fix` takes an integer from 0 to 5.
- A line that cannot be used (an unknown field, an unknown agent, a value outside the list, a name in both `skip` and `add` of one profile, a `profile.default` that names no defined profile) is reported once, naming the file and the key, and counts as missing. A name in both lists is dropped from both.
- No profile line can set `autonomy`, `manual-qa`, `qa-dir`, a model, `cleanup` or `project-summary`. The floor of [`orchestrator-autonomy`](../orchestrator-autonomy/SKILL.md) is not configurable, and a profile never changes how many questions are asked.

## 2. Which profile a run takes

Decided once, at the point the stub names. First match wins:

1. **A pipeline that already exists.** The issue's section is a checklist, the manual pipeline built a checklist, `derivation` is off, or this is a resumed run or **Run the remaining areas**: no profile is applied, and `run.md`'s `profile` and the overrides it holds stand. When a profile would have applied, print one line: `Profile <name> not applied: <issue key, or "this run"> already has a pipeline.` **Start a new run** selects again, as a fresh run does.
2. **The prompt.** `profile <name>` or `no profile` / `senza profilo`, whole words, case-insensitive, in the text typed to start this run and nowhere else (never the issue, a caller's proposal or an agent's output). An unknown name is reported in one line and the next step runs.
3. **`profile.default`.**
4. **One profile defined:** that one.
5. **Two or more, no default:** one question, header `Profile`, options the profile names and `None` (more than three: print the names as a menu and wait for a typed reply). On a fast start the question is not asked: take none, and say so in the `Profile:` line.

Write `profile: <name>|none` in `run.md`. Log `<date> | start | profile | <name> (default | prompt | asked | only one) | <the lines applied>` in `_tracking.md`'s `## Log`.

## 3. How the lines apply

The profile fills what the issue's override block, the prompt and the facts left empty, at a rank below each of them. It never sets `corrected`, so the Issue Write-back never offers a profile line as the issue's own, and a correction typed at the Start Gate or a later gate is a run override stored in `run.md`, never written back into the config (the orchestrator writes only inside `.kairos/`).

| Line | What it does | What outranks it |
|---|---|---|
| `skip` | each agent joins `overrides.skip` | an `Add:` of that agent in the issue's block, the inline section or a correction typed for the run: the agent leaves `skip` |
| `add` | each agent joins `overrides.add`, only when its area is in `areas` | a `Skip:` of that agent in the issue's block or a typed correction: it leaves `add`. A profile never widens `areas`, so `analizziamo` on a `backend` profile that adds `security-reviewer` runs no reviewer |
| `areas` | answers the Area Selection question in advance, as a Run Intent phrase does, and is a per-run intent | the issue's `Areas:`, the checklist path, a Run Intent phrase, an approved `quick-fix` triage; it comes before the question and after all four |
| `effort` | stands in for an `Effort:` line in Effort Resolution | the issue's `Effort:` and `Size:` lines. The Start Gate says `Effort: medium from profile backend (measured: significant_rework)` when the measurement differs, so a forced effort is never silent |
| `auto-fix` | sets `template_loop_policy` as an `Auto-fix:` line does | the issue's `Auto-fix:` line |

**A skip is never silent.** A profile may skip an agent whose rule fires. Where the decision is announced (the Start Gate for a Step 0e agent, the gate before it for a later one), the line names the profile and the rule that would have run it: `⏭️ security-reviewer-agent — skipped by profile backend (the rule would run it: auth in domains)`. A skip of an agent whose area is not in `areas`, or whose rule would not fire, prints nothing.

## 4. The Start Gate

Under the `Areas` and `Effort` lines print one line: `Profile: backend (default)`, `Profile: backend (from your prompt)`, `Profile: backend (asked)`, `Profile: none (2 defined, no default)` or the not-applied line of section 2. After it, in one line, what the profile set (`skip qa-plan, documentation · add security-reviewer · effort medium`). When the profile gave no value to a line it prints nothing. A profile that set nothing the run used (every key empty or outranked) prints `Profile: backend (set nothing for this run)`.
