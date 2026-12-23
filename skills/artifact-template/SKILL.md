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
| `_tracking.md` (orchestrator-written) | §1 Summary | Already a summary of every Summary. |
| `retrospective-agent`'s Friction Points table | §2 columns | Evidence trail; nothing downstream reads it. |
| `improvement-advisor-agent`'s ADR files | §1 Summary | Fixed ADR format. Its `_improvement-advisory.md` is not exempt. |
| `implementer-lead-agent`'s `03-contracts.md` and `03-verify.md`, and each layer agent's `03-layer-<layer>.md` (Layered Mode) | §1 Summary | Supporting files, not gated outputs. |
| `documentation-agent`'s `_project-summary.md` draft (`step: summary`) | §1 Summary, §2 columns | Text of a project document, written for a reader outside the pipeline. |
| `context-extractor-agent`'s Prompt Template section | §1 Summary | Copy-paste input for another agent; only the artifact body opens with Summary. |
| `bug-triage-agent`'s Evidence table | §2 columns | Proof trail, not findings. |
| `_usage.md` (orchestrator-written) | §1 Summary, §2 columns | Written by `scripts/usage.mjs`, never by an agent. |
| `qa-plan-agent`'s tables other than `## Risks` (Coverage Complement, Manual Test Cases, Expected Behaviour Changes, Exploratory Charters, Existing Manual Cases to Re-run, Preparation, Regression Retests, UAT Sign-off) | §2 columns | A plan to execute; `## Risks` is its one Disposition table. |
| `qa-plan-agent`'s `_qa-regression.md` catalogue | §1 Summary, §2 columns | Project-wide catalogue, not a gated output. |
| `dependency-audit-agent`'s tables (Vulnerabilities, Version Currency, Licenses, Debt Hotspots, Backlog) | §2 columns | Standing backlog, no gate. |

## 5. Ledger Update block (review wave)

In a review wave the three reviewers do not write the ledger: each returns a `## Ledger Update` block, whose format and rules are in [`review.md`](review.md). One rule of it binds every agent that writes the ledger:

- **A `Note` or an `Answer` is one line**, about twenty words: the evidence as a `file:line` or a test name, never the reasoning (that stays in the artifact that holds it). Every agent reads the whole ledger at the start of its call, so a long cell is paid for on each call. When a row closes (`✓ resolved`, `answered`), shorten an earlier longer `Note` to this shape in the same edit. The `Constraint` text is never shortened: a resolved constraint still binds.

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

Every review row opens its Description with an anchor and a cause (`Work:`, `Extra:`, `Issue:`, `Design:`, `Pre-existing:`, `Taste:`, `Unsure:`) and ends with an `Evidence:` clause. The rules are in [`review.md`](review.md).

## 8. The recommended option

Every question a person answers (a gate, a risk row, a choice between ways to go on) marks exactly one option, puts it first, starts its label with `★ ` and ends the label with `(Recommended)`, and opens its description with `Why this one:`. The reason is one sentence that names a fact of this issue or project (an acceptance criterion by its sentence, a file, a constraint, a measured value, an earlier answer) and the alternative it beats, with what that alternative would cost here. The other options get one line of effect and no verdict.

A rule in an agent file (`Recommended when status: READY`, a table by impact or cause) picks *which* option; this section demands its reason. A reason that fits any project (`lowest risk`, `safe default`, `the status is READY`) is none: read the artifact or the code the question rests on until a fact is in hand. Not `Approve: no blocking status`, but `Approve: 04-review.md lists no critical or high finding and AC-1 to AC-4 are covered by passing tests, so Request fixes would only repeat a clean review`.
