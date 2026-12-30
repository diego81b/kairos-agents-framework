---
name: orchestrator-autonomy
description: "Autonomy for orchestrator-agent: the dial, the attention meter (criticality C and unsupervised load U), which rows and gates the orchestrator may decide without asking, the floor and fixed guards that are always asked, drift, and how every decision is traced and reverted. Read right after `00b-impact.md` passes the contract check (Step 0e), at the Start Gate when no impact assessment ran, and at any Risk Disposition Loop or gate when `autonomy` is not `ask`."
---

# Orchestrator autonomy

Read by `orchestrator-agent` only. It decides how many questions a run asks. It never decides anything the `(Recommended)` option was not already going to say: step 2 of the HITL sequence derives that option mechanically from the row, and auto-decision executes that result when nothing below stops it. No new judgment, so no new way to be wrong; only who clicks changes.

## 1. The dial

`autonomy` is one of `ask`, `shadow`, `balanced`, `trust`. Resolve it once, at the point section 3 computes S0 (normally in Step 0e, otherwise Step 0f), in this order: a phrase of the launch prompt (`chiedi tutto` or `ask all` gives `ask`; `fidati` or `trust` gives `trust`), then the `autonomy:` line of the project's `.kairos-cfg/config` (project folder only, never the home folder), then `balanced`. A saved `## KAIROS Pipeline` carries no autonomy line and never overrides the prompt. An unknown value reads as `balanced` and is named in the Start Gate line. A phrase counts only when it stands alone (a whole line, or a clause between commas or semicolons): `trust` inside a sentence sets nothing. The config line is exactly `autonomy: <value>`, the value trimmed and case-insensitive.

| Value | T | Behaviour |
|---|---|---|
| `ask` | 0 | Today's behaviour. No meter, no auto-decision, nothing from this skill. |
| `shadow` | 30 | Behaves exactly as `ask`, decides nothing, but computes S0, C and U at every decision and appends `shadow:` log lines (below). Opt-in, for calibration. |
| `balanced` | 30 | Default. Sections 4 to 7. |
| `trust` | 42 | As `balanced`, with the higher threshold. |

The first cut was 24 and 36. Three real v10 runs on one auth-heavy project (S0 5, 12 and 22), all on `shadow`, answered 76 of 77 questions with the `(Recommended)` option, and the run with S0 22 had a room of 2, so nothing it asked could have been decided. 30 and 42 keep the same 12 points between the two values. Still a first cut: three runs, one project.

A fifth value, `autopilot`, is per run only and has its own rules in [`orchestrator-autopilot`](../orchestrator-autopilot/SKILL.md): where they differ from this skill, they win. Once chosen at the start it is the resolved value: the order above never replaces it.

`ask all`, `chiedi tutto`, `every gate` or `ogni gate` typed at any gate sets `autonomy: ask` for the rest of the run (and, for the two gate phrases, what the gate-setting correction already does). The Start Gate's **Change the pipeline** accepts the same words and `balanced`, `trust`, `shadow`. Interrupting the session halts at once.

## 2. The floor: always asked, whatever the dial says

1. Security rows rated `medium` or more: every row of `04b-security-review.md`, a `code-reviewer-agent` row marked `(security, tracked secret)`, and an `architect-agent` row listed in `02-architecture.md`'s `threat_rows` (a threat-model row is a security row whichever agent wrote it; Scheduler #710 auto-accepted a signed-out access row R6 at the architecture gate because only the agent's name was checked). A `low` security row keeps the automatic Accept: three were accepted in the first real runs and none came back.
2. Premise refutation rows.
3. Escalate rows, and their follow-up question. Exception: an Escalate linked to a question already open (step 2 of the Risk Disposition Loop) asks nothing, costs no U and is logged as a link.
4. Decision conflict and Constraint conflict rows (step 1b), and any row or answer that changes scope (a `Scope:` decision) or a product decision.
5. A Layered Mode `Contract divergence` row, and the Layered Mode cost question.
6. Anything written outside `.kairos/` or posted to a tracker: the documentation draft (unless it lists no file, section 6), the issue write-back, the QA preparation and QA delivery, the project summary, the size label or size comment, the Keep or Discard question about a triage test patch ([`orchestrator-repro-patch`](../orchestrator-repro-patch/SKILL.md)).
7. Destructive or irreversible acts: the phase-file cleanup (unless the person's own `cleanup:` setting answers it, which is a standing human answer and not a dial decision), a data migration or rollback row rated `high`.
8. Failure states: a review loop exhausted with a `Work:` row of `high` or `critical` impact or an `AC-n` gap still standing, an `Unsure:` row kept open or an `AC-n` gap at the review gate ([`orchestrator-review`](../orchestrator-review/SKILL.md) §5), a stalled run, a failed contract check, a failing test other than a `Known failure:` decision row.
9. A `critical` row of any agent.
10. A row of `medium` impact or more that names a constraint of a category the person declared (`SECURITY`, `PRIVACY`, `COMPLIANCE`): it skips the `quick_fix_mode` widening too. And every row of `medium` impact or more at the architecture and plan gates while `domains` hold `auth` or `db`.
11. A `test-verifier-agent` row that names an `AC-n` with no covering test and no `VERIFICATION` row. It skips the automatic Accept of `low` rows and the `quick_fix_mode` widening too, at every dial value.
12. The readiness question of Step 0e (`Interview first`, `Proceed as written`, `Stop here`) and the interview questions ([`orchestrator-readiness`](../orchestrator-readiness/SKILL.md)).
13. A reviewer row of cause `Extra:`, `Issue:`, `Design:` or `Unsure:`, `low` ones included: it skips both automatic Accepts and the auto-decision at every dial value ([`orchestrator-review`](../orchestrator-review/SKILL.md) §2).
14. The build precondition question (Phase 3, before the first implementer call): a `BLOCKING — before build` row is a check only a person can run, so no meter value answers it.

Fixed checkpoints, asked even when `on_signal` would continue: the Start Gate; the implementation plan gate for `significant_rework` (a `simple_fix` or `medium` plan may continue, section 6); the closing question and the open-points gate of Step 8 ([`orchestrator-closeout`](../orchestrator-closeout/SKILL.md)). No dial value of the table above lifts the floor or a checkpoint, and no value, `autopilot` included, closes a run without a human answer.

## 3. The attention meter

Two numbers per run, kept in `run.md` under `attention`, with `counted`, the list of what C already holds:

- **C, criticality.** Starts at S0 and only grows.
- **U, unsupervised load.** Grows with every decision taken without the person. Resets to 0 when the person answers a gate with a real choice (any answer other than Approve on a gate the rules would have continued, any disposition, any Escalate follow-up).

**Rule:** the run may decide on its own while `C + U < T`. At or over T it asks, and the answer resets U, never C. The room is `T - C - U`. A light issue flows through, a heavy one asks almost everything, and a surprise raises C and shrinks the room on the spot. Every figure here is a first cut with no outcome behind it; `shadow` exists to calibrate them.

**S0, the Work Score**, computed once, right after `00b-impact.md` passes the contract check (Step 0e) and before its rows are dispositioned, so those rows can be auto-decided; at the Start Gate (Step 0f) when no impact assessment ran. It uses the facts that exist then (a fact that is absent adds 0, and the Start Gate line says `no impact assessment`). Step 0f reuses the stored values and recomputes only after a re-run of the assessment, which can change size, domains and risk counts:

| Axis | Points | Source |
|---|---|---|
| Footprint | size `XS` 0, `S` 1, `M` 3, `L` 5, `XL` 8 | `00b-impact.md` `size` |
| Reach | +1 per domain beyond the first; +3 for each of `auth` and `db`; +3 `contract_change: yes`; +2 `test_suite: no` | `00b-impact.md` frontmatter |
| Uncertainty | +2 per fact reported `unknown`; +1 per `Open` row (cap 4); +3 when `readiness` is `waived` | `00b-impact.md`, `run.md` |
| Hazard | its risk rows: `critical` 4, `high` 2, `medium` 1; cap 8 | `00b-impact.md` `risk_counts` |

S0 is a measure of how much work and how uncertain, not a predictor of rework.

**C grows with** (one `attention | C +2 | <reason>` log line each, or the `attention: C +<n> (<ids>)` key of the gate's own line): a risk, issue or finding row of `medium` or more raised after the start (`medium` +1, `high` +2); an `AC-n` changed +2, dropped +4; a file written outside the approved plan +1 each (cap 4 per pass); a new domain +3; a contract change the architecture said was none +4; each fix pass after the first +2; a fix pass larger than 30 percent of the diff under review +2; a `Scope:` row +1 when the person took the `(Recommended)` option unchanged and +2 when they chose another (the `Scope:` row an Escalate answer writes is not counted again: [`orchestrator-review`](../orchestrator-review/SKILL.md) §2); an `Issue:`, `Design:` or `Unsure:` review row +2; a `revert` +3; an answer that is not the `(Recommended)` option +1; a Request changes +2.

**U grows with:** a row decided without asking (`low` 1, `medium` 2, `high` 4); a gate continued without asking (release plan 2, architecture 4, implementation plan 3, review 5, documentation draft with no file 1, bug triage or requirements 2). Waves continued by HITL step 1c cost nothing: they keep their own rule.

**When C is counted.** The meter is the `c` value in `run.md`; a log line or a gate key only reports it. It is written at two points:

1. **Before anything is decided**, as the first act of section 4, of section 6 and of section 8: read the tables of this gate's artifacts, plus any earlier phase artifact `counted` does not name yet, and add what `counted` does not hold yet: each row of `medium` or more (`high` and `critical` both +2), each changed or dropped `AC-n`, each fix pass, each file outside the plan. Write the new `c` and `counted` to `run.md` before the first decision.
2. **At HITL step 5b**, what the answers created (an answer that is not the `(Recommended)` option, a `Scope:` row, a Request changes, a revert), plus anything of point 1 a gate did not reach. The gate's `attention: C +<n>` key reports everything added at this gate, both points together.

Entries of `counted` name the artifact file and, for a rewritten one, the pass, because row ids repeat across phases, rechecks and rewrites: `02 R1`, `02#2 R1`, `04 I1`, `04-recheck-p3 I1`, `AC-3 dropped`, `pass 2`, a file path. An artifact with no row to count is entered as `02 none`. Counting twice adds nothing, and neither does a row that describes what a counted one already does, or is marked a duplicate of it; an equal id alone never makes two rows the same. Rows of `00b-impact.md` are in S0 (Hazard) and never counted again here.

Every C event and U cost is one `_tracking.md` log line, and the next gate that asks sums them in its digest.

## 4. Row auto-decision

HITL step 2 reads this section once, before it asks anything, when `autonomy` is `balanced` or `trust`. Count first (section 3, point 1): a `c` carried over from an earlier gate decides nothing. The rows of `00b-impact.md` are eligible: S0 and the meter already exist when step 2 runs on them. The existing automatic Accept of `low` rows and the `quick_fix_mode` widening stay as they are, cost no U, and run first, except for a row of floor item 10 or 11, which the widening skips (item 11 also the `low` rule).

A remaining row is decided without asking only when **all** hold: no floor item of section 2 applies; `C + U + cost < T`, with the row's U cost counted first; the row is not a Premise row; the mechanical `(Recommended)` option of step 2 is not Escalate (a Fix that is empty or describes a choice); and the row is **self-contained**: it cites a `file:line` or a section of an artifact, its Fix is one concrete action touching at most three files, it leans on no other row of the same gate and on no open question (`see R4`, `depends on Q2`), and the author's `Needs your attention` line names nothing. A row that fails any of these goes to the prompt loop exactly as today, whatever its impact. When `autonomy` is `balanced` or `trust` and a row of `medium` impact or more is asked although its agent's cell below is Accept or Mitigate now, append one `_tracking.md` log line `asked: R3 - <first failing condition>`, the reason being one of `floor <item number>`, `room <T-C-U-cost>`, `not self-contained (<which clause>)`, `recommendation differs from table cell`, `premise`. Rows whose cell is `ask` are not logged. The digest counts them in one clause (`Asked, though the table allows: 3`).

The result is the agent's cell below, and it is taken only when it equals the mechanical recommendation. Where they differ, ask.

| Agent | `medium` | `high` (never `critical`) |
|---|---|---|
| `pm-agent`, `architect-agent` | Accept | ask |
| `implementer-*` plan risks | Accept | Mitigate now |
| `impact-assessment-agent` | Accept | Mitigate now |
| `code-reviewer-agent`, `test-verifier-agent` | ask (never auto-Accepted: the person agreed with Accept on 1 reviewer `medium` row in 8) | ask |
| `security-reviewer-agent` | ask | ask |
| `qa-plan-agent` | Accept, except `open question` and `automatable gap` rows (ask) | ask |
| `release-planner-agent` | Accept | Mitigate now, ask when the row is about a migration or rollback |
| `documentation-agent` | Accept | ask |

**Carried rows.** A row whose Description names a constraint `Cn` or decision `Dn` already in the ledger, whose mechanical `(Recommended)` option is **Accept**, and whose Fix adds no file, case or alternative beyond that row, is decided **Accept** whatever the room, at U cost 1: the ledger row already binds the implementer, so Accept changes nothing, and the same risk raised by the next agent is not asked again. Never for a row any floor item of section 2 holds, item 10 included. Log `carried: R3 Accept (C8)`. In three real runs one SQL-test risk came back as a new row at four gates, bound by `C8` each time.

A row decided here is written exactly as the person's pick would have been (Disposition cell, ledger row), with two differences: the ledger note ends `(auto-decided)` (`MUST — from 03 R2 (auto-decided)`), and an entry goes into `run.md`'s `auto_decided`. A fix pass started by an auto Mitigate now counts against the run's auto-fix budget.

**Cost shown where it is chosen.** A **Mitigate now** option whose Fix names files says what it touches in its description: `Fix touches 3 files, 2 outside the approved plan`. A person who still chooses it is not overruled; C grows by the files.

**Volume check.** More than 5 rows decided at one gate means something is off: undo them all (they are rows of that gate only, so nothing has been consumed), ask that whole batch, and log `auto stopped: volume, 7 rows`.

## 5. Drift

**Baseline** = what a person last approved. Record it in `run.md` when S0 is computed (`size`, `effort`, `domains`, the files `00b-impact.md` names, the number of `AC-n`, `contract_change`, the `Scope Contract` of `00d-interview.md` when there is one, and C), replace the file list with the plan's at the approval of the implementation plan gate, and replace the whole baseline only on **Accept and re-measure**. Measured against the declared size instead, the alarm would fire almost every run: growth past the declared size is the norm.

**Measure** after the impact assessment, at the plan (3a), at the last wave, at the review gate and after each fix pass, from numbers already in artifacts: production files in the plan and in `## Files Written` (the `Kind` column; `code` rows count), files on neither plan list, plan files absent from `02-architecture.md`, `AC-n` states in `_tracking.md`, `Scope:` decisions, `contract_change` in the diff.

The C thresholds below skip rows and answers a person decided at a gate (those are supervised, and the meter already holds them): a row is a person's only when the person answered it, never one accepted or decided without asking. So read them after step 2 has resolved the gate's rows.

- **Yellow**: C rose 6 or more since the baseline, or one soft fact: a file outside the approved plan, a `Scope:` row, an `AC-n` changed. None of the gates of section 6 continues while it holds (the base rules of HITL steps 1c and 2b are unchanged); rows may still be decided inside the room. It clears when a person answers a gate whose digest carried the drift line with anything but **Stop pipeline**: that answer sets the baseline's C to the current C and closes the soft facts; the rest of the baseline stays. Without this, C only grows and the level would stay yellow from the first `medium` row to the release plan.
- **Red**: C rose 8 or more since the baseline, or one binary fact: an out-of-scope item touched, an `AC-n` dropped, a contract change the architecture said was none. The room is zero, no gate continues (base rules included) and the current gate asks the drift question first.

Held in `run.md` as `drift: green | yellow | red`. A change of level is one log line (`drift | green to yellow | plan lists 6 production files, approved 2`). A size declared higher than the work is only a line in the digest.

**The drift question** states what moved in plain words with the numbers and the artifact each came from, and offers: **Accept and re-measure** (Recommended when the added work follows from an answer the person gave; re-runs `impact-assessment-agent` with the new facts, which re-derives the pipeline and updates the `size:` label, runs the delta interview of [`orchestrator-readiness`](../orchestrator-readiness/SKILL.md) §5 when the run has a Scope Contract, then sets the new baseline; only at a gate, never inside a wave), **Cut it back** (a Request changes at the current phase with the out-of-scope items as feedback), **Split it** (the extra work becomes `_findings.md` entries, a `Scope:` decision cuts it from this run, the baseline stays), **Stop pipeline**. With the dial at `ask` a red level only prints the drift line.

## 6. Gates that may continue

Beyond HITL step 1c (waves) and step 2b (bug triage, requirements, last wave), `balanced` and `trust` let these continue, each only when `phase_gates` is `on_signal` and `C + U + cost < T`, and none when drift is yellow or red or a floor item holds. Count first (section 3, point 1). A continued gate runs every check a gate runs (step 0, step 1b, step 2) and logs as step 2b does, adding `rule:` with the sum. Like step 2b, it sets `gate_pending` back to `-` in the same `run.md` edit as the next `in_flight` entry.

1. **Release plan** (`06-deployment-plan.md`): status not `blocked`, no row asked at step 2, nothing about a migration or rollback rated `high`.
2. **Architecture** (`02-architecture.md`): `promptable: yes`, `effort` not `significant_rework`, `contract_change` none, `domains` hold no `db` or `auth`, and the phase added no open question, `Scope:` decision or `BLOCKING` constraint.
3. **Implementation plan** (3a), `simple_fix` and `medium`: step 2 asked nothing, no Escalate stands, the plan has no `## Test Decision` that skips tests, every `code` file is on the impact assessment's surface, every `🔴 open` `MUST` row of `constraints.md` is named by its id in the plan (a plan that missed one was the one change a person made at a plan gate that no row had flagged), Layered Mode is not chosen. The plan is not opened in the editor, and the log line names its path. `significant_rework` always asks here.
4. **Review gate**, `simple_fix` and `medium` only: no row remains to ask, no wave artifact's `status`, as recomputed by [`orchestrator-review`](../orchestrator-review/SKILL.md) §7, is still a blocking one, and no `AC-n` is a gap. Never for `significant_rework`.
5. **Documentation draft** (`06b-documentation.md`), not `significant_rework`: `files_to_write: 0` in its frontmatter (an absent key asks) and no row asked at step 2. Nothing is written outside `.kairos/`, so floor item 6 holds nothing; the `write` call is skipped and `docs_written` stays `no`.

Stay `ask` always: a documentation draft that lists a file, the QA plan gate (a plan with `delivery: none` still shows its gate), the question before a browser run (it changes data on a site), any gate with a floor item.

## 7. Tracing and revert

Nothing decided here is hidden.

- **Log keys.** A row decision adds `auto-decided: R3 Accept, R5 Mitigate now (rule: <agent> <impact>, concrete fix; C 11 + U 2 + cost 6 < 30)` beside `auto-accepted` and `off-recommendation`. A guard that stops the run is `auto stopped: <reason>, <n> rows`. A continued gate keeps its existing line and adds `rule:`. The sum comes from the count written at this gate: a decision that cannot state it is not taken, and the gate asks.
- **`## Status`** of `_tracking.md` gains one line: `**Autonomy:** balanced · attention C 9 (S0 6, +3), U 5, room 10 · drift green · auto-decided 4`. The number is counted from `run.md`'s `auto_decided` (entries with `state: standing`) each time the line is rewritten, never carried over or added up by hand; the `## Auto-decisions` rows, the Digest and the closing summary use the same count. At `ask` it reads `**Autonomy:** ask`.
- **`## Auto-decisions`**, a derived section of `_tracking.md`: id, agent, the row in plain words, the option taken, the rule, state (`standing` or `reverted`). Rewritten from one read of `run.md`'s `auto_decided` and the ledger, like the other derived sections.
- **Digest.** The next gate that asks prints up to three lines of what was decided for the person since the last gate (`Decided for you: R3 Accept (low risk, concrete fix) ...`), then the `asked:` count of section 4 in one clause, and the closing summary lists all.
- **Revert.** Free text `revert R3` or `annulla R3` at any gate reopens that row at the current gate, while the phase that consumed it has not run: clear its Disposition cell, delete the ledger row the decision wrote, mark the `auto_decided` entry `reverted`, ask the row normally. After that phase has run it is logged as an `after run` line and the person uses Request changes at that phase's gate. A revert costs C +3 and makes the agent's rows ask for the rest of the run (log it).
- **Second surprise.** A second revert, off-recommendation answer or Request changes in the same run sets `autonomy: ask` for the rest of it; log `auto stopped: trust lost`.
- **Metrics**, read by a person from the logs: asked gates per run, guard stops per run, rework after a continued gate, `revert` count and `off-recommendation` per agent. A rule whose agent shows a late catch or a revert on more than one decision in ten should be cut.

## 8. Shadow

At every point where `balanced` would have decided a row or continued a gate, `shadow` asks as `ask` does and appends `shadow | would auto-decide R3 Accept, cost 2, room 14` (or `shadow | would continue <gate>, cost 3, room 9`) to the log, then, once the person answers, `shadow | person chose Mitigate now` when the answer differs. S0, C and U are computed and written as under `balanced`, the count of section 3 included, so the lines carry the calibration data the figures above lack.
