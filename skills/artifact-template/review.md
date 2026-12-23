# Artifact Template: review rows and the Ledger Update block

Sections 5 and 7 of [`artifact-template`](SKILL.md), read by `code-reviewer-agent`, `test-verifier-agent`, `security-reviewer-agent` and the orchestrator's review gate. The section numbers are those of `SKILL.md`.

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
- **A `Note` or an `Answer` is one line**: the rule is in [`SKILL.md`](SKILL.md) §5.
- **Three tables, always present.** A table with nothing to say holds one row, `none`. In Lean Mode (`effort: simple_fix`) write `none` in all three unless this pass found something worth recording.
- **A row you did not act on stays out**, exactly as it stays untouched outside a wave.
- **The block is replaced whole on every re-dispatch** (a loop iteration, a recheck wave), because it is part of the artifact. Do not list a `new` row the ledger already holds: you read the ledger before you start, and the orchestrator also drops a `new` row whose text matches an existing one.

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

`Extra:`, `Issue:` and `Design:` rows are decisions for a person, so their `Mitigation/Fix` holds the alternatives ([`SKILL.md`](SKILL.md) §6): for `Extra:`, keep it (add the criterion) or take it out of the diff; for `Issue:`, add the criterion and fix it, accept it as it is, or move it to a later slice; for `Design:`, change the design, accept, or later slice. A `Work:` row's Fix is one concrete action. `security-reviewer-agent` writes `Work:`, `Design:` (a threat the architecture left open) and `Unsure:` only, and is never narrowed by this section: a `high` security row is a `Work:` row whatever else is true.

**A hole left open is a row.** When a row's `Mitigation/Fix` closes only part of what the row describes, the part left open is a row of its own, with its own impact and cause, worded so it reads alone ([`SKILL.md`](SKILL.md) §6). The paragraph under a table explains a row and never holds an open defect: *the fix closes the leak only, an edited project number still redirects the comment* is a second row. A residual a person already dispositioned, or a ledger row already records, is not raised again.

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
