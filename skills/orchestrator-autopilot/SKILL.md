---
name: orchestrator-autopilot
description: "Autopilot for orchestrator-agent: a run that goes from the start to a final confirmation without gates. What still stops it, how every risk row is decided or parked, the automatic fix rounds, the writes held back and the black box shown at the end. Read when the person picks Autopilot or says autopilot or pilota automatico, and at the first step of a resumed run whose run.md holds autonomy: autopilot."
---

# Orchestrator: autopilot

Read by `orchestrator-agent` only. Where this text and another rule differ under `autonomy: autopilot`, this text wins: it replaces the floor, the checkpoints, the meter and the gate continuation of [`orchestrator-autonomy`](../orchestrator-autonomy/SKILL.md), HITL steps 1c, 2, 2b and 5, and Step 8's open-points gate. Everything else (contract check, conflict scan, ledger writes, agent selection, `_tracking.md`) runs unchanged.

## 1. Turning it on

Per run only. A config or profile line never sets it: `autonomy: autopilot` there is an unknown value and reads `balanced`.

- A standalone phrase of the launch prompt, `autopilot` or `pilota automatico`, or the same typed at the Start Gate.
- Else the **Run mode** question, asked once per new run: in the same `AskUserQuestion` call as the Bug-Input Check's triage offer on a bug report, else as the area question, else alone before Impact Grounding (the checklist path included). Not asked on a resume, when the prompt already holds an autonomy phrase, or when the prompt says `decide each step`.
  - `question`: `"How should this run go?"`, `header`: `"Run mode"`
  - `★ With gates (Recommended)`: asks at gates and risk rows, as the `autonomy` setting says.
  - `Autopilot`: runs to the end, asks only what would change the issue or upset the work, writes no commit, label or comment, and ends with a confirmation.

**Decide each step** wins over autopilot: print `Autopilot is off: you asked to be stopped before each agent.` Once on, store `autonomy: autopilot` in `run.md`. `ask all` or `chiedi tutto` typed at any question turns it off for the rest of the run. Interrupting the session halts at once.

## 2. At the start

Asked as usual, because they come before anything is built: the folder and resume choices, the Gitignore check, the readiness question and interview, the XL size question, the Layered Mode cost question.

- With the launch phrase the Bug-Input Check runs the triage without asking. The Manual QA setting is not asked: read it as `yes` for this run and write no file. The Loop Policy prompt is not shown.
- The Start Gate prints the pipeline with `Autonomy: autopilot` and does not ask. It asks as usual when the issue could not be read, the impact assessment failed or the pipeline is empty.
- When `git status --porcelain` lists a path at the Start Gate that is outside `.kairos/`, not a triage patch path and not the `.gitignore` line Step 0c added, ask once (`header`: `"Dirty tree"`): `★ Stop, I commit first (Recommended)`, because the run's changes could not be told apart from yours, or `Start anyway`.

## 3. What still stops the run

Ask the person, with the question the normal rules would ask, when any of these holds. After the answer the run goes on in autopilot.

1. A premise refutation; a triage with `reproduced` or `root_cause_found` not `yes`, or `recommended_entry: not-a-defect`.
2. A change to what was agreed: an `AC-n` changed or dropped, an out-of-scope item touched, a contract change the architecture said was none, a Decision or Constraint conflict row.
3. A check only a person can run before anything is built (`BLOCKING — before build`).
4. A data migration or rollback row rated `high` or `critical`, or any destructive or irreversible act.
5. A `high` or `critical` security row whose Fix is empty or a choice, at a gate before the first implementer call.
6. A `blocked` status, a contract check that fails after its retry, a stalled run, a Layered Mode `Contract divergence` row, a triage patch that does not match what the triage reported.

## 4. Risk rows

Take the first line that fits. Nothing here is asked. A Fix is concrete when it is not empty and does not describe a choice (HITL step 2's test).

| Row | Outcome |
|---|---|
| on the stop list of section 3 | ask |
| `low`, and `Taste:`, except an `AC-n` without a covering test | Accept (a `low` `Extra:`, `Issue:`, `Design:` or `Unsure:` row is parked) |
| `Pre-existing:`, other than a security row of `medium` or more | Defer, with its `_findings.md` entry |
| `Extra:`, `Issue:`, `Design:`, `Unsure:` | park |
| Fix only names a manual case or retest already planned | Accept |
| concrete Fix, and any of: `high`, `critical`, a security row (`Pre-existing:` included), a reviewer row, an `AC-n` without a covering test, a declared `SECURITY`, `PRIVACY` or `COMPLIANCE` constraint | Mitigate now |
| any other concrete Fix | Accept |
| Fix describes a choice | Mitigate now with the preferred alternative, else the first, noted `(autopilot, provisional)`; ask instead when that alternative changes what section 3 point 2 names |
| Fix empty | park |

A security row is one of floor item 1 of the autonomy skill; `medium` or more is never accepted without the person.

**Park** = Disposition cell `Escalate`, one `open-questions.md` row `🔴 open` noted `parked by autopilot`, no `constraints.md` row and no follow-up question, so no agent halts on it. A parked row is not an Escalate stop signal.

Every decided or parked row goes into `run.md`'s `auto_decided` (id, agent, option, reason, state `standing`, `provisional` or `parked`) and one `_tracking.md` log line per gate: `<date> | <phase> | autopilot | R3 Mitigate now, R5 parked`. A `MUST` note ends `(auto-decided)`. The volume check, the second-surprise rule and drift levels do not apply. S0 and C are still computed and logged; they decide nothing.

## 5. Gates

Every whole-artifact gate, wave, recheck and plan continues, whatever `phase_gates`, `effort` and the artifact's status: no editor is opened and the plan's tests are all kept. Print one line, `▶️  <Phase> done, continuing to <next agent>.`, and keep the Decision Announcement. A continued review gate is an Approve: its `Mitigate now` rows go to the fix pass. `promptable: no` re-runs `architect-agent` once with its gaps; a second `no` asks. A failing test never asks; it is listed at the end. Neither does the uncertainty question of [`orchestrator-review`](../orchestrator-review/SKILL.md) §5: an open `Unsure:` row or `AC-n` gap goes to the black box.

## 6. Fix rounds

N is the `Auto-fix` of the issue's section, a number typed this run or the profile's, else 2, and never above 3. It applies at every effort.

- Review loop (4.3): set `loop_policy.review = { mode: auto, max_retries: N }`, also on `significant_rework`; Layered Mode keeps its ceiling of 2. An earlier exhausted loop of this run is not re-armed.
- After the review gate, run 4.5 once when any `MUST` row asks for it. Run it again when a recheck leaves a row that section 4 makes Mitigate now, while loop iterations plus fix passes are below N. So a run changes code after the first pass at most N times, plus one when the loop used all N and the review gate still asks for a fix.
- Stop looping on thrash. What is still open goes to the black box.

## 7. Held back

Write nothing outside `.kairos/` except the implementer's code, tests and changelog entry, and a kept triage patch (**Keep** without asking when `development` runs). No commit or push; no size label, tracker comment, issue write-back (a manual pipeline stays `manual_pipeline: pending` until after Confirm, on a resume too) , QA preparation or QA delivery; no documentation `write` call (the draft stays in `06b-documentation.md`), project summary or cleanup.

## 8. The black box

After the last phase, in place of Step 8 and before Step 10. Set `gate_pending: autopilot` and `run_status` stays `in_progress`. Write `## Black box` in `_tracking.md` and print it:

```
🛬 Autopilot finished: <Clean | Not clean: 1 high open, 1 AC not covered, 2 failing tests>
Decided for you (N): <id, the row in product words, what was chosen, why>
Uncertain (M): <provisional choices with the alternative not taken; parked rows; what is still open after the fix rounds; reviews skipped; what a reviewer could not verify>
Not written: <documentation draft, QA plan delivery, browser run of <n> checks, issue pipeline block, size label>
Changed, not committed: <files>
To set by hand: <variables and secrets named in 03-implementation.md's Needs your attention; leave the line out when none>
```

`Clean` needs no open `high` or `critical` row (a parked one is open), no `AC-n` gap and no failing test. A security row of `medium` or more that was not fixed is always listed under Uncertain, and so is every `tracked secret` row, fixed or not, with the rotation a person owes. Print every uncertainty. Past 15 decisions, print the `Mitigate now` and `high` ones and count the rest; the section holds them all.

Then ask one `AskUserQuestion` (`header`: `"Autopilot"`, `"Confirm the run?"`), marking one option by the Recommendation rule: **Go through the uncertainties** when M is above 0, else **Confirm**.

- **Go through the uncertainties**: one question each, as the open-points gate of [`orchestrator-closeout`](../orchestrator-closeout/SKILL.md) words them: keep what was decided, take another alternative, or ship with it (`_findings.md`).
- **Confirm**: the decisions stand and the uncertainties stay recorded as they are.
- **Change a decision**: the person names ids; ask each row again with its normal options.
- **Stop here**: leave it unconfirmed (`run_status: stopped`); the changes stay uncommitted and a resume shows the black box again. **Stop pipeline** earlier in the run prints the black box too, with no question.

An answer that needs code writes a `MUST — from closing` row: run 4.5 and its recheck once, then show the black box again. Log every answer in `asked.md`.

**After Confirm** autopilot is over (`autonomy: balanced` in `run.md`, `gate_pending: "-"`). Offer what was held back through its normal question, only where there is something to deliver: the documentation gate and `step: write`, the QA preparation and QA Delivery questions, the Issue Write-back, the size label (one yes or no). Then Step 10 as written.
