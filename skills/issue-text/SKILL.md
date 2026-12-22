---
description: Reference for the layout of _issues.md (pm-agent, architect-agent, when no development follows) and of _findings.md (orchestrator, one entry per Deferred finding). Not a way to file issues.
---

# Issue Text

Shared reference for `pm-agent` (step 8) and `architect-agent` (step 7). Whichever of the two runs last in an analysis-only run writes `.kairos/<feature_folder>/_issues.md`: text for a person to paste into a tracker, a document or an email. Nothing in KAIROS creates an issue, reads the text back or files it, and no other agent reads this skill.

One layout. There is no mode to choose: the reader decides how much to keep.

## 1. When the file is written, and by whom

Written when no development follows: `ledger/run.md` holds `areas` without `development`, or the prompt asks for issues (`scrivi le issue`, `write the issues`). Run standalone, without a `run.md`, the prompt decides.

The author is the last analysis agent that ran:

- `architect-agent`, when it ran. It overwrites a file `pm-agent` wrote earlier in the same run and adds the Design notes.
- `pm-agent`, when `architect-agent` is not in `active_agents` of `ledger/run.md`.

Without a `run.md`, an agent writes the file whenever the prompt asks for issues.

## 2. How many issues

- `01-requirements.md` holds a `## Slices` table with two or more rows: one issue per row, in the table's order.
- Otherwise (one row, no table, no `01-requirements.md`, Lean Mode): one issue holding the whole change.

A slice is one run of one issue in KAIROS. Writing a slice as its own issue is an offer, which is why the file says nothing about whether the reader should split.

## 3. Layout of the file

````markdown
# Issues: <the feature, in the words of the request>

## 1. <Title>

**Goal:** <one or two sentences: what a user or the system can do after this issue that it cannot do today>

**Part of:** <the feature in one sentence>. Also in this list: <titles of the other issues, in order>. Omit the line when the list holds one issue

**Out of scope:** <what a reader might expect here that another issue of this list holds, by title. Omit the line when there is none>

**Acceptance criteria**
- <one observable result per line> (AC-n)

**Design notes**
<what a developer needs from the design to build this issue, written out: the data model rows, the endpoint and its error responses, the limits with their units, the constraints that bind it>

**Reproduction test**
<only when a triage left a test (written, or proposed and not run) and no development follows (see the rule below): what the test checks, where it goes, the cases, the command and the red result today, or `not run`>

**Depends on:** <titles of the issues of this list that must land first, or the number of an existing tracker issue. Omit the line when there is none>

### KAIROS Pipeline
Note: <the fixed sentence below, in the language of the issue>
Analysis: <feature_folder of this run>

## 2. <Title>
...

**Not carried:** AC-n (<reason>), AC-m (<reason>)
````

Rules for each part:

- **Title.** Imperative, in the words of the product, under about 70 characters. No ids, no phase names.
- **Goal.** Product words. It restates no criterion.
- **Part of.** Titles only, never a summary of a sibling's content: a title does not go stale when a sibling changes. It tells a run that has to do its own analysis what belongs to the other issues.
- **Acceptance criteria.** Copy each criterion from `01-requirements.md` word for word, with its `AC-n` in parentheses at the end as a trace. A later run maps tests against those ids, so a rewritten criterion loses its id. Every `AC-n` of the requirements lands in exactly one issue: the one whose slice row lists it. Without `01-requirements.md`, write criteria from the design's observable outcomes, one per line, with no ids.
- **Design notes.** Only when `architect-agent` wrote the file: omit the whole block when `pm-agent` did. Written out in full. A reader who opens the issue on a colleague's machine has no `.kairos/` folder, so a pointer to `02-architecture.md`, a ledger row or a `C`/`D`/`Q` id is not content. Keep only the parts this issue builds: the tables, endpoints and constraints of other issues stay with them. A limit names its unit (`400 lock keys per request, 2 per row, so 200 rows`), as in the Behaviour Delta rule.
- **KAIROS Pipeline.** The last block of every issue: the heading `### KAIROS Pipeline`, a `Note:` line and the line `Analysis: <feature_folder of this run>`, a folder name made of `A-Za-z0-9._-` and never a path. It is a pointer for a run on the machine that holds the folder. A colleague's machine has no `.kairos/` folder, so the text above must stand alone (the Design notes rule); the block never replaces any of it. The orchestrator reads it as the issue's own section (a section holding only `Analysis:` and `Note:` is no decision and no fast start). The `Note:` line is for the reader who sees a folder name and nothing else, so it says what the block does, in one sentence: `The analysis (requirements and design) is the text of this issue. On the machine that holds the folder below, KAIROS reuses it, skips the requirements and design steps and starts from the code. On any other machine it measures the issue again and decides on its own; nothing to do here.`
- **Reproduction test.** Only when `00c-bug-triage.md` has `repro_patch` `kept`, `discarded` or `proposed` and no development follows: a written test was reverted from the working tree and a proposed one never existed, so without this block what the triage established would live only in `.kairos/`, and the person who builds the fix on another machine would start from the bug report alone. It carries the specification of the test, never its code: the issue is read by people and a pasted test file goes stale and has to be retyped anyway. It goes in the one issue whose criteria the test checks (the only issue, when the list holds one). In product words and from the triage's `## Repro Patch` (when it has one) and `## Verification Handoff`: what the test checks (the `Verify` line); where it goes (the path, `new` or `edited`, and why that file); the cases, one line per distinct behaviour with its input and expected outcome (`server answers 403, 409 or 500: the operator sees the server's message`), variants of one behaviour (the same assertion over several inputs, a parametrized test) folded into that one line, at most five lines, and past five the ones that differ most plus `and N more of the same kind`; the data and setup it needs (what to mock or seed, and why); the command; the result observed today, red, as one or two lines of the triage's verbatim output, or for a `proposed` test the line `Not run: the triage wrote no code.`; last, the line `Start here: write this test first, run it and see it fail this way; the fix makes it pass.` The block stays under about twelve lines in all: setup is one sentence, the red result two lines, and a case the plain description of the first ones already implies is left out. Omit the whole block when the handoff reads `No test proposed`, or `repro_patch` is `none`. A patch file, when there is one, stays in the folder for a run on the same machine.
- **Depends on.** From the slice row's `Waits for` column, turned into titles. A dependency written as `S1` means nothing outside the run.
- **Not carried.** The last line of the file, outside any issue: name every criterion of `01-requirements.md` that no issue holds and why (dropped by a `Scope:` decision, moved to a later run, refuted), or write `**Not carried:** none`. Omit the line when there is no `01-requirements.md`.
- Local ids (`AC-n`, `C`, `D`, `Q`, `R`) appear only in parentheses as a trace, never as the sentence.

## 4. Rules that hold for the whole file

- Inside an issue no line starts with `#` except the closing `### KAIROS Pipeline` heading: the issue's own `##` heading is the only other heading line, and the labels above are bold. A pasted body must not look like a heading of the tracker's own.
- The language of the text is the language of the requirements, or of the prompt when there are none.
- No `Size:`, `Effort:`, `Areas:`, `Skip:` or `Epic:` line, in any issue. Each issue's own run measures size and effort, and the author has no second source for them. The epic does not exist when the text is written.
- No estimate in hours or days.
- The Summary's `What:` line of the author's artifact names the path of `_issues.md` and the number of issues, so the gate shows it.

## 5. Sections a reader recognises

`pm-agent` and `architect-agent` read an issue's sections by heading (or bold label), case-insensitive, whoever wrote the issue: the goal is `Goal` or `Obiettivo`; the criteria are `Acceptance criteria`; the design is `Design notes` or `Dettaglio tecnico`; the sibling issues are named by `Part of:` or `Parte dell'epica:`. Other headings (`Comportamento atteso`, `Rischi e assunzioni`, `Open point`, `Note / Riferimenti`) are context. The list is short on purpose: a heading that is not here is read as text, never as a section.

## 6. Deferred findings: `_findings.md`

A finding the human **Defers** at a gate is tracked outside the run, and "outside" means a separate issue. The orchestrator, the one agent that knows the disposition, appends one entry per Deferred row to `.kairos/<feature_folder>/_findings.md`, creating the file on the first one with the line `# Findings found while building: <the feature>`. It is text for a person to paste into a tracker or to show a customer: nothing in KAIROS files it or reads it back. Premise rows never reach it (Defer is not offered on them). The reader never saw the pipeline and may have to argue with the choice, so an entry holds no ledger id, no phase name and no artifact path outside its last line.

Each entry is a SMART issue read for this tool, one per finding, short enough to read in a minute:

- **Specific:** one finding, one fix. A row whose fix touches unrelated places is written as several entries.
- **Measurable:** a `Done when` that anyone can check as pass or fail.
- **Achievable:** the proposed fix is the smallest change that closes the finding and fits one issue. No estimate in hours or days (§4).
- **Relevant:** a `Why it matters` that names who is hit and what it costs.
- **Traceable** (our reading of the T: no deadline and no estimate, because either would mislead): every claim rests on evidence the run holds, named in an `Evidence` line, and the entry says whether it was run or only read.

````markdown
## <Title: the problem in product words, under about 70 characters>

**Problem:** <one or two sentences: what happens, and what should happen instead>

**How to reproduce**
1. <a step a person does in the product>
2. <...>
Result today: <what they see>. Expected: <what they should see>.

**Why it matters:** <who is hit, how often if known, what it costs. Say plainly when nobody is hit yet>

**Proposed fix:** <the one change that closes it, in a sentence>. If left as it is: <what keeps happening>.

**Done when:** <one to three checks, pass or fail: the reproduction above gives the expected result, plus any behaviour the fix must not change>

**Evidence:** <what the run observed and where: the failing test, the output line, the code path walked with `file:line`, the QA case>. Checked by: <`ran` | `read only`>

**For the developer:** <`file:line`, the row id (`R3`) and the reviewer's own fix text, a few lines>
````

Rules:

- **Reproduce only what the artifacts show.** Steps come from the row's evidence: a test that fails, a trace the reviewer walked, a case the QA plan wrote. Never invent steps. When the finding was seen only by reading code, write `Not run: seen in code review. To check: <what to try>` in place of the steps and keep `Result today` and `Expected` as what the code does and should do.
- **No ledger id as a sentence.** `Why it matters` and `Problem` use product words; ids appear only in the last line.
- **No time, no estimate.** No date, deadline, release target or effort in any entry: they would be guesses. The tracker's own fields carry owner and schedule, set by a person.
- **Impact in words.** `serious` or `moderate`, never `high` or `medium`.
- No `Size:`, `Effort:` or `Epic:` line, and the language and heading rules are §4's.
- Where the person is told: one line after the batch that deferred it (`Finding written as issue text: <path>`), the end-of-run summary and a `Stop pipeline` (both in `orchestrator-closeout`), and the row's line in `_tracking.md`'s `## Accepted Risks`, which ends with `→ _findings.md: <title>`.
- An entry is written when the row is deferred. A row the human later reopens leaves its entry in place and the orchestrator notes that in the log.
