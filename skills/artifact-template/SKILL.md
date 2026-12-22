---
description: Shared body skeleton for every KAIROS phase artifact — the mandatory Summary head block that makes a gate readable in seconds, and the fixed column sets for any table the orchestrator's Risk Disposition Loop parses. Invoked by every agent that writes a .kairos/ phase artifact.
---

# Artifact Template

Shared reference for `context-extractor-agent`, `impact-assessment-agent`, `bug-triage-agent`, `pm-agent`, `architect-agent`, `implementer-tdd-agent`, `implementer-coder-agent`, `implementer-lead-agent`, `code-reviewer-agent`, `security-reviewer-agent`, `test-verifier-agent`, `qa-plan-agent`, `release-planner-agent`, `documentation-agent`, `retrospective-agent`, `improvement-advisor-agent`, and `dependency-audit-agent`.

Every phase artifact has two readers with opposite needs. The human at the HITL gate wants to know in ten seconds what happened and whether to approve. The next agent needs the full data model, the complete API contracts, the whole issues table as prompt input. Cutting detail to serve the first reader breaks the second one. This skill layers instead: a fixed head block that answers the gate, and everything else below it, unchanged.

It governs four things only — the head block, the column sets of Disposition tables, the Ledger Update block a reviewer returns instead of writing the ledger in a review wave (§5), and how a row is worded when a person has to answer it (§6). Each agent's own Output Format section stays the source of truth for its frontmatter and for every detail section it emits.

## 1. The Summary block

Every artifact body opens with `# <Phase> — <feature_folder>`, the folder name copied as it is: it carries the issue key and the slug, so a reader who has the file open knows which issue it belongs to without looking at its path. `## Summary` follows as the first section, and nothing else comes before the phase's own sections. Five bold labels, in this order, one line each, always all five present (a reviewer adds a sixth after `Open`, section 7):

```markdown
## Summary
**What:** <what this phase produced, one line>
**Decision:** <the one choice this phase made, or `none — analysis only`>
**Needs your attention:** <row IDs of every critical/high row, or `nothing above medium`>
**Open:** <ledger IDs of the questions this phase leaves open, or `none`>
**Next:** <next agent, or `end of pipeline`, or `stop — <reason>`>
```

Rules:

- **Seven lines maximum**, heading included (a reviewer's six labels plus the heading make seven). This block is what the orchestrator prints at the gate (HITL step 3), which is capped at ~7 lines. A block that runs long defeats its own purpose.
- **`Needs your attention` carries row IDs, never restated descriptions** — `R1, R3 — see Risks` or `F2 — see Findings`. The Risk Disposition Loop edits those rows after this file is written; a restated description drifts out of sync the moment it does, and a reader who wants the detail is one scroll away. Cap at three IDs, then `and N more`. Write `nothing above medium` when no row is `critical` or `high`, or `none` when the phase has no Impact-rated table at all — never leave the line out.
- **`Open` carries `ledger/open-questions.md` row IDs**, never restated questions and never IDs invented locally — `Q3, Q7 — see ledger`. That file is the authoritative list; a question this phase raised has a row there before this line names it. Cap at three IDs, then `and N more`. Write `none` when this phase left nothing open — never leave the line out. (`impact-assessment-agent` is the one exception: it runs before the ledger exists and names its own `## Open Questions` table's IDs instead.)
- **An open point written in prose but not in `open-questions.md` does not exist.** This is the rule that makes the line above honest. A question raised in a paragraph of the body, and nowhere else, is invisible to every later phase, to the orchestrator's end-of-run ledger audit, and to `_tracking.md` — it reaches nobody. Before writing the Summary, check that every unresolved question the body raises has a ledger row; raise the row if it doesn't, then name it here.
- **`Decision` is the phase's own choice**, not a summary of the work: the selected architecture option, the effort classification, the pass/fail verdict, the chosen deployment strategy. Phases that only observe (`context-extractor`, `retrospective`) write `none — analysis only`.
- **`Next` is the only place the successor is named.** Name the agent that runs after this one; when the phase is terminal (`release-planner`, `documentation`), write `end of pipeline`; when the phase's own `status` blocks advancement, write `stop — <one-clause reason>`. No frontmatter field duplicates it — the orchestrator derives the next phase from which artifacts exist, not from a field the artifact declares about itself.
- Write the block **last**, after the body is complete and the tallies are final — it describes what the artifact actually says, not what you set out to write.
- **A cumulative artifact gets a cumulative Summary.** `03-implementation.md` is rewritten by every wave, loop iteration and re-run, and each rewrite carries the rest of the file forward — so the Summary must too. It describes the feature's state across every pass, with the current pass named at the end of `What`, never only the pass that happens to write it last: the orchestrator prints it verbatim at the gate, and a per-pass Summary on a cumulative file tells the human only what the last wave did.

The heading rule also covers the files that carry no Summary (the three ledger files, `03-contracts.md`, `03-layer-<layer>.md`, `03-verify.md`). It does not cover text that leaves the run (`_qa-file.md`, `_qa-comment.md`, `_issues.md`, `_findings.md`, `_project-summary.md`), whose headings are written for their own reader, the project-wide files (`_lessons.md`, `_tech-debt.md`, `_qa-regression.md`, `_improvement-advisory.md`, ADRs), which belong to no one issue, or `run.md`.

## 2. Disposition table columns

Any table the orchestrator's Risk Disposition Loop walks row by row must carry exactly one of the column sets below, spelled exactly as written. The loop reads these tables by their `Disposition` column, wherever they sit in the body — this skill fixes the columns, not the position. Keep each table where its own agent's Output Format puts it.

**Standard (five columns)** — Risks, Issues, Findings, Contract Drift, Documentation Gaps, Flagged Conflicts:

```markdown
| ID | Description | Impact | Mitigation/Fix | Disposition |
```

The fourth column is `Mitigation/Fix` in every phase, whatever the table is named. `Mitigation` alone and `Fix` alone are not variants of it — the orchestrator's Constraint & Decision Conflict Scan appends rows written against this exact header, and a table that spells it differently ends up internally inconsistent the first time that scan fires.

**Extended (seven columns)** — `test-verifier-agent` only:

```markdown
| ID | Category | File:Line | Description | Impact | Mitigation/Fix | Disposition |
```

Leading columns before `Description` are the extension point. The last three columns stay `Impact | Mitigation/Fix | Disposition`, in that order, in every variant.

**Secondary (four columns)** — `impact-assessment-agent`'s Open Questions:

```markdown
| ID | Description | Why it matters | Disposition |
```

In all three shapes: leave every `Disposition` cell empty in your own output. The orchestrator's Risk Disposition Loop fills it from the human's per-row choice; when running standalone, the human does at the gate.

**Row overflow.** When a row's reasoning doesn't fit one line, keep a one-line `Description` ending in a "see below" pointer and add a short prose paragraph immediately under the table for that row. The table itself always keeps its own column count — the loop parses it either way, and the paragraph is what the loop's on-demand explain trigger reads from.

## 3. Detail sections

Everything after the Summary block is the phase's own. Section names, order, and depth come from that agent's Output Format section and are not constrained here. This skill adds a head, it does not reshape the body.

## 4. Exemptions

| Artifact | Exempt from | Why |
|----------|-------------|-----|
| `_tracking.md` (orchestrator-written) | §1 Summary | It is already a whole-pipeline summary, built from every artifact's own Summary; a summary of a summary adds nothing. |
| `retrospective-agent`'s Friction Points table | §2 columns | It has no `Disposition` column — nothing downstream reads it; it is the evidence trail for the lessons below it. |
| `improvement-advisor-agent`'s ADR files | §1 Summary | ADRs are a fixed external format (Status/Context/Decision/Consequences), not a phase artifact behind a gate. Its `_improvement-advisory.md` is not exempt. |
| `implementer-lead-agent`'s `03-contracts.md` and `03-verify.md`, and each layer agent's `03-layer-<layer>.md` (Layered Mode) | §1 Summary | Supporting artifacts, not gated phase outputs: `03-contracts.md` is the lead's contracts, `03-layer-<layer>.md` is one layer agent's report and `03-verify.md` is the lead's verification result. The gate is on `03-implementation-plan.md` (whose own Summary covers the contracts) and later on `03-implementation.md`. |
| `documentation-agent`'s `_project-summary.md` draft (`step: summary`) | §1 Summary, §2 columns | It is the text of a document the project keeps, written for a reader outside the pipeline: the gate shows its path, and a KAIROS head block would end up in the project's own files. No Disposition column either, because the gate is the whole-artifact one. |
| `context-extractor-agent`'s Prompt Template section | §1 Summary | Only the artifact body opens with Summary — the prompt block inside it is copy-paste input for another agent, not a section of this document. |
| `bug-triage-agent`'s Evidence table | §2 columns | It is the proof trail behind the root cause, not a set of findings for a gate to resolve. |
| `_usage.md` (orchestrator-written) | §1 Summary, §2 columns | Generated by `scripts/usage.mjs` from the session transcripts after every agent call, never by an agent (an agent cannot know its own token count while it runs). A measurement table for the human, not a gated phase output. |
| `qa-plan-agent`'s tables other than `## Risks` (Coverage Complement, Manual Test Cases, Expected Behaviour Changes, Exploratory Charters, Existing Manual Cases to Re-run, Preparation, Regression Retests, UAT Sign-off) | §2 columns | They are a plan for a human to execute, not findings for a gate to resolve. `## Risks` is the artifact's one Disposition table and uses the standard five columns. |
| `qa-plan-agent`'s `_qa-regression.md` catalogue | §1 Summary, §2 columns | A project-wide catalogue a human draws from across features, not a gated phase output — no Disposition column, and the Loop never runs against it. |
| `dependency-audit-agent`'s tables (Vulnerabilities, Version Currency, Licenses, Debt Hotspots, Backlog) | §2 columns | A standing backlog a human draws from over time, not a gate resolved in one sitting — no Disposition column anywhere, and the Loop never runs against `_tech-debt.md`. |

## 5. Ledger Update block (review wave)

Outside a review wave an agent updates the three ledger files itself. In a review wave (`review_wave: true` in the invocation prompt) two or three reviewers run at the same moment, and two agents that read a ledger row and write it back in the same minute overwrite one another, each allocating the next `C`, `D` or `Q` id from the same snapshot. So in a wave `code-reviewer-agent`, `test-verifier-agent` and `security-reviewer-agent` **do not write `ledger/constraints.md`, `ledger/decisions.md` or `ledger/open-questions.md` at all**. Each ends its artifact with the block below, and the orchestrator applies it in its Step 4.2. What goes into the block is decided by the agent's own Ledger Update section, unchanged; only where the result is written changes.

```markdown
## Ledger Update
**constraints**
| Row | Constraint | Category | Status | Note |
|-----|------------|----------|--------|------|
| C3 | — | — | 🔴 open | re-opened: `src/pay.ts:88` ignores the cap |
| new | Every error response carries `request_id` | OTHER | 🔴 open | found at review |

**decisions**
| Row | Decision | Rationale | Constraint impact |
|-----|----------|-----------|-------------------|
| new | Reject inline SQL in handlers | the repository layer owns queries | C5 |

**open-questions**
| Row | Question | Status | Answer |
|-----|----------|--------|--------|
| Q2 | — | answered | confirmed by `src/export.ts:12` |
| new | Is the cap per key or per row? | open | — |
```

Rules:

- **`Row` names an existing row (`C3`, `Q2`) or says `new`.** You never write an id for a new row: the orchestrator allocates it, one block after another, so two blocks cannot collide.
- **For an existing row only `Status` and `Note` carry a value**; `Constraint` and `Category` are `—`, because a `Category` is set once by whoever created the row and never rewritten. A `new` constraint carries a `Category` from [`constraint-taxonomy`](../constraint-taxonomy/SKILL.md)'s closed vocabulary, chosen by its Writer Rule. `decisions` rows are always `new`, and the `Supersedes` column is never yours: the orchestrator writes `—`.
- **A `Note` or an `Answer` is one line**, about twenty words: the evidence as a `file:line` or a test name, never the reasoning (that stays in the artifact that holds it). Every agent reads the whole ledger at the start of its call, so a long cell is paid for on each call. When a row closes (`✓ resolved`, `answered`), shorten an earlier longer `Note` to this shape in the same edit. The `Constraint` text is never shortened: a resolved constraint still binds.
- **Three tables, always present.** A table with nothing to say holds one row, `none`. In Lean Mode (`effort: simple_fix`) write `none` in all three unless this pass found something worth recording.
- **A row you did not act on stays out**, exactly as it stays untouched outside a wave.
- **The block is replaced whole on every re-dispatch** (a loop iteration, a recheck wave), because it is part of the artifact. Do not list a `new` row the ledger already holds: you read the ledger before you start, and the orchestrator also drops a `new` row whose text matches an existing one.

## 6. Rows a person answers

A `Description` or a `Question` in a Disposition table, an `open-questions.md` row and a `Q` row in an Open Questions table all end up in front of a person at a gate, usually through one `AskUserQuestion` with that text as its question and nothing else on screen. The person has not read your artifact. Write each such row so that someone holding only that line can answer it.

- **Open with what is undecided, in product or code words.** Name the concrete thing: the file, screen, endpoint, table or flow. `Should the export cap count rows or keys?` can be answered cold; `Which unit for the limit (see D4)?` cannot.
- **Offer the answers.** Two or three alternatives, each with its consequence in a clause, the one you would pick first, marked as yours, with the fact of this issue or project that makes it win over the others. A row with no alternative says what a person would have to decide, not only that something is open. The alternatives belong in `Mitigation/Fix` (or `Why it matters` in the four-column shape): the orchestrator builds its options from there.
- **Ids are a trace, never the sentence.** A local id (a task `T5`, a gap `G13`, an `AC-2`, a `C4`, a wave number) may follow in parentheses so a reader can find the source, and the sentence must make sense with the parentheses deleted. An id that a person cannot look up from where they are reading means nothing to them.
- **Options follow the same rule.** The orchestrator builds each option from your `Mitigation/Fix` alternatives, so an id, a flag, an environment variable or a command name in an alternative reaches the person as written. Name the effect, not the mechanism: what gets checked, what stays open and where it is recorded, who acts next. A command or setting belongs in an alternative only when choosing it is the decision. A deferral alternative says where the open item goes (`stays on the release checklist`), never `Q2 stays open`.
- **Test before you write it down:** could a colleague who opened only this line answer it? If they would have to open another file first, rewrite it. Then delete every id from the line and from each alternative: both must still read whole. Keep the question to two sentences (what is undecided, why now) and put consequences in the alternatives. Never name an agent in a row a person answers; say what it produces ("the QA plan").

A generic example. Not `Q2: where does T5 live (delivery of G13 after the scope dispose)?` but `Where should the generated report be delivered once the scope is disposed: next to the source file, or in the shared exports folder? Next to the source keeps one place per project; the shared folder needs a name rule (T5, G13).` The ids stay, the question stands alone. Alternatives too: not `Fake login on local, NUXT_PUBLIC_FAKE_AUTH=true` and `AC-17 stays unverified, C3 closes`, but `Test on a local or develop environment with a simulated login: no real accounts needed, payments go to the sandbox` and `Leave the type-check requirement unchecked: it is listed as not verified`.

A `Mitigation/Fix` is either one concrete action (a `file:line`, at most three files, inside the diff) or an honest question to a person with its alternatives; never a vague direction (`improve error handling`, `consider refactoring`). The orchestrator decides from that difference, and a Fix that is neither is asked, not applied.

No new column carries this: a legacy ledger has to resume as it is, and a `## Ledger Update` block parses the shape §5 shows. The rule is about the text of the cell, so it reaches every table without changing one. The orchestrator checks it again at the point of asking and rewrites a row it cannot ask as written (`orchestrator-agent.md`, Risk Disposition Loop), which is a safety net for artifacts written before this section, not a reason to write the row carelessly.

## 7. Review rows: anchor, cause, evidence

Read by `code-reviewer-agent`, `test-verifier-agent` and `security-reviewer-agent`. A review wave is judged against what was agreed, not against ideal code, so a reviewer asks in this order: (a) does the diff meet each `AC-n`, (b) does it stay inside the agreement, (c) is it correct and safe where it changed, (d) everything else is optional. Impact says how bad a row is; it does not say whose job it is. Each row therefore carries an anchor and a cause.

**Anchor.** What the row is measured against, cited in the Description: an `AC-n`, a constraint `Cn`, a decision `Dn`, a plan row, a quoted sentence of the issue, or, for a plain defect, the `file:line` and the path that fails. A row that cites none says why no agreement covers it.

**Cause**, one per row, as the first word of the Description (the precedent is `Pre-existing:`; columns and frontmatter do not change, and an unprefixed row behaves as before):

| Prefix | Meaning |
|---|---|
| `Work:` | An agreement exists and the change does not meet it, or is defective where it changed: an `AC-n` unmet, a regression, a correctness or security defect in changed code, a test that does not prove a declared intent. The anchor is cited. |
| `Extra:` | The change did something nobody agreed: a changed file or behaviour with no `AC-n` or plan row, or an out-of-scope item touched. |
| `Issue:` | The agreement is silent or ambiguous about a behaviour a user sees or a rule the issue should have stated, so the change cannot be blamed. |
| `Design:` | The analysis or architecture decision led here and the change followed it. The anchor is the decision or plan row. |
| `Pre-existing:` | The diff did not cause it. |
| `Taste:` | No agreed anchor and no defect: style, naming, simplification, tests beyond what the changed lines need, refactor, performance with no stated target. Never above `medium`. |
| `Unsure:` | You cannot tell the cause or cannot verify it (environment missing, behaviour depends on data you cannot see). |

`Extra:`, `Issue:` and `Design:` rows are decisions for a person, so their `Mitigation/Fix` holds the alternatives (§6): for `Extra:`, keep it (add the criterion) or take it out of the diff; for `Issue:`, add the criterion and fix it, accept it as it is, or move it to a later slice; for `Design:`, change the design, accept, or later slice. A `Work:` row's Fix is one concrete action. `security-reviewer-agent` writes `Work:`, `Design:` (a threat the architecture left open) and `Unsure:` only, and is never narrowed by this section: a `high` security row is a `Work:` row whatever else is true.

**A hole left open is a row.** When a row's `Mitigation/Fix` closes only part of what the row describes, the part left open is a row of its own, with its own impact and cause, worded so it reads alone (§6). The paragraph under a table explains a row and never holds an open defect: *the fix closes the leak only, an edited project number still redirects the comment* is a second row. A residual a person already dispositioned, or a ledger row already records, is not raised again.

**Evidence before the label.** A cause is a claim, so test it with a check that costs seconds and can prove it wrong. `Unsure:` is never where you stop because a check is tedious: run it, or name the datum that would settle it and who holds it.

| Claim | The check that can refute it | If it fails |
|---|---|---|
| `Issue:` | Search `01-requirements.md`, the issue text and `decisions.md` for the behaviour's words and for the file or screen | An `AC-n` or `Dn` covers it: `Work:` or `Design:` |
| `Work:` | Name the `AC-n`, `Cn`, `Dn`, plan row or quoted sentence it breaks; for a plain defect the `file:line` and the failing path | Neither: `Taste:` or `Unsure:` |
| `Design:` | Open the decision's rationale and check the change followed it | It deviated: `Work:` |
| `Pre-existing:` | `git diff -U0`: is the cited line inside a hunk, and does the changed code feed the failing path | Inside a hunk or on a changed path: `Work:` |
| `Extra:` | Search the plan's file tables and the `AC-n` list for the file or behaviour | Found: not `Extra:` |

End the Description with one `Evidence:` clause: the lookup and what it returned (`Evidence: searched 01-requirements for "draft", no match`). A run with no `01-requirements.md` has no `AC-n` to cite, so the anchor is a decision, a constraint, a quoted sentence or the `file:line`. The orchestrator re-checks the mechanical part with no model (the cited id exists, the `file:line` exists, a `Pre-existing:` line is outside every hunk) and reads a row that fails as `Unsure:`.

**`Could not verify:`.** A sixth Summary line, right after `Open`: the count and one clause each of what you could not check (`2: no device for the biometric path; no data for the import size`), or `0`. Each item is also an `Unsure:` row.

**On a recheck or a `final_pass: true` run**, report only rows about the fix itself: `Work:`, `Extra:`, `Issue:`, `Design:` and `Unsure:`. A `Taste:` row found there is not a row: it is counted in one `Held back: N` clause at the end of `What`. A fix that fixed the row is not a reason to find ten more.

**Recheck shape, and no extra sections.** A reviewer adds no section its Output Format does not list: what it read goes into a row's `Evidence:` clause, never into a section of its own (`What was checked`, `RED judgment`); a section its own steps tell it to write, such as `## Test Execution`, stays. On a recheck or a `final_pass: true` run the artifact is also a delta. `## Checks` lists the checks that fail or changed since the artifact being rechecked, then one line `Unchanged since <artifact>: <check names>`. `## Contract Enforcement` lists the rows that are a gap or changed, then `Unchanged since <artifact>: <n> rows`. `## Acceptance Criteria Mapping`, `## Test Execution`, the findings and issues tables and `## Ledger Update` keep their full shape: the orchestrator's gap, status and ledger logic read them. Security rows are never narrowed by this.

## 8. The recommended option

Every question a person answers (a gate, a risk row, a choice between ways to go on) marks exactly one option, puts it first, starts its label with `★ ` and ends the label with `(Recommended)`, and opens its description with `Why this one:`. The reason is one sentence that names a fact of this issue or project (an acceptance criterion by its sentence, a file, a constraint, a measured value, an earlier answer) and the alternative it beats, with what that alternative would cost here. The other options get one line of effect and no verdict.

A rule in an agent file (`Recommended when status: READY`, a table by impact or cause) picks *which* option; this section demands its reason. A reason that fits any project (`lowest risk`, `safe default`, `the status is READY`) is none: read the artifact or the code the question rests on until a fact is in hand. Not `Approve: no blocking status`, but `Approve: 04-review.md lists no critical or high finding and AC-1 to AC-4 are covered by passing tests, so Request fixes would only repeat a clean review`.
