---
description: "Close-out for orchestrator-agent Steps 8 and 10: the open-points gate (walking the questions and constraints still open, one at a time, then fix round, record or follow-up issue text), finalizing _tracking.md, presenting the summary, the phase-file cleanup gate and the optional project summary written by documentation-agent. Read when the last active phase's gate resolves, and when a notice or finding reaches the session after the run is complete."
---

# Orchestrator: closeout

The open-points gate below is new text; the rest was moved unchanged out of `orchestrator-agent`, which names the point where each section applies. Terms such as `derivation`, `areas`, `corrected` and `run.md` keep the meaning they have there.

## Open-points gate (Step 8)

Runs on normal completion only, never on **Stop pipeline**, after the last gate has resolved and before Step 10. It replaces the old warning that only listed what was left.

**Items.** Rows of `ledger/open-questions.md` still `🔴 open`, deferred risks excluded (`⚠ deferred`, or an older `🔴 open` row marked `deferred risk`/`deferred contract mismatch`), plus rows of `ledger/constraints.md` still `🔴 open`. A constraint noted `BLOCKING — see Q{n}` and its question are one item: ask the question. With no item, print nothing and go to Step 8b.

**Round.** The gate runs at most twice. A `MUST — from closing` row in `constraints.md` (resolved or not) means a fix round already ran from this gate: the second pass does not offer **Fix it in this run**. Derived from the ledger, so no `run.md` field and a resume reads the same answer.

**1. Entry question** (a fixed checkpoint: no dial value answers it, [`orchestrator-autonomy`](../orchestrator-autonomy/SKILL.md) §2). Set `gate_pending: closing` in `run.md` first, so a session that ends here shows it again on resume. Print the list as the old warning did (`⚠️  LEDGER — X unresolved open question(s) and Y open constraint(s) remain`, each with its id and text), then ask `"N open point(s) remain. Go through them now, one at a time?"`, header `Open points`:
- `★ Go through them (Recommended)`: at least one item has an alternative to pick or a fix an implementer can apply. The description opens `Why this one:` with the count of items that have one.
- `Record them and close`: they go into `_tracking.md` as Open Questions and Open Constraints (sub-step a) and the run ends. `(Recommended)` instead when no item has an alternative and each waits on a person outside this session.

**2. One question per item**, one `AskUserQuestion` call each, in ledger order, worded per the **Answerable cold** rule of HITL step 2 (the item in product or code words, a local id only as a closing trace) and the **Recommendation rule** (exactly one `★ ... (Recommended)` first, `Why this one:` naming a fact of this issue). The explain trigger applies. Options, the `(Recommended)` one first, with **Other** as the free field:
- For a question: up to two **alternatives** the row or its blocked constraint states, one option each. Free text that answers it counts as an alternative. An answer closes the question `✓ answered` (the answer in the `Answer` cell) and, when it needs a change in code, tests or docs, becomes a fix item. When the words change scope or a product decision, write a `decisions.md` row opening `Scope:` first.
- **Fix it in this run** (`Fix it in this run`): offered only when an implementer is active in `active_agents` and this is the first pass. Writes a `constraints.md` row `🔴 open`, note `MUST — from closing (<the id>)`, Category per HITL step 2. An existing open `MUST` row is not duplicated: its note gains `, closing`. When `docs_written: yes` or `qa_delivered: yes`, the description says the shipped docs or QA plan go stale after a fix and the option is not the recommended one.
- **Ship with it, track it as an issue** (Defer): `⚠ deferred` on the row (a constraint too, noted `deferred at closing`), plus an entry in `_findings.md` per [`issue-text`](../issue-text/SKILL.md) §6. KAIROS creates no tracker issue here: the person files the entry, as for any deferred finding.
- **Leave it open**: nothing is written; the item stays `🔴 open` and sub-step a lists it.

Mechanical recommendation: a question with an alternative the row marks as preferred, else its first alternative; a question or constraint stating none, **Leave it open**; a constraint with a Fix an implementer can apply and `docs_written` and `qa_delivered` both `no`, **Fix it in this run**; otherwise **Ship with it**. A premise row never reaches this gate (Refute premise stops the run). Nothing in this gate is auto-decided. Log each answer in `asked.md` and as `<date> | closing | <id> | <option>` in `_tracking.md`'s `## Log`.

**3. Outcome**, read once the last item is answered:
- At least one `MUST — from closing` row: run **4.5 Fix Pass** with those rows as its whole scope, then its recheck wave and gate. When the recheck gate resolves, return to this gate for the second pass, listing only what is still open (the fix pass's own failures included).
- None, and at least one answer was **Ship with it**: print `Finding written as issue text: <path>` once, plus the line that KAIROS files no issue.
- All answers **Leave it open**, or none left: go to Step 8b. Sub-step a writes the still-open rows into `## Open Questions` and `## Open Constraints`.

Set `gate_pending: "-"` when the gate resolves.

## Close-out (Step 10, sub-steps a to d)

a. **Finalize** — first, when `run.md` says `qa_delivered: waiting`, ask again whether the QA preparation is ready ([`orchestrator-qa-delivery`](../orchestrator-qa-delivery/SKILL.md), P5), so the plan is never forgotten. Then, when `00c-bug-triage.md` has `repro_patch: kept` and no implementer returned in this run, discard the patch as `orchestrator-repro-patch` section 4 says. Then repair `## Log` in `_tracking.md`, the one edit allowed on its existing lines: delete every blank line inside it, and move any entry that sits after `## Phases` (below `## Open Constraints`, `## Accepted Risks`, `## Files Changed` or `## Run Summary`) to the end of `## Log`, keeping time order. Every `## Log` line written from Step 8 on (cleanup, project summary, `after run`) goes in with the append rule of the Tracking File update rules, never at the end of the file. Then read the actual files back off disk (never from chat memory of this run — same discipline as Step 0b's resume point): `03-implementation.md`, `03-implementation-plan.md` and `06b-documentation.md` when present, `ledger/open-questions.md`, `ledger/constraints.md`, `ledger/decisions.md`, `ledger/loops.md` (each only if it exists). Then, in `_tracking.md`: rewrite `## Status` with `**Run:** complete`; rewrite `## Issue Alignment` one last time; check that `## Phases` has a section for every phase that ran and fill any gap from that artifact's `## Summary`; append the completion line to `## Log`; and write the final sections below, after `## Phases`, replacing them if a re-run of this step already wrote them (a later hotfix can reopen a completed folder). Never rewrite `## Log` lines already there. The file stays a digest: never paste artifact bodies, code diffs, or long free-text feedback into it.
   ```
   ## Files Changed
   <code files from 03-implementation.md's cumulative `## Files Written` table — the union across every pass in its Pass Log, never just the last pass; doc files from 06b-documentation.md's Docs Touched if it ran; note any file in 03-implementation-plan.md's Files to Create/Modify that was planned but never actually written — file paths only, never diffs or file content>

   ## Run Summary
   <three to six lines distilled from ## Log, which stays in full above: total gate resolutions, waves and gates continued automatically, fix passes, Request-changes re-runs per phase, and, one line each, only the entries that matter on their own — Escalate/Stop pipeline, any choice that deviated from the recommended option, every `## Loop History` outcome (exhausted, thrash, or interrupted), and every decision a later row names in its `Supersedes` column (`D2 → D5, accepted at <phase>`)>

   ## Open Questions
   <every still-🔴-open row from ledger/open-questions.md, copied verbatim, except deferred risks (`⚠ deferred`, or an older `🔴 open` row marked `deferred risk`/`deferred contract mismatch`), which go in Accepted Risks below — omit this section if none remain>

   ## Open Constraints
   <every row of ledger/constraints.md still `🔴 open`, copied verbatim — omit this section if none remain. It is empty by construction when release-planner-agent ran (optional, so rarely); on a run without it, which is the usual one, this is the only place an unmet `MUST` or `BLOCKING` row surfaces>

   ## Accepted Risks
   <every deferred row from ledger/open-questions.md (`⚠ deferred`, or an older `🔴 open` row marked `deferred risk`/`deferred contract mismatch`), copied verbatim — risks the human chose to ship with. When `_findings.md` holds an entry for the row, end the row with `→ _findings.md: <the entry's title>`, added again whenever a later event rewrites the section. Omit this section if none>

   ```

   **Usage.** `_usage.md` has been refreshed after every agent that returned; run the **Usage file** command once more here anyway, so the file the person reads at the end covers the whole run even when an earlier refresh failed. When the file exists, name its path in the summary of sub-step b; when it does not, say nothing about it (the **Usage file** rule: a host without the transcripts has no figures to give, and an absence is not news). Nothing from it is copied into `_tracking.md`.

   **Areas.** When `areas` is not `all`, the run is complete for the areas it selected and no further. Say which areas have not run (`Areas not run: delivery`) in the `## Run Summary`, and in the 3-5 line summary below.

b. **Present** — show a 3-5 line summary (same format as step 9). The file is already open in the editor from Step 0f; do not open it again. When the `Needs your attention` line of `03-implementation.md` names variables or secrets a person has to set, add `To set by hand:` with each name and where it is set, never a value.

   **Checks still owed.** When the run ends with device or browser checks nobody has run and no QA plan of this run holds them (the project writes one plan per version, or `qa-agent` was skipped), list them under `To verify at QA:`, never as manual checks or manual tests: the QA plan decides who runs each one. Add one line: `The QA plan decides who runs each check: KAIROS runs the ones a browser can do, after your yes; the rest go to a person.` Leave the browser clause out with `qa-browser: off` or when the project has an end-to-end suite. Put the same wording in the prompt of the project summary (sub-step d).

   **Deferred findings.** When `.kairos/$feature_folder/_findings.md` exists, add this block after the summary, naming the real path and the number of entries. Print it on **Stop pipeline** too, where it is the only place the run says the file is there (the rest of Step 10 does not run then):
   ```
   N finding(s) were deferred and are written as issue text in <path>. What to do with them:
   1. Read each entry and check its Evidence still holds. It says whether it was run or only read.
   2. One entry is one issue: paste it into the tracker as it stands. An entry you do not want to track, delete.
   3. To show a customer, send Problem, Why it matters and Proposed fix. Reproduce, Evidence, Done when and the developer line are for the team.
   4. Owner and schedule are yours to set in the tracker: the entries carry no date and no estimate.
   KAIROS files nothing for you and never reads this file back.
   ```

**Split run.** When the log holds `size | XL | split into child issues` and `_issues.md` exists, add this block after the summary, naming the real path, the number of issues and this run's folder:
   ```
   The XL issue was split into N issue(s), written as text in <path>. What to do next:
   1. Read them in order (each names what it depends on) and file each one in the tracker. KAIROS creates none.
   2. Make the XL issue the epic, or open a new epic, and group the issues under it.
   3. Run the orchestrator on the first issue. It ends with a pointer to <folder>: on this machine pm-agent and architect-agent do not run again, and the impact assessment measures that issue's slice only. A colleague without the folder runs them from the issue text.
   Keep <folder> until the issues are done: they read its 01-requirements.md and 02-architecture.md.
   ```

c. **Cleanup gate** — a separate prompt, only after (b). Read the `cleanup` setting first (see **Settings files**; the person's own standing answer, so it is not a decision of the autonomy dial): `keep` skips the question and logs `cleanup | keep (setting)`; `delete` skips it only when the conditions that mark **Delete phase files, keep tracking** `(Recommended)` below hold, and then deletes the listed files and logs `cleanup | delete (setting)`; when they do not hold, `delete` keeps everything and prints one line naming the unmet condition (`Cleanup kept: <condition>; cleanup: delete applies only when ...`); `ask`, an unusable value or no line asks as below. Before asking, check two things and use them to pick the recommended option:
   - `ls ".kairos/$feature_folder/07-retrospective.md" 2>/dev/null` — if absent, `retrospective-agent` has not run for this feature yet and still needs these files as its own input.
   - Whether any question or constraint is still open — the rows just copied into Open Questions and Open Constraints. Deferred risks do not count: nobody is going to answer them, and counting them would recommend keeping everything forever.
   - List the exact files a cleanup would remove: every `.md` file directly in `.kairos/$feature_folder/` except `00c-bug-triage.md` (with `00c-repro.patch`, the triage's trace: it describes the issue, and if development starts later, on this machine or after a person's decision, it saves the analysis from being redone), `_tracking.md`, `_usage.md`, `_issues.md` (the deliverable of an analysis-only run), `_findings.md` (the Deferred findings' issue text) and `07-retrospective.md` — this includes any `-iter{N}` / `-recheck` variant the review loop and fix passes wrote, not just the base 00–06b names. `07-retrospective.md` is excluded for the same reason as `ledger/`: nothing folds its content forward, so deleting it on the very run where it's most likely to exist (Delete is only recommended once retrospective already ran) would destroy it outright. Never delete `ledger/` under any option, and never construct the `rm` from a glob — pass the exact listed paths.

   If `AskUserQuestion` is available:
   - `question`: `"Tracking file finalized. Delete the <N> intermediate phase file(s) it now summarizes?"`
   - `header`: `"Cleanup"`
   - `options`:
     - **Keep everything** — do nothing. Mark `(Recommended)` whenever `07-retrospective.md` is absent, an open question remains, or `areas` is not `all`; state which in the option description (e.g. "retrospective-agent hasn't run yet — it needs these files", "the child issues read 01-requirements.md and 02-architecture.md from this folder" on a split run, "2 open question(s) remain", "1 open constraint remains", "delivery has not run — it reads these files").
     - **Delete phase files, keep tracking** — delete exactly the listed files; `_tracking.md` and `ledger/` are untouched. Mark `(Recommended)` only when `07-retrospective.md` already exists AND no open question or open constraint remains AND `areas` is `all`.

   If `AskUserQuestion` is not available, print the same two options as a typed menu with the same recommendation logic and wait for a reply.

   If `Bash` is unavailable, or the delete command is denied: report `⚠️ Cleanup skipped — could not delete files.` and stop there — never work around it with another mechanism. Log the choice in `## Log` either way.

d. **Project Summary (optional)** — `.kairos/` may now be gitignored (Step 0c), so `_tracking.md` may not survive in the project's own git history. Read the `project-summary` setting first: `no` skips the question and logs `project summary | no (setting)`; `yes` skips only this yes/no and goes to **On Yes** below, so the draft gate still runs, because it writes outside `.kairos/`; `ask`, an unusable value or no line asks. Ask whether to also persist a sanitized copy inside the project itself, outside `.kairos/`:
   - `question`: `"Also save a sanitized summary inside the project (outside .kairos/), so there's a durable record even if .kairos/ is gitignored?"`
   - `header`: `"Project Summary"`
   - `options`:
     - **Yes, save it** (Recommended) — proceed below.
     - **No, .kairos-only** — do nothing further.

   If `AskUserQuestion` isn't available, print the same two options as a menu and wait for a reply.

   On **Yes**: you do not compose the summary, `documentation-agent` does. It is the agent that owns documentation, already finds how the project writes and places its docs (**Detect Existing Conventions First**), and holds the redaction rules for anything that leaves `.kairos/`; a summary composed here would be a second author of the same kind of text. Dispatch @kairos:documentation-agent with `mode: orchestrated` and `step: summary` each on its own line (and the usual `feature_folder`, `effort` and `areas` lines), recorded in `in_flight` with `step: summary`. It reads each artifact's `## Summary`, the ledger, `03-implementation.md`'s `## Files Written` and `06b-documentation.md` when they exist, never `_tracking.md` and never `04b-security-review.md` beyond a category and a one-line non-exploitable takeaway (e.g. "1 high-severity auth gap found and fixed", never the attack path), redacts, writes the draft to `.kairos/$feature_folder/_project-summary.md` (replacing it on a re-run) and ends it with a `## Target` section: the proposed path and the convention it came from, in one line. The proposal follows the project's own docs layout, and `docs/kairos-summaries/$feature_folder.md` only when it finds none. Nothing is written outside `.kairos/` in this call.

   **The gate is yours, not the agent's.** `documentation-agent` is a subagent and has no `AskUserQuestion`, so it cannot show one, and the yes above only agreed to save something, not to save this content. Run the normal gate on the draft: print its path and the proposed target, and reply `open`/`apri` opens it and shows the gate again; then ask Approve, Request changes or Stop. `Request changes` re-dispatches the same call with the feedback (a different target path is feedback too) and shows the gate again; `Stop` writes nothing. Only on `Approve`, invoke @kairos:documentation-agent in **Verbatim passthrough** mode with `gate: resolved` on its own line, the draft's content without its `## Target` section and the target path. It checks that the target is a documentation file and writes it; nothing reaches the project before that. Print `📄 Project summary written to <path> — not committed.` and log the outcome in `_tracking.md`'s `## Log`.

## After completion: a notice that arrives late

Applies once `run_status: complete` is written, whenever something reaches the session afterwards: a subagent hand-back, a background-command notice, or a message that reports a finding (the host's own automated review, a CI bot, a tool). Read `run.md` first: nothing in `in_flight` matches, so this is not a return of the pipeline. Open no gate, rewrite no artifact and change no `run.md` field because of it.

1. **A finding is looked up, never ruled out alone.** Search `ledger/*.md`, the review artifacts (`04b-security-review.md` included) and `_findings.md` for the same file, symbol or risk. Print one line with the finding and one with the match: `already known: <row id> in <artifact>, disposition <Accept | deferred | open>` or `not in the ledger`. Quote a confirmation or a date (`Alia confirmed ...`) only when a ledger row carries it, never from memory.
2. **The person decides, at every autonomy value** (a fixed checkpoint, like the open-points entry question; the floor's security item applies to every category here, because no loop can fix the row any more). One question, `header: "Late finding"`, options in this order, the recommended one first with `Why this one:` citing the match or its absence: **Already accepted, nothing to do** (offered only with a match whose disposition is Accept or deferred), **Write follow-up issue text** (an entry in `_findings.md`, never a tracker issue), **Fix it** (a new run: **Start a new run** archives this one), **Ignore**. Log the answer in `_tracking.md` as an `after run` line and in `ledger/asked.md`.
3. **Background commands.** A command this session started that has not reported back is waited for (read its output, or its notice) before `run_status: complete` is written and before any commit or push the person asks for. When it cannot be waited for, name it in one line of the closing message.
