# Development Workflow

KAIROS is a **Human-in-the-Loop (HITL)** pipeline. Every phase produces a concrete artifact that the user validates before the next phase begins, except the gates that continue on their own when nothing needs a decision: three always, and more under the autonomy dial (see [Gates that continue on their own](#gates-that-continue-on-their-own)). The AI does the work; the human controls the gate.

::: warning Gates only work if the orchestrator is your primary agent
Every gate below is an interactive `AskUserQuestion` prompt — **but only when the orchestrator runs as the session's primary agent** (`claude --agent orchestrator-agent`, started at launch). Typing `@orchestrator-agent` or "use the orchestrator" inside an already-open chat dispatches it as a subagent instead, which unconditionally loses `AskUserQuestion` — every gate below silently degrades to a text menu, and the orchestrator dies if the parent session ends mid-pipeline. See [Claude Code setup](/setup/claude-code#step-3-—-start-a-kairos-session) for the full explanation.
:::

**The pipeline, phase by phase:**

| Phase | Agent | Produces | Gate |
|---|---|---|---|
| 0 | Orchestrator + Impact Assessment (+ optional Context Extractor) | `00b-impact.md` + derived pipeline | Start gate |
| 1 | PM Agent | `01-requirements.md` | ✅ / ✏️ / ⏭️ / ⛔ |
| 2 | Architect Agent | `02-architecture.md` | ✅ / ✏️ / ⏭️ / ⛔ |
| 3 | Implementer (test-first, code-first, or Layered Mode) | Code + `03-implementation.md` | Plan gate (none in a `simple_fix`), then ✅ / ✏️ / ⏭️ / ⛔ |
| 4 | Code Reviewer (review wave) | `04-review.md` | one combined review gate ✅ / ✏️ / ⏭️ / ⛔ |
| 4b | Security Reviewer *(optional, review wave)* | `04b-security-review.md` | same gate |
| 5 | Test Verifier (review wave) | `05-test-verification.md` | same gate |
| 5b | QA Agent *(optional)* | `05b-qa-plan.md` | ✅ / ✏️ / ⏭️ / ⛔ |
| 6 | Release Planner *(optional, only when added)* | `06-deployment-plan.md` | ✅ / ✏️ / ⛔ |
| 6b | Documentation Agent *(optional)* | `06b-documentation.md`, then the documentation files | ✅ / ✏️ / ⛔ |

Phases 4, 4b and 5 run together as one **review wave**: the active reviewers read the same code, in parallel where the host allows it, and you answer one gate for all three (see [Review Wave](#review-wave-phases-4-4b-and-5)).

Phase 3 routes to one of three paths, chosen from the design's facts right before the plan: the TDD Implementer (plan gate, then RED → GREEN → REFACTOR), the code-first Implementer (plan gate, then code and the tests the project calls for), or, only when you ask for it, Layered Mode (Claude Code only) where an Implementer Lead defines binding contracts and the Orchestrator then runs Tests / Backend / Frontend / Database layer agents in stages before the Lead aggregates their output.

Each HITL checkpoint is an interactive prompt (Claude Code's `AskUserQuestion` tool), not a text menu to reply to. Before it, if the phase's output has a Risks/Issues/Findings table with any row left undispositioned, the **Risk Disposition Loop** walks through those rows first — up to 4 per prompt, with **Accept / Mitigate now / Escalate / Defer** — instead of forcing an approve-or-reject on the whole table at once. Prompts come one at a time, and when there are more than 4 rows each question opens with its position (`5 of 7`). A row that needs a decision from you shows its alternatives in that first prompt, and a row that repeats a question you already left open is linked to it without being asked. Each row is worded so you can answer it with only that text in front of you: the open point in product or code words, two or three alternatives with what each costs, and the internal ids (`T5`, `G13`, `AC-2`) only as a trace in parentheses. When a row names an id you cannot place, the Orchestrator resolves it from the reports it holds before asking, and says so when it cannot. Only once every row has a disposition does the whole-artifact gate below appear; it marks one option as recommended based on the phase's own status, and always leaves a free-text option for detailed feedback:

**Review rows say whose job they are** (new in v10). Each row the three reviewers write now opens with a cause: `Work:` (the agreement exists and the change does not meet it), `Extra:` (the change did something nobody agreed), `Issue:` (the issue was silent), `Design:` (the architecture led here), `Pre-existing:`, `Taste:` or `Unsure:`, cites what it is measured against and ends with the lookup that backs it. The cause sets the recommended answer: a `Work:` row with a concrete fix recommends Mitigate now, the rows that are scope questions (`Extra:`, `Issue:`, `Design:`) and anything a reviewer could not verify are always asked, `Taste:` recommends Accept. Only `Work:` rows drive the automatic fix loop, and a recheck reports nothing but rows about the fix itself, so the loop stops polishing. The gate prints a `Review found:` line with the split and a `Contract:` line (criteria covered, scope rows, what could not be verified, polish held back, fix passes, drift). When nothing is left to settle, Approve reads `Approve and finish now`. A reviewer status that the gate's own answers made stale (a criterion routed to manual QA, say) is recomputed. See [What's new](/whats-new#review-rows-say-whose-job-they-are).
- ✅ **Approve** — continue to the next active agent
- ✏️ **Request changes** — agent revises and re-presents. Chosen without typing anything, it asks what should change (answer an open question, describe the change, or go back to the gate) and never re-runs the agent with empty feedback
- ⏭️ **Skip next** — approve this output, jump past the next active agent
- ⛔ **Stop** — abort the pipeline

Only derived (or explicitly added) agents run. Order is never changed.

### Gates that continue on their own

A gate with nothing to decide costs a round trip, and in real runs most of them resolved as a bare **Approve**. Three gates therefore continue without asking, under one rule: the Orchestrator runs every check it would run at the gate, and asks you only when one of them turns something up.

| Gate | Continues when |
|---|---|
| Bug triage | the bug reproduced, its root cause was found, the triage does not call it `not-a-defect`, it left no test patch waiting for your answer, and the issue is not an older checklist template (the Start Gate comes next and shows the whole pipeline) |
| Requirements (Phase 1) | effort is `simple_fix` or `medium`, and the analysis left no open question, no scope change and no blocking constraint, and the Risk Disposition Loop had nothing to ask you |
| Implementation (Phase 3, last wave) | effort is `simple_fix` or `medium`, and the Risk Disposition Loop had nothing to ask you, no constraint was added, the tests pass, the artifact is valid, no file falls outside the plan and a reviewer is active next. The review wave is the check that follows |

When one continues, the Orchestrator prints one line naming what runs next and the rows it accepted for you (`low`, and `medium` in a `simple_fix`), and logs it in `_tracking.md`. A `significant_rework` run keeps every gate after the triage (the effort is not known yet at the triage gate, and the Start Gate follows it). Reply `every gate` at the start gate, or set `phase_gates: every_gate` in `ledger/run.md`, to be asked at all of them.

**Since v10, more gates can continue.** With `autonomy: balanced` (the default) or `trust`, five more gates can continue under the same checks, each only while the attention meter has room, never while the run has drifted from what you approved, and not in a `significant_rework` run, which asks at every gate by default: the release plan (not blocked, nothing about a migration or rollback rated `high`), the architecture (no `db` or `auth` domain, no contract change, nothing new left open), the implementation plan of a `simple_fix` or `medium` change (nothing asked, no skipped tests, every file on the impact assessment's surface, and every open `MUST` constraint named in the plan), a clean review gate of `simple_fix` or `medium` work (nothing left to ask, no blocking status, every `AC-n` covered or routed to manual; you still review the diff yourself before the commit), and a documentation draft that lists no file to write (`files_to_write: 0`). A draft that lists a file and the QA plan always ask, because they write outside `.kairos/` or post to the tracker. The same dial lets KAIROS decide low-risk rows at the Risk Disposition Loop, only to the option already marked `(Recommended)`. The attention meter starts right after the impact assessment passes its contract check, before that assessment's own rows are dispositioned, so those rows can be decided too; a `medium` row it still asks although the table allows deciding it is logged with the first condition that failed. Everything it decides is logged and `revert R3` undoes it; see [Configuring KAIROS](/customizing#fewer-questions-the-autonomy-dial).

To judge whether a gate that continues on its own is safe, compare what changed after it, not how often someone approved: a gate that continued is "approved" by construction, so an approval rate says nothing. The log line of every gate ends with two keys, `auto-accepted:` (rows the Orchestrator accepted for you) and, when you answered, `off-recommendation:` (rows you dispositioned differently from the `(Recommended)` option). Together with the `MUST — from <phase> R<id>` rows in `ledger/constraints.md`, they show whether a row that was accepted for you was promoted later, which is the case the continuation rule exists to avoid.

Outside autopilot, these always ask: every gate of a `significant_rework` run; any gate that has a row to decide, a failing check or a drift alarm (a review gate with a `Work:` or `Unsure:` row, a recheck that turns up a `medium` row, a plan that skips tests); a documentation draft that lists a file and the QA plan, because they write outside `.kairos/` or post to the tracker. In logs from real projects, a clean review gate was changed by a person in about 1 gate of 68, and a clean `medium` plan in 1 of 22 (a plan that missed a constraint, which the new check on open `MUST` rows now catches), so a clean gate is not worth a round trip. Continuing saves the minutes you spend answering, not the time the agents take or the days a gate sits unanswered.

**Autopilot.** A run can also go to the end without gates: pick `Autopilot` at the start or write `autopilot` in the prompt. It stops only for what would change the issue or upset the work, writes no commit, label or comment, and closes on a recap you confirm. See [Autopilot](/autopilot).

**An XL issue asks first whether to split it.** When the impact assessment sizes the issue `XL`, the Orchestrator asks, before the Start Gate and whatever the autonomy dial says, whether to split it into an epic and child issues or to run it whole. A whole XL run keeps every gate (`every_gate`) and is a decision you make on the numbers it shows (files, endpoints or screens, domains, acceptance criteria). Splitting runs the analysis only: `pm-agent` and `architect-agent` write `_issues.md`, one issue per slice, for you to file and group under an epic. KAIROS does not create issues on the tracker. Each child is then sized and run on its own: its text ends with a pointer to the split run's folder, which holds the requirements and the design, so on your machine the child's run starts from the plan and measures its own slice only. A colleague without that folder runs the analysis again from the issue text, which already holds the criteria and the design notes. At the end the run prints the three steps (file the issues, group them under an epic, run the Orchestrator on the first), and keeps the folder, because the children read it. Choosing to run it whole is recorded as `Scope: XL run whole by choice`, so a later run of the same folder does not ask again.

### Artifact Format — Markdown + Frontmatter

Every phase writes a single Markdown file: a small YAML frontmatter header carrying only what the orchestrator branches on — a verdict, the tallies its status rules threshold, a loop signal where a loop exists — followed by the report body (data model tables, issues lists, findings, runbooks — what the human actually reads at the gate). Every body opens with a title naming the phase and the feature folder (`# Architecture — PROJ-42_add-stripe-payments`), so an open file says which issue it belongs to, then the same five-line `## Summary` block — **What / Decision / Needs your attention / Open / Next** — so a gate is readable in seconds without scrolling the whole artifact. `Open` carries the `ledger/open-questions.md` IDs of the questions that phase left unanswered, which is what keeps an open point from being buried in a paragraph nobody rereads; the Orchestrator prints that block verbatim at the checkpoint rather than writing its own version of it, adds two counts of its own (rows dispositioned, and questions still open across *every* phase — a cross-check against what this one artifact claims), names the artifact path, and opens the full file only if you ask — the detail underneath is the next agent's prompt input, and putting all of it in front of you every phase is what turns a gate into a document review. Nothing in this pipeline parses these files with real code — every consumer is either the next agent reading it as prompt text or a human at a gate — so a full schema or a long issues list is plain Markdown, not JSON: unreadable as nested JSON, but a table that scans in seconds. Any Risks/Issues/Findings table carries a `Disposition` column, left empty by the agent and filled in by the Risk Disposition Loop above.

---

## Phase 0: Prep & Pipeline Derivation

**Pre-pipeline (optional, standalone — you launch it yourself):**
- Run `context-extractor-agent` first to produce `00-context.md` (full-repo scan — stack, patterns, conventions). Launch it as the session's **primary agent**, the same way you launch the Orchestrator — see your host's [setup page](/setup/). Naming it with `@` inside an already-open chat dispatches it as a subagent, and a subagent has no `AskUserQuestion`: its confirmation gate degrades to the text-menu fallback.

**Pipeline start:**
- Developer provides a natural-language feature request (with optional issue reference)
- Orchestrator loads `00-context.md`, `00b-impact.md`, and `00c-bug-triage.md` if present. A triage on disk is attached to every later subagent prompt
- **Bug-Input Check**: if the input reads as a bug report — a symptom against an expectation, a stack trace, reproduction steps, "this used to work" — and no `00c-bug-triage.md` exists, the Orchestrator offers to run `bug-triage-agent` first, recommended unless the bug input's metadata line states a known cause. That line may carry a `Cause` or `Causa` field separated by `·` (`**Cause**: known`, or `**Causa**: nota` in Italian). Only its value counts: `known` or `nota` means known, anything else or no field means unknown. This is KAIROS's own contract, so any author, human or skill, has one target. A known cause makes **Continue without it** the recommended option, and the question says so in one sentence; prose never makes a cause known (a cited `file:line` or a proposed fix is a claim, not a reproduction), so without the field **Run triage first** stays recommended; the offer is still made, and the area question that follows is asked either way (`fix rapido` in the prompt answers it). On accept it dispatches it with `mode: orchestrated`: the agent reproduces, finds the root cause, writes `00c-bug-triage.md`, and returns without a gate of its own, which the Orchestrator then presents as it would any phase artifact. When the project is a git repository with a test suite and the defect can be written as a test, the triage reproduces it by editing or adding test files (never source, configuration or build files, and never a file with uncommitted changes), leaves them in the working tree and records them in `00c-repro.patch`. After the gate one question asks whether to keep them, so the implementer starts from that red test, or discard them, which reverts the change and gives the implementer a note on what to verify and how. KAIROS creates no branch and no commit: a kept patch stays uncommitted. With no suite, outside git, or for a defect that is not testable, the triage works as before
- **Impact Grounding**: when a fact is needed and `00b-impact.md` does not exist, the Orchestrator prints one line saying it first measures the issue, then dispatches `impact-assessment-agent` with `mode: orchestrated`. A fact is needed on a derived run that covers `analysis` or `development`, and on a checklist or manual pipeline that names the agent. A run limited to `review` and `delivery` (`finalizziamo`) does not start it: the effort comes from an `Effort:` line, the issue's `size:` label or `medium`, the domains from the changed files, and the start gate prints one line saying the assessment did not run and that `documentation-agent` is not derived. It reads the issue and the code it touches and reports facts, never agent names: size and effort, domains touched, whether the project has a test suite, whether a contract changes, whether the issue asks for code at all. It reads in proportion to the change, so a one- or two-file issue costs a short read and a short artifact, and when a triage exists it starts where the triage's evidence stops instead of reading the same files again. The Orchestrator writes `00b-impact.md` and resolves its Risks table row by row
- **Derivation**: the Orchestrator applies one rule table to those facts (see [Pipeline Templates](/setup/templates#how-the-pipeline-is-derived)). At this point it decides `pm-agent`, `architect-agent`, whether an implementer runs and `code-reviewer-agent`. The implementer itself is chosen right before the plan; the review agents at the implementation gate; QA plan, release planning and documentation at the review gate. A triage's `recommended_entry` can raise the impact assessment's effort, because it comes from a reproduction, but never lowers it: a `quick-fix` against a `medium` or larger measurement keeps that measurement and the start gate says so. The measurement still stands on its own evidence, since the assessment sizes the change around the triage's root cause (the tests that cover it, the callers it can break) and not the single symptom the triage reproduced
- **Readiness check** (new in v10, only when the run covers analysis or development): after the impact assessment the Orchestrator reads the issue for three things, an observable outcome, a named surface (a screen, endpoint, entity, role, file or job) and how much the impact assessment could not establish. When at least two are missing it prints which ones and asks once: **Interview first** (Recommended), **Proceed as written**, **Stop here**. The interview is one to three `pm-agent` calls: it reads the code, writes up to three questions that each cite the file or screen that raised them with two or three readings, the Orchestrator asks them, and the answers become a Scope Contract (goal, acceptance criteria, what is out of scope, slices) in `00d-interview.md`. Every later agent receives it, an out-of-scope item becomes a `Scope: out` decision, and touching one stops the run to ask. Proceeding as written is allowed and recorded, and gives the run less room to decide for itself. A bug report keeps the triage offer instead. No dial value skips this question; see [What's new](/whats-new#a-thin-issue-gets-interviewed-once).
- **Manual QA setting** (once per project, asked late): whether a person verifies features by hand is the one input to the QA plan rule that no code can supply, so it is stored in `.kairos/.manual-qa`, or read from the `manual-qa:` line of `.kairos-cfg/config` when the team committed the answer there, in which case it is never asked (see [Customizing KAIROS](/customizing)). It is not asked at the start. The Orchestrator asks it at the gate that decides the QA plan (the review gate normally), and only when the answer could change that decision: the delivery area is selected, `qa-agent` is not skipped, no `VERIFICATION` constraint already put the plan in, and the change leaves something for a person to check (no test file, an `AC-n` routed to manual verification, a frontend change). The question names that fact (`No test file in this change: does a person verify by hand?`), so it reads as a consequence of the change and not as "does a QA phase exist". A run that never reaches that point never asks
- **QA directory setting** (once per project, only when a QA plan needs a file): asked before the QA plan runs when the issue belongs to an epic (the plan has to read the epic's existing file), and at the QA gate otherwise, when the plan turned out to need one. The answer is stored in `.kairos/.qa-dir`, or read from the `qa-dir:` line of `.kairos-cfg/config` when the team committed it there, which skips the question. The Orchestrator proposes `docs/qa-plans/` and accepts any other path inside the project; the file is never written before you have approved the plan
- **Model settings** (optional, Claude Code): `model.<group>` and `effort.<group>` lines in `config`, in the project's `.kairos-cfg/` (committed, shared with the team) or in `~/.kairos-cfg/` (yours alone), written by `/kairos:setup`; the project beats your home folder. The five groups are `analysis`, `security`, `reviewers`, `implementers` and `delivery`. The Orchestrator reads the lines before each dispatch and passes them as the call's model and effort, which outrank the agent's own frontmatter; without them every agent runs on its shipped values. It covers only the agents the Orchestrator dispatches, see [Models and effort](/customizing#models-and-effort) and [Customizing models](/setup/claude-code#customizing-models)
- **Start gate**: the Orchestrator shows the derived pipeline, the rule behind each agent, the size, the effort and auto-fix budget, the model lines in effect with the place each came from when there are any, and, when it ran this time, the impact assessment's `## Summary`. One question: start, change the pipeline, re-run the impact assessment with your feedback, or stop. **Start** carries the recommendation even when the assessment escalated a risk, because an escalated question is one only you can answer and a re-run does not close it; **Request changes** is never the recommended option here. **Change the pipeline** is always offered, on a resumed run too: it is where you add or skip agents by clicking. It asks what to change (add an agent, skip an agent, or areas, effort and review loop in your own words), then lists the agents that can be added or skipped with the state each one has now, a few at a time because a prompt holds at most four options; the choice is stored as an override and the gate is shown again. Agents decided later (the review agents, QA plan, release plan, documentation) can be added or skipped here too, and the override then holds at the gate that decides them. **Request changes** appears only when the impact assessment ran in this session, because it re-runs that assessment. Pick it without typing anything and the Orchestrator asks what you want to change instead of waiting for text: answer the open questions now (each asked on its own, the answer written into `ledger/open-questions.md`), correct a measured fact, or go back to the gate. A free-text reply is a correction (`effort medium`, `add release-planner`, `add security-reviewer`, `only analysis`, `every wave`, `every gate`), applied and stored in `ledger/run.md` as an override. **Effort is stamped into every subagent's invocation prompt**, so each agent enters Lean, Trimmed, or Full mode from a value you saw. `simple_fix` also sets the auto-fix budget to 1, widens the Risk Disposition Loop's auto-accept threshold to `medium`, and merges the plan and implementation into one step; `medium` sets the budget to 1; `significant_rework` asks for it. When the working tree has uncommitted changes outside `.kairos/`, the gate prints one warning line (the review diff will include them); it never asks and never blocks.
- **Questions and answers at the start gate**: type a question at the gate (`why XS?`, `does it touch the export module?`, `is the T3 test really needed?`) and the Orchestrator answers it from the impact assessment, the ledger and the files the assessment cites, naming the file and line, then shows the gate again. It changes nothing by itself: if the answer shows that a measured fact is wrong, it says which correction would fix it and leaves the choice to you. A question is never re-run through the assessment and never filed as an open question, because the first regenerates the report without answering and the second leaves a question nobody owns. When you answer an open question from the **Request changes** menu, the Orchestrator re-runs the impact assessment whenever the answer changes what the change builds, touches or tests (a file, a test, a flow or a criterion added, removed or replaced) or names another size, effort, domain, test suite, contract change or change kind, and passes it the previous report and your answers. A re-run answers each of your points in one `Feedback:` line in the report's `## Effort`, either accepted with what changed or not accepted with the line of code that shows otherwise; a question you already answered is applied and not asked again. An answer that picks what the assessment already assumed does not re-run it.
- **Empty pipeline**: an `analysis`-only run measured `simple_fix` derives no agent, because `pm-agent` needs `medium` and `architect-agent` needs `significant_rework`. The start gate then says why and offers `Finish with the impact report` (the run completes with `00b-impact.md` as its result and `Run the remaining areas` stays available), `Add pm-agent`, `Widen to all areas` or `Stop pipeline`, none marked as the default. A typed correction still works.
- The issue is read first, before the folder is named, and the Orchestrator says what it found (`## KAIROS Pipeline found: override block (...)`, no section, or a warning when the issue could not be read). A `## KAIROS Pipeline` section is a decision you already made, so the run **starts without asking**: the Orchestrator prints the pipeline it is about to run and goes on. It still asks when something is not a decision you have seen (the issue could not be read, an unresolved escalation, an unknown fact that gates an agent, the architect skipped against its rule, an empty pipeline). An override block (`Size:`, `Effort:`, `Epic:`, `Analysis:`, `Areas:`, `Auto-fix:`, `Skip:`, `Add:`) is applied on top of the derivation; `Analysis:` names the folder of an earlier analysis run the issue was cut from, whose requirements, architecture and impact assessment every agent of this run is pointed to instead of redoing them (see [Pipeline Templates](/setup/templates#override-block)). A checklist wins over it, and so does any pipeline that exists: the checked agents run, the impact assessment is started only when the checklist names it, and a phrase in your prompt that picks areas (`analizziamo`, `finalizziamo`) is ignored with one line. To change a saved pipeline, edit the issue's section; saying `derive` in your prompt drops a checklist in so many words
- **Areas and run intent**: after the bug triage when the input is a bug report, and before the other facts are gathered, one question, `Let KAIROS decide (all areas)` (typed: `all`, `full`, `decide`, `let kairos decide` or `decidi tu`; the default: a read-only impact assessment runs first, each agent is decided by rule, and the start gate shows the pipeline before anything runs), `Choose the pipeline myself` or `Decide each step` (the next two items), limits the run to some of the four areas: analysis, development, review, delivery. Type area names in the question's free field to pick areas only, and add `decide each step` to the same reply (`analysis, decide each step`) to keep those areas and still be asked about each agent. An `Areas:` line in the issue answers it, and so does a phrase in the prompt that starts the run: `analizziamo` or `analyse` covers analysis, `rendi ready` covers analysis with the requirements and the design forced on, `implementiamo` covers all areas, `finalizziamo` or `wrap up` covers review, `fix rapido` or `quick fix` covers development and review (a bug triaged as a `quick-fix` gets the same without asking). The start gate names the phrase that fired. A pipeline that already exists (the issue's section, a resumed run) always wins over a phrase. Inside the chosen areas the rules still derive each agent, and the start gate shows the areas that are not selected as one line. Run the same issue again later and the Orchestrator offers the remaining areas (see [Areas](/setup/templates#areas))
- **Choosing the pipeline by hand**: `Choose the pipeline myself` opens one dialog with a group per area, so you tick the agents yourself, the impact assessment among them. The pipeline is exactly your selection, no rule adds or drops an agent, and the effort is the assessment's when you ticked it, else `medium`. A run that has an issue saves it there as a checklist without asking, with every agent listed ticked or not, because a hand-picked pipeline is a decision no rule can rebuild. On Jira, where the plugin cannot write the description, the block goes in as a comment and is printed paste-ready. See [Pipeline Templates](/setup/templates#choosing-the-pipeline-by-hand)
- **Deciding agent by agent**: the same question has a third answer, `Decide each step`, for a run where you want the last word on every agent and not only on the areas. It covers all four areas and changes how the rules are used: at the start gate, at the implementation gate and at the review gate the Orchestrator still applies its rules, prints what they say, and then asks which agents of that point should run, with the rules' answer marked as the recommended one. You tick the agents that run. The start gate asks about the requirements and the design; the code review is asked at the implementation gate, with the test verification and the security review, because its rule depends on code being written. An agent you tick against the rules, or leave out against them, is stored as an `Add:` or `Skip:` override, so the issue write-back can offer to save it. The question is asked even at a gate that would otherwise continue on its own, because the question is the stop. The implementer is not part of it: which one runs still follows the design, and `Add: <implementer>` forces another. Write `decide each step` in the prompt that starts the run to answer the area question in advance, or reply it at the start gate to switch it on mid-way, and reply `derive` to go back to the rules. It is a second setting and not an area: next to a phrase of the table or to area names it keeps those areas and adds the questions (`analizziamo e decidi tu ogni step` asks about each agent of an analysis). It is never asked when the pipeline is already decided. An issue that carries a `## KAIROS Pipeline` section (an override block or a checklist) starts without it, and a `decide each step` in the prompt does not override the section: the orchestrator says so in one line and goes on, so to decide agent by agent on that issue edit its section. Choosing **Let KAIROS decide** (reply `full`) is final too: no agent question is asked later, at any gate. Two agents belong to no area and run before the start gate: the bug triage, when your input reads as a bug report, and the impact assessment, which the rules need. In this mode the Orchestrator names them in one block before the first of them, and the triage gate always stops, so you read the triage before the assessment starts.
- **One issue, one folder.** A folder is found by the issue reference, not by the slug (a reworded prompt for the same issue lands in the same folder), and a second folder is never offered for an issue, because it would split the ledger into two copies that drift apart. A large issue built slice by slice is one run per slice in that folder: on a finished run choose **Start a new run**, and the Orchestrator archives the finished run's reports under `runs/run-<k>/` (with a snapshot of its tracking file and settings), keeps the ledger and the triage, rebuilds the impact assessment for the new slice and tells every agent where the earlier runs are. The tracking file stays one file, with a `new run` line in its log. A folder with only a context, impact or triage file is reused, not resumed. A run left `in_progress` or `stopped` resumes **without questions** and says where it restarts; the one thing it never skips is a gate the earlier session had open, which is shown again
- If the invocation prompt already dictates an agent list, the Orchestrator shows it at the start gate as a proposal and applies it only if you say so. The one exception is the format of the issue's own section: a `## KAIROS Pipeline` heading in the prompt with override lines under it (`Add:`, `Skip:`, `Size:`, `Effort:`, `Areas:`, `Epic:`, `Analysis:`, `Auto-fix:`) is read as that section, printed at the start gate so a miss is visible, and applied for this run only. A section read from the tracker wins over it, and it never makes a fast start
- **A session that starts as a chat** follows the same steps as soon as you ask for a change: the settings, the tracking file and the start gate come before the first agent, what you already said is not asked again, and only KAIROS agents write project files. Questions and answers alone start no run
- The Orchestrator saves the run's settings to `ledger/run.md` and creates `_tracking.md`, the one file it keeps open in your editor for the rest of the run (see [Tracking File](#tracking-file))
- **Size label** (only when the run started from an issue and you confirmed the start gate): the Orchestrator sets a `size:<XS|S|M|L|XL>` label on the issue, replacing an earlier `size:` label, so the tracker can group an epic's issues by size. Reply `size as comment` at the start gate to get a one-line comment (`KAIROS size: M (effort medium)`) instead of the label, for teams that do not group by label. Skipped without a message where there is no tracker CLI or no labels, and when no size was measured (the impact assessment did not run). See [Pipeline Templates](/setup/templates#size)
- **Issue write-back** (only when the run started from an issue and you corrected something at the start gate): the Orchestrator offers to save the correction to the issue as an override block, never touching the rest of the description. On Jira, or with no tracker CLI, it prints a paste-ready block instead. A pipeline you picked by hand is saved without the question (see [Choosing the pipeline by hand](/setup/templates#choosing-the-pipeline-by-hand)). See [Pipeline Templates](/setup/templates#saving-corrections-to-the-issue)

_Input: free-text feature request + optional issue reference + optional `00-context.md`_
_Output: `00b-impact.md`, the agents decided so far, `feature_folder` path_

::: tip Derived, then corrected
No menu: each agent runs because a rule fired on a fact, and the gate before it says which. Correct any decision at that gate; the correction holds for the rest of the run. Use [Pipeline Templates](/setup/templates) to store corrections in your issue tracker.
:::

::: tip Quick fix keeps the tests the project has
`simple_fix` routes to `implementer-coder-agent`, which is code-first: it writes the fix, then extends the tests of the modules it touched when the project has them, and `test-verifier-agent` runs whenever it wrote a test, or wrote code in a project that has a test suite. Skipping tests needs a written reason in the plan.
:::

---

## Phase 1: Requirements Analysis (PM Agent)

- Break down the feature into scope, constraints, and risks
- Identify edge cases and integration points
- Define acceptance criteria — trigger and observable outcome, verifiable by the developer in their own environment; the setup a heavier check needs is Phase 5b's, and the criterion still keeps its `AC-n`
- **Issue text**, only when no development follows and no architect runs: it writes `_issues.md`, paste-ready issues in product words. See [Proposed Issues](#proposed-issues).

_Input: feature description + project context_
_Output: a single Markdown file — frontmatter (status, counts) + body (scope, constraints, risks, success criteria) — see "Artifact Format" above_
_Saved to: `.kairos/<feature_folder>/01-requirements.md`_

::: info HITL checkpoint
User reviews requirements, constraints and risks before any design work begins. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop`
:::

---

## Phase 2: System Design (Architect Agent)

- Propose 3 design options, recommend one
- Design database schema and API contracts
- Define error handling and integration patterns
- **Behaviour Delta** — only when the change alters what a user of an already-shipped flow can observe (`N/A` otherwise): for each affected flow, what the user sees before and after, including on any new rejection or limit, and every new limit recorded as a constraint with its unit named ("400 lock keys per request, about 200 rows at 2 keys per row"). Test Verifier and QA Plan read it as input. It exists because the late findings in real runs were all of this kind: a rejection the operator never saw, a cap answered in rows but enforced in keys

- **Issue text**, only when no development follows: it writes `_issues.md`, paste-ready issues that add the design notes. See [Proposed Issues](#proposed-issues).

_Input: `01-requirements.md`_
_Output: a single Markdown file — frontmatter (selected option, table/error-code counts) + design doc body (full data model, API contracts, tech choices) — see "Artifact Format" above_
_Saved to: `.kairos/<feature_folder>/02-architecture.md`_

::: info HITL checkpoint
User reviews the selected design option and API contracts (in `02-architecture.md`) before any code is written. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop`
:::

### Proposed Issues

KAIROS does not create issues on a tracker. When a run covers analysis and no development, so what you take away is the analysis, the last analysis agent that ran writes `.kairos/<feature_folder>/_issues.md`: `architect-agent` when it ran, `pm-agent` when it did not. The file holds one issue for each row of the requirements' `## Slices` table when it has two or more rows, one issue otherwise. Each issue has a title, a goal, what is out of scope, the acceptance criteria copied word for word from the requirements (the `AC-n` id stays in parentheses, so a later run can map tests to it), design notes written out in full when an architect ran (`.kairos/` is local and a colleague cannot open it), and what it depends on, by title. It carries no size, effort, areas or skip line: each issue's own run measures its own. The last line names every criterion no issue holds and why, so nothing falls out unseen.

To get it, say `scrivi le issue` or `write the issues`: the run covers analysis only and the requirements step always runs, so a PM or team lead gets the text without an architect, and a team lead who wants the design as well adds `architect-agent` from **Change the pipeline**. `analizziamo` is unchanged: it derives its agents from the size of the change, so on a small issue neither writer runs and there is no `_issues.md`.

The Summary of the agent that wrote the file names its path and how many issues it holds, and the gate prints that Summary, so the path is on screen at the end of the analysis. Copy the text to the tracker, a document or an email; KAIROS never reads it back. The cleanup at the end of the run never deletes it. Each issue ends with a `### KAIROS Pipeline` block holding the line `Analysis: <folder>` and a `Note:` sentence that tells the reader what it does, so a run on one of the new issues from the same machine has the analysis behind it: `pm-agent` and `architect-agent` do not run again for a child whose folder holds `01-requirements.md` and `02-architecture.md`. A section that holds only that line is a pointer, not a decision, so the area question and the start gate stay. The folder is local, so a colleague on another machine gets the design notes from the issue text and not from this link.

Slices are runs of one issue by design. Whether they become several issues is your call, and the file only offers the text. Not measured: no run has used it, and it is one layout with no choice of mode.

---

## Phase 3: Implementation

Right before the plan, the Orchestrator chooses the implementer from facts and prints the rule that chose it: no test suite or `simple_fix` → the code-first `implementer-coder-agent`; otherwise the architecture's `test_first` fact (`yes` → `implementer-tdd-agent`, `no` → the coder), and without an architecture a project with a test suite gets TDD. Layered Mode is never chosen or offered by the rules: it runs only when you [ask for it](/setup/claude-code#how-to-ask-for-layered-mode).

### Default: Implementer Agent

Works everywhere (Claude Code, API, local models). Recommended for all features.

This phase has **two HITL checkpoints** — a plan gate before any file is written, and a code gate after the code is complete. Each checkpoint ends one Orchestrator invocation of the implementer and starts the next: the plan gate is not a pause inside a single run, it is the boundary between step 3a and step 3b. A `simple_fix` is the exception: the implementer runs once, writes `03-implementation-plan.md` for the record, goes straight on to the code and meets you at the code gate only, because a change measured that small has no plan worth a separate stop (an older checklist template keeps the split).

**Step 3a — Implementation Plan (no files written yet)**
- Analyse existing codebase patterns via `grep`
- Output structured plan: files to create/modify, full test case list, TDD order, dependencies, risks
- Write the plan to `.kairos/<feature_folder>/03-implementation-plan.md` and stop — no source file is touched

**Step 3b — TDD Cycle (after plan approval)**
- Same implementer, re-invoked with the approved plan; PHASE 0 is skipped, not repeated
- Write tests FIRST (RED phase)
- Implement code to pass tests (GREEN phase)
- Refactor and run the related tests once, coverage reported over the changed files

_Input: `02-architecture.md` + project profile_
_Output: implementation plan → (approval) → code files + test files + coverage report_
_Saved to: `.kairos/<feature_folder>/03-implementation-plan.md`, then project paths + `.kairos/<feature_folder>/03-implementation.md`_

::: tip One artifact per feature, not per pass
The implementer is re-invoked on the same implementation for three different reasons: a planned wave from a multi-wave plan, a review loop iteration driven by code-reviewer or test-verifier findings, and a fix pass or manual re-run after you answered a gate. All three append to the **same** `03-implementation.md`: a `## Pass Log` records why each pass ran, and `## Files Written` is the union across all of them, each row naming the pass that last touched it. Loop iterations are additionally archived as `03-implementation-iter{N}.md`, but those are a per-iteration trail — the base file stays the cumulative record.

This matters because three readers treat that table as everything the feature shipped: `code-reviewer-agent` picks what to review from it, `release-planner-agent`'s Scope Coverage Check traces each in-scope item to it, and `_tracking.md` publishes it as Files Changed. A per-pass table made all three under-report with no error anywhere.
:::

::: info HITL checkpoint — Plan gate
User reviews the implementation plan (files, test cases, approach) **before any code is written**. Reject at zero cost.

The plan is a first-class artifact like every other phase output: written to disk unconditionally, opened in the editor (the one gate that still opens its artifact automatically, because it is the last one before source files change), and gated by the Orchestrator — never buried in the implementer's own transcript. Its `Risks` table goes through the same row-by-row Risk Disposition Loop as any other phase. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop pipeline` — Request changes re-runs the plan step with your feedback, and Approve is recommended unless the plan carries a `critical` or `high` risk
:::

::: tip Waves continue on their own unless something needs you
A large plan is split into waves, and each wave ends with `status: partial`. The implementer sizes each wave by the output it will write, not by how many files it touches: the plan gives every file an estimated token count (new lines written times 12, only the added or changed lines for a file it modifies), and a wave holds at most 10,000 estimated tokens and 12 files. A plan of many small edits therefore needs fewer waves than before, and a plan of a few large files needs more. The Orchestrator still checks every wave the way it checks a gate: the artifact contract, the ledger, and the files the wave touched against the plan's file lists. It reads the touched files from git (changes since `base_commit` and untracked files, `.kairos/` excluded) as well as from the implementer's own report. It stops and asks you only when one of those checks turns something up: a new risk rated `medium` or above, a new constraint, a failing test, a file outside the plan, an Escalate, or a malformed artifact. A test that was already failing before the change stops the run once: when the artifact calls it pre-existing and you approve that gate, KAIROS records it as a `Known failure:` decision and stops asking about that test from then on. Any other failing test, or a lower test count, still stops. Otherwise it writes one line to `_tracking.md`'s log and starts the next wave. Setting `wave_gates: every_wave` in `ledger/run.md`, or saying so at the start gate, restores a gate after every wave. The last wave's gate follows the rule in [Gates that continue on their own](#gates-that-continue-on-their-own).
:::

::: info HITL checkpoint — Code gate
User reviews generated code and test coverage before the review phase. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop`
:::

### Layered Mode: Implementer Lead + layer agents (Claude Code only, optional)

Opt-in: the Orchestrator never offers it. When you [ask for it](/setup/claude-code#how-to-ask-for-layered-mode) on Claude Code, it shows a short cost note and waits for confirmation before proceeding. (This mode was called Team Mode until v9.5.0; see [Layered Mode setup](/setup/claude-code#layered-mode-no-extra-setup) for what changed.)

**How it works, TDD across layers:**

The same RED → GREEN → REFACTOR discipline as the single agent, split across the same two phases (3a plan, 3b execution), but the Orchestrator coordinates the work across specialists with ordinary subagent calls, one stage at a time:

1. **Step 3a, Lead** analyzes the Architect output, scopes the layers in play and defines four binding contracts (API, database, test, pattern) before any layer agent starts. It writes `03-contracts.md` and `03-implementation-plan.md`, then stops. A contract that diverges from the Architect's output becomes a row in the plan's Risks table instead of a question the Lead cannot ask.
2. **HITL, Plan gate**, Orchestrator-owned, the same gate as the single agent. The plan carries the layer scoping and the Test Contract's full test-case list, so approving it approves the test plan too.
3. **RED**: the Orchestrator calls `teammate-tests-agent` alone. It reads the contracts from `03-contracts.md` and writes the tests, which all fail: that is correct and expected.
4. **GREEN**: the Orchestrator calls `teammate-backend-agent`, `teammate-frontend-agent` and `teammate-database-agent` in one message, one call each, only for the layers in scope. Each writes code to the contract and a report, `03-layer-<layer>.md`.
5. **VERIFY**: the Lead checks every layer against the contracts and runs the tests related to the files the layers wrote, not the whole suite (see [Test Scope](#test-scope)). Before any run it checks that the test environment can run them at all: a database the tests need and cannot reach stops the stage with one question to you instead of a long run of failures. The Lead is the only agent that runs tests at this point, so parallel layers never share a build or a database. If something does not match, the Lead writes fix tasks to `03-verify.md`, the Orchestrator calls only the layers named, and VERIFY runs again. A layer that misses the same contract field twice stops the run for your decision.
6. **REFACTOR**: the implementation layers improve their code in parallel, with the tests staying green.
7. **CLOSE**: the Lead re-runs the tests, updates the ledger and writes `03-implementation.md`. The close of the last planned wave runs the related tests over the whole change, with coverage over the changed files.

A review-loop or post-gate fix pass skips RED and REFACTOR: the Lead scopes the fix to the layers that own the files in question, those layers fix, and the Lead closes with the related tests only.

**Tests are written for the minimum the contract needs.** The Tests agent writes one test per behaviour an `AC-n` or a plan risk names, keeps a case only when a plausible mistake in the new code turns it red and no other case catches it, extends the tests the project already has before it adds a file, asserts what a caller observes, and keeps each test cheap to run (no sleep, expensive setup once, parameterized inputs). There is no coverage target unless a constraint or the project config declares one.

**What you see while it runs.** Claude Code starts every agent call in the background, so the Orchestrator's turn ends right after it dispatches a stage and nothing else prints until the call returns. The line it prints says which stage and round is running, which wave, which agents were called and when they started, plus how long the same stage took last time when `_usage.md` has it. A stage is long on purpose (the Lead's verify and close are Opus calls, the backend layer can run for half an hour): if the line stays on screen far past that figure, reply `continue` and the Orchestrator checks the call before it does anything else.

The Lead's old mid-run Test Plan Gate (between RED and GREEN) no longer exists: the 3a plan gate covers the same ground before any cost is incurred. Test quality itself is re-checked in Phase 5.

_Input: `02-architecture.md` + project profile_
_Output: contracts + implementation plan → (approval) → all layer files + contract compliance report + coverage report_
_Saved to: `.kairos/<feature_folder>/03-contracts.md` + `03-implementation-plan.md`, then project paths + `.kairos/<feature_folder>/03-layer-<layer>.md` + `03-verify.md` + `03-implementation.md`_

::: info Layered Mode needs no setup
It does not use Claude Code's experimental Agent Teams and needs no flag. `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` is no longer read by KAIROS. The `team/` agents ship with the plugin and are not mirrored to other tools, so use the single Implementer Agent anywhere but Claude Code.

| Tool | Layered Mode |
| --- | --- |
| **Claude Code (plugin)** | ✅ on request |
| Cursor, VS Code Copilot, JetBrains, Codex CLI, OpenCode, Kimi Code | ❌ not available |
:::

::: tip When is Layered Mode worth it?
Rarely. Use the single implementer unless you have seen the layers of your project drift apart without written contracts. On the runs measured so far Layered Mode was slower for about the same tokens: see [why it is no longer offered](/setup/claude-code#how-to-ask-for-layered-mode).
:::

---

## Review Wave (Phases 4, 4b and 5)

Code review, security review and test verification all read the same finished code, and none of them writes source. So once the code gate is approved, the Orchestrator starts every active reviewer at once, in parallel where the host supports it, one after another where it does not. Each still writes its own report (`04-review.md`, `04b-security-review.md`, `05-test-verification.md`); what changes is how you answer them.

- **One gate for the wave.** You see the three `## Summary` blocks together, the Risk Disposition Loop walks the rows of all three tables, and one decision closes the wave.
- **One fix pass.** Every row you mark **Mitigate now**, across all three reports, plus any change you ask for, goes to the implementer as a single pass, followed by one recheck scoped to that fix. The recheck runs only the reviewers the fix calls for: Code Reviewer when it touched non-test code, Test Verifier when it touched tests, touched non-test code of a project with a test suite (a targeted run over the related tests, never the whole suite) or fixed a test-verification finding, and not when it changed comments only (Code Reviewer checks that claim), Security Reviewer when it fixed a security finding or touched a file that review cited. Each skip is logged in `_tracking.md`, and a clean recheck continues without a gate. A recheck report is a delta: the rows about the fix, the checks and contract rows that changed or fail, and one line naming what is unchanged since the report it rechecks. No reviewer adds a section its template does not list. Older versions ran a fix pass and a recheck after each review phase.
- **One loop.** If you gave the run an auto-fix budget, the Orchestrator retries on its own while code review or test verification reports a `critical`/`high` issue or an acceptance-criteria gap, then runs every reviewer one last time before the gate. Security findings never trigger an automatic retry; they wait for you. See [Agentic Loop](/agentic-loop).
- **Who runs the tests.** Inside a wave only Test Verifier executes the test suite; Code Reviewer keeps its static checks and lint, so the two never build into the same output at the same moment. Findings both reviewers raise on the same line are merged by the Orchestrator.

- **Who writes the ledger.** Inside a wave none of the three reviewers writes `constraints.md`, `decisions.md` or `open-questions.md`. Each ends its own report with a `## Ledger Update` block, and the Orchestrator applies the three blocks one after another once all have returned, allocating the new ids itself and keeping a row `🔴 open` when two reviewers disagree about it. Two agents that read the same row and write it back in the same minute would otherwise overwrite each other. Parallelism costs nothing here: the slow work (reading code, running tests) stays parallel, and the write is a few seconds. Outside a wave a reviewer updates the ledger itself.

`qa-agent` (5b) is not part of the wave. It runs after the wave's gate, on settled code, and can still lead to one more fix pass of its own, with the same recheck rule. QA plan, release planner and documentation do not run as a wave of their own either: the QA gate can end in a fix pass that changes the code the other two read, the release planner, when you added it, has to see every row the others add in its final accounting, and documentation reads the deployment plan for its migration notes.

---

## Phase 4: Code Review (Code Reviewer)

- Check standards, naming, file structure
- Verify security (no hardcoded secrets, input validation, auth checks). Secret-pattern searches report file names or counts, never the matched text; the review also checks whether credential files are tracked by git (one you accepted as it is comes back only when a change touches it) and writes a tracked-secret row whose fix is to rotate the value, which never counts toward the automatic fix loop. A changed file the secrets guard blocks is not read: one `Unsure:` row says a person must check it
- Verify architecture and API contract compliance
- Check performance (N+1 queries, memory leaks)

_Input: generated code + test files_
_Output: a single Markdown file — frontmatter (status, pass/fail checks, issue counts) + report body (full issues table with impact, file:line, description, fix, disposition)_
_Saved to: `.kairos/<feature_folder>/04-review.md`_

::: info HITL checkpoint
Answered at the combined review gate, together with 4b and 5. `NEEDS_FIXES` issues you mark **Mitigate now** join the wave's single fix pass. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop`
:::

::: tip Effort modes — Lean, Trimmed, Full
Every phase agent reads `effort` in the same priority order: the orchestrator's invocation prompt first (you saw it at the Start Gate), then `00b-impact.md`, then its own inference as a last resort.

**Lean Mode** (`simple_fix`) — here, Architecture Compliance and Performance collapse to a one-line N/A unless the diff actually adds an endpoint/schema/integration point or touches a loop/query/hot path; the dependency-changelog check only runs when a dependency version actually changed. Correctness, Security, Simplicity, and Standards always run in full — those are what actually catch bugs on a small diff.

**Trimmed Mode** (`medium`) — the Full process, minus the sections nothing downstream reads: Performance collapses to a one-line check unless the diff touches a loop, query, or documented hot path. Every other check runs in full.

**Full Mode** (`significant_rework`, or an unknown effort) — unchanged.
:::

---

## Phase 4b: Security Review — optional (Security Reviewer)

Adversarial pass — the agent asks "how do I break this" rather than checking compliance boxes. The Orchestrator decides it at the implementation gate: it runs when `auth` or `integrations` is among the touched domains, when the ledger holds a `SECURITY`, `PRIVACY` or `COMPLIANCE` constraint, or when the architect's threat model left rows. Without an architect it also compares the domains with the files actually written. `add security-reviewer-agent` forces it. Read-only agent (`model: opus`).

- **Authorization and IDOR** — including nested payload mutations (a PUT on parent A that can silently modify a child belonging to parent B)
- **Authentication** on sensitive endpoints
- **Injection** — SQL, command, template, NoSQL
- **Secret handling** — hardcoded creds, secrets in logs or responses; searches return file names or counts, never matched text, and a changed file the secrets guard blocks becomes one `Unsure:` row instead of being silently skipped
- **Data over-exposure** — full model serialization, unfiltered list endpoints
- **Input validation** at the server boundary
- **Dependency risks** — known CVEs, deprecated crypto
- **Contract enforcement** — verifies that ownership constraints from `02-architecture.md` are actually present in code; gaps are flagged regardless of direct exploitability

_Input: implementation code + `02-architecture.md`_
_Output: a single Markdown file — frontmatter (status, finding counts) + report body (each finding's attack scenario, evidence, fix, and disposition; contract enforcement table)_
_Saved to: `.kairos/<feature_folder>/04b-security-review.md`_ (written by the Orchestrator — the agent itself is read-only)

::: info HITL checkpoint
Answered at the combined review gate. Findings you mark **Mitigate now** join the wave's single fix pass; none of them is ever retried automatically. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop`
:::

::: tip When to add the Security Reviewer
The rule above fires on its own for authentication, authorization and external integrations (a payment provider is one), and for any change under a declared `SECURITY`, `PRIVACY` or `COMPLIANCE` constraint. KAIROS's own flagship example (PCI-DSS Stripe payments) is a clear case. For user-owned data or a write endpoint the rule may not fire: say `add security-reviewer-agent` at the implementation gate when you want the review anyway.
:::

---

## Phase 5: Test Verification (Test Verifier)

- Verify test comprehensiveness (edge cases, error scenarios)
- Report coverage (a threshold only when declared), flag redundant tests
- Assess assertion quality

_Input: test code + coverage report_
_Output: a single Markdown file — frontmatter (status, execution/coverage summary) + report body (uncovered lines, AC mapping, issues table)_
_Saved to: `.kairos/<feature_folder>/05-test-verification.md`_

::: info HITL checkpoint
Answered at the combined review gate. Gaps and issues you mark **Mitigate now** join the wave's single fix pass. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop`
:::

::: tip Skips re-running tests on a clean first pass
`implementer-tdd-agent` runs the related tests over the whole change in its last planned wave, and reports coverage over the changed files in `03-implementation.md`. On the first test-verifier invocation for a feature — no prior `05-test-verification.md`, and that run shows a clean pass of the related tests over the change — Test Verifier reuses those results instead of re-running it. The static audit (comprehensiveness, assertion strength, determinism, hygiene, mocking, TDD reality check) always runs in full regardless; only the redundant command re-run is skipped. Any loop re-check, recheck after a fix pass, or standalone invocation always re-executes, at the rung [Test Scope](#test-scope) gives.
:::

---

## Test Scope

Until v9.7.1 every stop ran the whole suite: the implementer once, Test Verifier on every recheck, the Layered Mode lead at verify and again at close. On a project whose suite takes 25 minutes, a run with fix passes waited for it three to five times. A first fix kept one full run per stage; that still re-tested everything the change never touched. Now each agent checks the change and nothing wider, in two rungs:

1. **Files**: only the test files the change adds or touches.
2. **Related**: those, plus the tests that exercise the changed production files. The agent uses the runner's own option (`--findRelatedTests` in Jest, `related` in Vitest, the matching test modules in pytest, the changed packages in Go) or the project's `test-changed` command, see [Customizing](/customizing).

The **change set** is every file the run wrote (all passes of `03-implementation.md`'s `## Files Written`). A rung that runs "over the change set" resolves the related tests from all of it; "over the files of the latest pass" from that pass only.

| Agent | Runs |
|-------|------|
| Implementer, test-first | an earlier planned wave: files. The last planned wave: related, over the change set. A fix pass or a loop iteration: related, over that pass's files |
| Implementer, code-first | related, over the files it wrote |
| Test Verifier | its first run when no clean related pass exists to reuse, and the review loop's final pass: related, over the change set. Every other recheck: related, over the files of the latest fix pass |
| Layered Mode lead | the close of the last planned wave of the first pass: related, over the change set. Every other verify and close: related, over the files written since its last run |

**The whole suite runs only on a trigger:** the change reaches something no test imports directly (a manifest or lockfile, build or test configuration, a shared helper, fixture or setup file, a migration), `test-changed` is `off`, or you, an acceptance criterion or a constraint ask for it by name. One such reason buys one full run, in the last planned wave of the first pass, not one per wave or fix pass. An agent that cannot tell which rung applies takes the narrower one it can justify, says in its report what that may miss, and does not widen to the full suite to hide the doubt.

Coverage is measured on the run itself, restricted to the changed production files where the runner can do it, and reported as `over: changed files`; it is never presented as project-wide. A declared coverage target is judged over the changed files. Test Verifier writes `scope: targeted` in `execution`, reuses the implementer's numbers when it reuses its run, and on a recheck carries the earlier numbers forward for the files the fix did not touch.

**What this leaves open.** A regression in code the change never touched, or a coupling an import graph cannot see, is caught only by your CI: after the last KAIROS run the related tests are the last test run before you merge. Keep the whole suite in CI.

**Writing the fewest tests.** A test is written only when a plausible mistake in the lines the change writes turns it red and no other test, listed or existing, already catches it. That holds for every list the implementer is given (an issue's acceptance criteria or test cases, a triage handoff, a risk row): they are candidates, never a quota, and one test may cover several. A test you ask for, or one a constraint requires, is always written. The plan ends its test list with `Tests: N new, M extended, for K AC-n`, names for each new test the mistake that turns it red, and lists the cases left unwritten with their reason. The plan's Summary shows that count at the gate, and a `Drop first:` line names the tests the implementer would cut if you want fewer, with what each would leave uncaught: when there is one, the plan gate asks a second question, **Keep them** or **Drop them**. After approval the list is what gets written: every test beyond it is named with its reason, and the last wave reports planned against written. Test Verifier flags a test that no such mistake turns red, or code the diff left untouched, as a `medium` Hygiene issue, and reports a missing test only when a mistake in the changed lines would pass the suite.

**An issue's criteria are sorted, never rewritten.** When the issue lists acceptance criteria or test cases, the impact assessment marks each item `new` (behaviour the change adds or alters), `guard` (stays as it is, but a mistake in the change could break it) or `unchanged` (no line of the change can break it, so no new test), and the start gate shows how many need a new test. `pm-agent` writes no criterion for behaviour that stays as it is. An `unchanged` criterion with no test is not a coverage gap.

**Writing tests that are cheap to run.** Both implementers carry the rules in their test budget: assert at the lowest level that can see the outcome, create expensive setup once per file and not once per test, never wait on a real clock or network (fake the timer, fake the call), parameterize instead of copying a test, test one behaviour at one level, and keep end-to-end tests for what no lower level can see. Test Verifier flags a concrete violation (a real sleep, an application or database started in every test, the same behaviour asserted at three levels) as a `medium` issue under its Hygiene check.

Not measured: the rungs and the triggers come from reading where the suite ran in the agent files and from one report of a 25 minute run, and no run has used them yet. Read `scope: targeted` in the next `05-test-verification*.md` files, and look for a defect that reached CI and that a full run would have caught.

## Changelog

A run that changes what a user of the project can observe leaves an entry in the project's changelog. It is on by default; `changelog: off` in `.kairos-cfg/config` turns it off. The rule is one file, the [`changelog`](/skills/changelog/SKILL) skill, read by whoever changes code:

| Who | What it does |
|-----|--------------|
| Both implementers | write the entry in the same pass as the code, in the last planned wave; a fix pass corrects it when the visible effect changed |
| Layered Mode lead | writes it at `close`; layer agents never touch the file, because they run in parallel |
| Code Reviewer | flags a missing or wrong entry as a `medium` row |
| Documentation Agent | when it runs, finds the entry, marks it `Already done` and corrects it only where it disagrees with what shipped |

The entry follows the file's own format, under `Unreleased` unless the project's rules say otherwise. A project with no changelog gets a `CHANGELOG.md` holding that entry only: no history is backfilled and no version is invented. A changelog a tool generates (changesets, release-please, semantic-release, git-cliff) is never edited by hand; with changesets the run writes the change file. A change no user can observe (internal refactor, tests, CI) gets no entry, and the plan says `Changelog: no entry` with the reason. The file is listed as `Kind: docs`, so it starts no test verification and does not count as growth of the work.

Outside a run, `/kairos:changelog` applies the same rule to your current diff. There nothing enforces it.

With branches worked in parallel, two entries under `Unreleased` can conflict at merge time.

## Phase 5b: QA Plan (QA Agent) — optional

- Name the core: what the change fixes (the bug triage's root cause, or the requirement's outcome) and the one to three behaviours that mean it failed, so those cases come first
- Build the coverage complement: what Test Verifier reported as uncovered and routed `QA` or `QA + prep` (a `Dev` row is already an issue at the review gate and is not repeated here), plus every `AC-n` with a gap, keeping only what a person can actually reach through the product. When Test Verifier did not run (every `simple_fix`), read the tests the implementer wrote and the existing tests of the changed files instead of assuming coverage either way: a criterion that an assertion the agent read covers is cited with its `file:line` and leaves the plan, one no test names stays
- Keep a check for the tester only when it is manual for one of two reasons: no assertion can see the outcome (layout, focus order, the wording of a message on screen), or no developer environment can stage it (several applications, a configuration, two sessions on two machines, a role the developer lacks). A ledger row or decision that names such a check on a real device or setup counts too. Anything a unit, component or integration test could close is not a manual case: it is written as a risk row (`automatable gap`), and **Mitigate now** sends it through the fix pass to the implementer and the test verifier. "Not automated yet" is not "cannot be automated"
- Write one short list for the tester: at most 5 checks in all (3 in a `simple_fix`). New checks, regression retests, cases from earlier features and one exploration compete for the same places, and what does not fit is named at the gate
- Write it as a person reads it: what changed, what is needed before starting, the numbered checks, and what looks like a bug but is wanted. Each check says who is signed in, what to press, and right under the step what must be on screen. No tables, no `AC-n`, no code names, all in the issue's language, titles included
- Keep SQL, scripts, configuration and test data no screen can create out of the tester's plan. They become a developer's preparation, at most 4 tasks, each with the state to reach, how, which checks need it and what to tell the tester
- Mark who runs each check: a browser, when every step is in a web page of the product, one person at a time, with nothing paid, deleted or sent; a person otherwise. When end-to-end tests go in the code ([your choice](#end-to-end-tests-in-the-code-or-throwaway)) the implementer writes them and Test Verifier makes sure they are there; the QA agent only looks again, and a flow nothing covers goes back to the implementer as a risk row
- Keep the evidence for the gate: the check map (which check verifies which `AC-n`), the coverage complement, the risks and the sign-off
- Answer any `VERIFICATION` constraint declared upstream: which check covers it, or a `high` risk row when none does; `N/A` when none was declared, which is the normal case
- Select retests by grepping real callers of every changed symbol, and keep one only when no existing test exercises that caller. Select earlier cases from `.kairos/_qa-regression.md` only when the change can alter what they look at
- Append this run's reusable checks to that catalogue and retire the ones this change automated or removed
- State UAT sign-off per `AC-n` for the gate, and carry pm-agent's Outcome Criterion through verbatim
- Say so when there is nothing to verify by hand: `delivery: none`, a short artifact, nothing asked, posted or written. The gate still shows it, because a risk row may need a decision there

_Input: `05-test-verification.md` (optional), `01-requirements.md`, `03-implementation.md`, `00c-bug-triage.md` (optional)_
_Output: a single Markdown file — frontmatter (status, delivery, risk tallies) + the plan body_
_Saved to: `.kairos/<feature_folder>/05b-qa-plan.md`, plus `_qa-file.md` (the tester's plan), `_qa-comment.md` (what changed and a pointer, posted when the plan travels as a file) and `_qa-prep.md` (the developer's preparation, when there is any)_

::: info HITL checkpoint
User reviews the plan before it goes to whoever will execute it. `NEEDS_ATTENTION` is not a loop trigger — nothing re-invokes an implementer from here; it means a regression risk or an unverifiable acceptance criterion needs a human decision first.

`✅ Approve` · `✏️ Request changes` · `⏭️ Skip next` · `⛔ Stop`
:::

### End-to-end tests: in the code or throwaway

A Playwright or Cypress configuration in the repository does not say whether anybody still runs that suite. So when a change touches the frontend of a project that has one, the Orchestrator asks before the implementation plan, once per project:

| Answer | What happens |
|--------|--------------|
| **In the code** | the implementer writes or extends the end-to-end tests of the changed flows, Test Verifier makes sure they are there, and there is no browser run |
| **Throwaway** | no new end-to-end test is written. KAIROS checks those flows once in a browser at the QA step, after your yes, and leaves nothing in the repository. An existing test the change breaks is still updated |

One answer is recommended, with the facts behind it: whether a CI file runs the suite, when its tests last changed compared with the code, and whether a test already covers the screen being changed. A suite nobody has touched for more than two months while the code went on gets **Throwaway**. The question also says what those facts cannot tell: whether the suite passes today, because KAIROS has not run it.

Set `e2e-tests: suite` or `e2e-tests: browser` in the project config to settle it for the whole team, or `ask` to be asked at every run. A project without such a suite is never asked: its flows go to the browser run, and KAIROS does not introduce a framework.

**Throwaway does not mean forever.** A flow checked in a browser at every change costs time each time and never runs twice in the same way. So when the browser run ends, the QA agent names up to three passed flows that are worth a permanent test: one an earlier feature already had checked, the one a fixed bug broke, or one that must always hold. Before the QA gate KAIROS asks which to write, `None` included. The ones you pick go to the implementer, which writes them into the suite from the steps that just worked, and Test Verifier runs them. A flow checked before comes recommended, since it is the second time it costs work. The `e2e-keep` setting fixes the answer: `repeated` writes those without asking and proposes nothing else, `off` never proposes. In a project without a suite nothing is asked: one line names the flows that would be the first to write if you add one.

### Browser run

You do not have to ask for it. The line that announces the QA agent says that KAIROS runs the checks a browser can do after your yes, or why there is no browser run. Checks a run leaves for a later QA plan are listed as `To verify at QA`, because that plan decides who runs them.

The run keeps at most three browser tabs open. It works one account at a time, closes that account's tabs when its last check is done, and closes everything before it returns. A run that was cut off leaves its tabs listed in `_qa-run.md`: the next run closes them, or KAIROS tells you to close that browser window.

Checks a browser can do are not left to the tester. When the plan marks some, and **before** the QA gate, the Orchestrator lists what must be running, which role to sign in with and on which address, and asks you to start it. Something that is not up is asked for, never a reason to skip. When the checks need test data or another preparation, a separate question comes first: it names the script, the tool and the database, and you run it, because KAIROS never does. When you say it is ready, the QA agent runs those checks with Playwright MCP (or Chrome DevTools MCP) and the gate shows one table with the results.

| Result | What happens |
|--------|--------------|
| passed | the check leaves the tester's list |
| failed | it becomes a `high` risk row at the gate; **Mitigate now** sends it to the implementer, and only the failed checks run again after the fix |
| blocked | a service, a sign-in or data was missing: the cause is named and you are asked to fix it and run those again, or to leave them to the tester |

It opens only the address you confirmed, never uses the password of an existing account, never presses a control that deletes, pays or sends something, and puts back every value it changes. Records it had to create are named `QA KAIROS` and listed. An empty page counts as "no data" only after its requests were read: in the trial, two empty lists were really two failing calls.

When the site asks for a password, the agent signs up a throwaway account of its own, through the product's sign-up or an invitation, and tells you which one it left behind. When the product does not allow that (a company sign-in, a confirmation mail, a role only an administrator assigns), you sign in, in the window it opened.

Use a local or test site whose data may change. `qa-url` fixes the address and `qa-browser: off` turns the question off. Autopilot does not run it and lists the checks in its recap. The checks were tried by hand on one real project (9 screens passed, 2 blocked by the local setup).

::: tip Runs after the loop, and reaches the tester through the issue
Phase 5b runs only once the review loop has exited and the review gate has resolved — a QA plan written mid-loop describes code that is about to change again. It is also the one artifact whose reader sits outside the pipeline, so once you approve it the plan is delivered to the issue tracker when an issue reference was given. No `jira`/`glab` on the machine is fine: the Orchestrator prints a paste-ready comment instead of failing the phase. Nothing is posted or written to the repository before you approve the plan at its gate. That comment is the acceptance/QA split in practice: the issue's `AC-n` list stays developer-verifiable, and the setup a check really needs — two applications, a specific configuration, two sessions on two machines — travels with the plan instead of bloating the criteria. What the tester gets is an extract, not the report: the code evidence and the sign-off table stay at the gate. The whole is meant to fit one page.

**Preparation goes to the tracker, not to the tester.** When a check needs SQL, a script, a configuration or a deploy, the Orchestrator shows you the text above the QA gate and says where it goes: a **section in the issue** with a box per task (a comment on Jira, whose description cannot be rewritten safely), or a **linked task** with its own assignee. The `qa-prep` setting names the place; without it you are asked, once per project. Nothing is written before you approve the gate that says so. The linked task is the only issue KAIROS ever creates. The plan is then held until you say the preparation is ready, with the names the tester needs. The question comes back once at the end of the run, where the plan can also go out telling the tester what to wait for. Later, `send the QA plan` picks it up again. The GitLab option is read from `glab`'s own help and the Jira and Bitbucket commands from their documentation; none has been run against a real tracker, and a failure prints the text to paste.

**A plan with nothing to verify is not delivered.** When the tester's part is empty because every outcome is asserted by a named test or no person can observe it, the plan says `delivery: none`, the Orchestrator skips the delivery question, posts no comment and writes no file, and prints `QA plan: nothing to verify by hand`. A change that still started the agent (a frontend change, or one with no test file) does not leave a comment on the issue with nothing in it to do.

**You choose how the plan travels, when you approve it.** Projects differ in where a QA person looks, so the `qa-delivery` setting names the way and the gate repeats it: approving the plan sends it there, and `approve, write nothing` keeps it in `.kairos/`. Without the setting the Orchestrator asks after you approve, once per project, for a plan that has an issue and no epic. "Do not send it" is always one of the answers. **Comment on the issue**: the whole plan is one comment, nothing is uploaded or written. **File attached to the issue**: offered on GitLab when `glab` is installed, the file is uploaded to the project and the comment says what changed and carries the link; nothing enters the repository. **File in the repository**: written to the QA directory (the `qa-dir:` line of `.kairos-cfg/config`, or `.kairos/.qa-dir` when asked once per project, and only when this way is used) by `documentation-agent`, after you approve (a target inside the checkout the change was written in, such as an epic worktree, is accepted as well as one inside the project root), and it lands in your working tree so it travels with the merge request; until that merge the link points at a file that is not on the default branch yet. The recommended option is the comment, since a plan is at most 5 checks. No Jira CLI uploads files, so there the choice is a comment or the repository file. The upload is read from GitLab's documentation and has not been run against a real instance; when it fails the Orchestrator prints the path to attach by hand and a paste-ready comment instead of posting a pointer to nothing. Standalone, `qa-agent` has no Orchestrator to ask: it follows its own recommendation, prints the preparation instead of publishing it, and for a file it leaves `_qa-file.md` in the feature folder and prints the path to copy it to.

**An epic gets one cumulative plan.** When the issue belongs to an epic (an `Epic:` line, or the tracker's own parent link), every issue of that epic writes into the same file, `<qa-dir>/<epic>.md`. Each run rewrites only its own `## <issue>` section and its own row in the `## Issues` table at the top, which lists every issue with its size; the other issues' sections are never touched. The comment goes on the epic, not on the child issue. Read across the epic's issues, that table is also the catalogue by size: the `size:` labels group them in the tracker, the table groups them in the plan.
:::

---

## Phase 6: Deployment Planning (Release Planner) — optional, never derived

Runs only when you add it (`Add: release-planner-agent`, the manual pipeline, a ticked box in Decide each step). When the change ships a migration, a configuration key, a deployment or CI file or a dependency change, the review gate names the file and the line that adds it. Without it the close-out lists every constraint still open.

- Define deployment steps: the unit of release first, then pre-checks, staging and a rollout that fits the unit (a canary only where traffic can be split)
- Create rollback strategy with estimated time
- Define monitoring metrics and alert thresholds

_Input: verified code + architecture + identified risks_
_Output: a single Markdown file — frontmatter (rollback/monitoring summary) + runbook body (deployment steps, risk mitigation table, rollback checklist, monitoring)_
_Saved to: `.kairos/<feature_folder>/06-deployment-plan.md`_

::: info HITL checkpoint
User approves the deployment runbook (`06-deployment-plan.md`). This is the last gate of the numbered pipeline when `documentation-agent` does not run; approval then closes the phases and the Orchestrator moves to the [close-out](#tracking-file): it finalizes `_tracking.md`, offers to delete the phase reports and offers a project summary. It does not preclude running `retrospective-agent` afterward, a separate standalone follow-up you invoke directly whenever you consider the feature done. Presented via `AskUserQuestion`, not a printed menu.

`✅ Approve` · `✏️ Request changes` · `⛔ Stop`
:::

---

## Phase 6b: Documentation (Documentation Agent) — optional

- Read the project's existing documentation first (README, CHANGELOG format, docs directory) and match it
- List the user-facing surfaces the change altered, from the architecture's contracts and what the implementer actually shipped
- Draft the README, API reference, CHANGELOG entry and migration notes those surfaces need, as the exact text to be written; flag what it cannot write without inventing (a missing example, an undocumented error code) as a documentation gap
- Once you approve the draft, write it into the project's documentation files
- The changelog entry is the implementer's ([Changelog](#changelog)): this agent corrects or completes it, and writes one only when it is missing

_Input: `02-architecture.md`, `03-implementation.md`, `06-deployment-plan.md` (optional), the project's existing docs_
_Output: `06b-documentation.md`, then the documentation files it lists_
_Saved to: `.kairos/<feature_folder>/06b-documentation.md`, then README, CHANGELOG and `docs/**` in the project_

::: info HITL checkpoint
The Orchestrator runs this phase in two calls, like Phase 3, because the agent that writes real files outside `.kairos/` is a subagent and cannot ask you anything. The first call only drafts: `documentation-agent` writes `06b-documentation.md` and touches nothing else. The gate on it is the Orchestrator's. The second call runs only after you approve: the Orchestrator calls the agent again to write the files listed in `## Docs Touched`, exactly as the draft shows them, and the agent appends a `## Docs Written` table to the report. A file whose anchor text changed since the draft is left alone and reported, and nothing outside `.kairos/` is written before your approval. Resuming a run that stopped between the gate and the write shows the gate again. The draft holds text only for the files this run changes: no copy of the ledger, the review findings or the project summary (that has its own call at the end of the run). When a later pass or a new run needs the draft again, the agent edits the existing `06b-documentation.md` in place and changes only the rows whose surface changed; it never keeps a copy of the earlier draft.

`✅ Approve` · `✏️ Request changes` · `⛔ Stop`
:::

---

## Shared Ledger — Cross-Phase Project Memory

Each KAIROS run maintains three living files under `.kairos/<feature_folder>/ledger/` that accumulate shared state across all phases, plus two files the Orchestrator alone keeps there:

| File | Purpose | Seeded by | Updated by |
|------|---------|-----------|-----------|
| `constraints.md` | All constraints with per-phase accounting | PM Agent (or Context Extractor if run first) | Every agent |
| `decisions.md` | Architectural and implementation decisions log | Architect Agent | Any agent; the `Supersedes` cell only by the Orchestrator |
| `open-questions.md` | Cross-phase questions with answers, and deferred risks | Any agent or human (via HITL gate) | Any agent |
| `run.md` | The run's settings: effort, active agents, auto-fix budget, wave gates, phase gates, whether a hand-picked pipeline is saved to the issue yet (`manual_pipeline`), and the agents dispatched but not yet returned (`in_flight`) | Orchestrator, before Phase 1 | Orchestrator |
| `loops.md` | Auto-fix state while a retry is running, and the history of retries that did not converge | Orchestrator | Orchestrator; the checker adds its convergence signal |
| `asked.md` | One line per question put to the person: the question in a few words, the option marked `★ … (Recommended)` and the option chosen (risk-row dispositions are in `decisions.md`). For the human; no agent reads it | Orchestrator | Orchestrator |

Every agent reads all three files at the start of its call, so a row is kept short: a `Note` or an `Answer` is one line, the evidence as a `file:line` or a test name, and the reasoning stays in the report that holds it. The rule of a constraint stays whole, because a resolved constraint still binds.

`run.md` is what lets a pipeline resume in a later session with the same settings: the resumed run restores the effort, skips the agents that were never selected, and keeps the auto-fix budgets the human chose. `loops.md` keeps retry bookkeeping out of `open-questions.md`, so that file holds only what a person has to read.

`run.md` records the commit `HEAD` pointed at when you started (`base_commit`, left out outside a git repository), the KAIROS version and build it started with (`kairos_version`, left out when unreadable; a resume on another version prints a notice and goes on), whether the QA plan was delivered (`qa_delivered`) and the documentation written (`docs_written`), so a resume never reads `_tracking.md`, which is written for you.

`run.md` also records which agents were dispatched and have not returned. A report on disk never proves an agent finished: every agent writes its report before its ledger update and before it hands control back, so the file exists while the agent is still working. The Orchestrator therefore treats an agent as complete only when its call returns, and opens no gate and starts no other agent until then. The host delivers an agent's final report as a hand-back message a moment before the call's completion notice. The Orchestrator does not treat that message as the return, and it does not end its turn on it with text alone, because a notice that arrives after such a turn can fail to wake it. It does one bookkeeping step first, and a second one if no notice came with the first, and at the start of every turn it checks which notices it already holds. While it waits, its status line tells you what to do if nothing follows: reply `continue`. If the notice is there, the Orchestrator goes on to the gate. If it is not, or the notice says the agent stopped with background work of its own still running (a shell it left behind), and the agent's hand-back arrived, the agent has stopped writing and the host is only holding the call open: when its report has a final status and no test runner or build process is working in the worktree, the Orchestrator treats the call as returned, logs `returned by hand-back` and goes on without asking. In every other case it asks once whether the agent was stopped before it re-invokes anything, because the original may still be running. If a session ends first (a closed laptop, a stopped run), the next session finds the agent still marked in flight and re-invokes it, whatever report it left behind. When an agent returns, `run.md` names its artifact as the open gate in the same edit, so a session that ends before you answer, even in the middle of the row-by-row questions, resumes at that gate and never past it. A gate the Orchestrator continues without asking is not left open: `run.md` is set back to no open gate in the same edit that records the next agent as in flight. The implementers, `implementer-lead-agent` and `documentation-agent` define a recovery mode; any other agent is re-run from the start with its first prompt and replaces its own report. A recovering implementer reads `git status`, the approved plan and the earlier `03-implementation.md`, keeps the files that already match the plan, writes the ones that are missing and re-runs the tests before it reports. Around every agent that must not write outside `.kairos/` (all but the implementers, the layer agents and `documentation-agent`) the Orchestrator compares `git status` before and after the call, and flags a new path outside `.kairos/` at the gate.

Around every agent that may not write outside `.kairos/` (all but the implementers, the layer agents and `documentation-agent`), the Orchestrator compares `git status` before and after the call; a path that is new or changed prints `wrote outside .kairos/` and is added to the artifact's table as a high row, or repeated at the gate when it has none.

Feature folders written before v8.5.0 (with `_recap.md` or `audit-log.md`, or phase files and no `run.md`) are not resumed by version 10: the Orchestrator prints one line telling you to finish them with 9.10 or remove them.

### How the ledger works

**Forced accounting model** — at the end of every phase, each agent must update the Status column of every existing constraint row before adding new ones. An unaddressed constraint stays `🔴 open` and is visible to every downstream agent.

| Status | Meaning |
|--------|---------|
| `🔴 open` | Not yet addressed by any agent |
| `✓ resolved` | Constraint is satisfied — note how |
| `⚠ deferred` | Acknowledged but deferred (tracked in risk) |
| `♻ modified` | Constraint was changed — note new version |
| `❌ dropped` | Explicitly removed — note justification |

`open-questions.md` uses `🔴 open`, `✓ answered`, and `⚠ deferred`. A risk the human chose to **Defer** at a gate is written `⚠ deferred`, not `🔴 open`: nobody will answer it, so it is left out of the open-question count every gate shows, and the release plan lists it as a risk knowingly taken. A deferred row written by an older version, still `🔴 open` but marked `deferred risk`, is counted the same way.

**What you see at a risk row.** The gate words each option for what it does, in your language, and this page and the artifacts keep the short names. The name is what is written in the `Disposition` cell, the log and the ledger notes. Typing either the name or the wording answers the row.

| Shown at the gate | Name in the artifacts |
|---|---|
| Accept the risk, change nothing | **Accept** |
| Fix it in this run | **Mitigate now** |
| Someone else must decide | **Escalate** |
| Ship with it, track it as an issue | **Defer** |
| The issue's premise is wrong | **Refute premise** |
| Leave it open and continue | **Keep it open and go on** |
| Stop and wait for the answer | **Stop here** |

A question is at most two sentences: what is undecided and why now. What each choice leads to is in the option, never in the question, and no agent name appears in either (you read "the QA plan", not the agent that writes it). A row whose fix is only a manual retest or case already in the QA plan is recommended as **Accept**, because nothing in the code changes.

**Defer means tracked as a separate issue.** Each Deferred finding also gets an entry in `.kairos/<feature_folder>/_findings.md`, written for someone who never saw the pipeline and shaped as a SMART issue: the problem, how to reproduce it (only steps the artifacts show; a finding seen only in code says so), why it matters to the customer, one proposed fix, a pass-or-fail `Done when` and the evidence behind it (what was run, what was only read), with the technical trace in the last line. An entry carries no date, deadline or estimate: they would be guesses, so owner and schedule are set in the tracker by a person. You are told in three places: one line right after the gate that deferred it, the `## Accepted Risks` row of `_tracking.md` (which ends with a pointer to the entry's title), and the closing summary, which also appears when you stop the pipeline early. The summary lists the file and what to do with it: check the evidence, paste each entry as one issue, send a customer only the problem, why it matters and the proposed fix. KAIROS files nothing and never reads the file back, and the cleanup never deletes it. Choose **Mitigate now** to fix a finding in this run instead. Not measured: no run has used it, so read the entries people rewrite before filing as the sign the layout is wrong.

A **Mitigate now** whose fix is a check only a person can run before anything is built (a QA rerun on the reporter's data, an answer from the reporter) is not something a phase can satisfy, so it is written as a `BLOCKING — before build` constraint, not a `MUST` one. Before the first implementer call, and again on resume, the Orchestrator asks once per such row: **Check done** (you type the result, which goes into the row; a result that contradicts the assumed cause stops the run), **Build anyway** (the row is marked deferred and logged) or **Stop here**. It is on the autonomy floor, so no dial value answers it for you.

An **Escalate** writes two rows that point at each other: the `BLOCKING` constraint names its question (`BLOCKING — see Q7`), and the question names the constraint. The full re-walks (architect, and release planner when it runs) close the constraint from the question's answer, so answering the question is enough; without the release planner, the close-out lists any constraint still open.

A row whose Mitigation or Fix only points at a question that is already open (`Settle Q3 before the design`) is that question, so it is asked once and files no second question. If you have not been asked it yet, you get it with its alternatives, and your answer closes the question. If you already left it open, nothing is asked: the row gets `Escalate`, writes only its `BLOCKING` constraint pointing at the question, one line says so and `_tracking.md` logs the link. Answering the original question later closes both.

A row whose recommended answer is **Escalate** is asked in one step: the first question already shows up to two alternatives taken from the row's own Mitigation or Fix text, **Keep it open and go on**, **Stop here**, **Accept** when there is a free slot, and a free field for your own answer. When you pick **Escalate** on any other row, the same question follows in the same gate. An alternative or your own words settles the row (**Mitigate now**, with your answer in its note, or **Accept**) and the run continues. **Keep it open and go on** files the question as before, for someone who can answer it, and the row keeps its `Escalate`, so the stop signals that read it (a gate that would have continued, a recheck) still fire. **Stop here** files it and stops the run, resumable at the open gate. A row that states a false premise offers only the last two. The gate's recommended option no longer flips to Request changes because a row was escalated: the recommendation follows the rows and your answer.

When a phase contradicts an earlier decision and the human **Accepts** that conflict at the gate, the Orchestrator records the change in `decisions.md`'s `Supersedes` column. Later conflict scans skip the replaced decision instead of flagging it again. No phase agent writes that column: the agent being checked cannot switch off the check on itself.

### Why this matters

Without the ledger, information can be silently dropped between phases: a SOC2 compliance constraint captured by the PM but not echoed into `02-architecture.md` is invisible to the Implementer and Reviewer. The ledger eliminates this by making all cross-phase constraints and decisions explicit and persistent.

**Constraint & Decision Conflict Scan** — after every phase's own ledger update, the Orchestrator re-reads `constraints.md` and `decisions.md` and checks this phase's actual output against every row an *earlier* phase already resolved or recorded. A row's own Status cell only records what the acting agent *claims* happened — it never cross-checks itself against constraints or decisions from more than one phase back — so this is the only place that drift gets caught. A genuine contradiction becomes a `high`-impact row in the phase's own Risks/Issues table, resolved through the same HITL gate as everything else there.

At pipeline end, the Orchestrator counts `🔴 open` items in `open-questions.md` and warns if any remain unresolved before shipping.

> **Layered Mode**: only `implementer-lead-agent` reads and writes the ledger. The layer agents receive constraints through their binding contracts, not by direct ledger access.

---

## Tracking File

The ledger is written for the agents. `.kairos/<feature_folder>/_tracking.md` is written for you: the Orchestrator creates it before Phase 1, opens it in your editor once, and rewrites it after every event, so the same tab stays current for the whole run. No agent writes it and no agent reads it: every value in it comes from the ledger and the phase reports, and nothing the pipeline does, a resume included, depends on its content.

| Section | Rewritten or appended | What it tells you |
|---|---|---|
| `## Status` | rewritten every event | current phase, next step, what blocks the run, the questions and constraints still `🔴 open` |
| `## Issue Alignment` | rewritten every event | every `AC-n` as `pending`, `covered`, `manual`, `later` (it belongs to a slice this run does not build), `gap`, `changed` or `dropped`, and every scope change made along the way |
| `## Log` | appended, never rewritten | one line per event: each gate and your answer (with the rows accepted for you and the rows you dispositioned off the recommendation), each wave or gate continued automatically, each fix pass, loop exit, resume and stop |
| `## Phases` | one section replaced per gate | a few lines per phase, taken from that report's `## Summary` |

Every section that restates ledger rows (the status block and, once the run has finished, Open Questions, Open Constraints and Accepted Risks) is rewritten from one read of the ledger, so the file cannot disagree with itself: a question you answer or a constraint that resolves after the run has ended updates all of them, and is logged as an `after run` line.

A scope change is listed when a decision in `ledger/decisions.md` opens with `Scope:`. PM Agent, Architect Agent and the Orchestrator write that prefix when a decision widens or narrows what the issue asked, so the alignment section never has to guess.

Gates no longer open each report in the editor. The gate prints the report's path; reply `open` (or `apri`) and the Orchestrator opens it and shows the same gate again. The implementation plan is the one exception and still opens automatically.

**Open points at the end of the run.** When a question or a constraint is still open once the last gate has resolved, the Orchestrator asks first whether to go through them now. On yes it asks each one in turn, with a recommended answer when one exists: pick an alternative or type the answer, `Fix it in this run`, `Ship with it, track it as an issue`, or `Leave it open`. It then acts on the answers as a whole. A fix goes through one more fix pass and recheck, then the gate shows again with what is left (one fix round at most, offered only when an implementer ran and, as a warning, not recommended once the docs or the QA plan were delivered). A deferred point is written as issue text in `_findings.md` (KAIROS files no issue in the tracker, you paste it). A point you leave open stays in `_tracking.md` under Open Questions and Open Constraints, and the run closes. Nothing here is decided for you, at any `autonomy` value. A session that ends at this gate shows it again on resume.

At the end of the run the Orchestrator finalizes the file: Files Changed, the risks you chose to ship with, and the constraints still open. In Claude Code the model and token table is in a file of its own, `_usage.md` (see [Usage](#usage-model-and-tokens-per-agent)). It then offers to delete the phase reports it now summarizes; the ledger, `_tracking.md` and `_issues.md` are never deleted. Last, it offers a sanitized copy of the summary inside the project, because `.kairos/` may be gitignored. `documentation-agent` drafts it (`step: summary`), the Orchestrator no longer composes it: the agent reads each report's `## Summary`, the ledger and the implementation's file list, never `_tracking.md`, redacts what should not leave `.kairos/` (a security finding becomes its category and a takeaway that cannot be exploited, never an attack path), and writes `.kairos/<feature_folder>/_project-summary.md`. It ends the draft with a `## Target` line: the path it proposes, taken from where the project already keeps its documentation, or `docs/kairos-summaries/<feature_folder>.md` when nothing points elsewhere. The copy has its own gate, and the Orchestrator owns it: it prints the path (reply `open` to read it) and asks Approve, Request changes or Stop, and a different path is a Request changes. Only after Approve does it call `documentation-agent` again to check that the target is a documentation file and write it. Nothing reaches the project before you approve.

---

## Issue Tracker Integration

KAIROS supports **Jira**, **GitLab Issues**, and **Bitbucket Issues**. Provide an issue reference at the start of your request and the Orchestrator reads the issue first (a saved `## KAIROS Pipeline` section there is a saved decision, see [Templates](/setup/templates)). Each phase agent then has an optional step that posts its validated output as a comment, building the pipeline trace in the ticket history; with no `jira` or `glab` on the machine the step prints a paste-ready comment instead of failing. The Orchestrator itself writes to the tracker in three narrow cases only: the `size:` label (or, on request, a one-line comment) it sets when you confirm the Start Gate, the `## KAIROS Pipeline` section when you choose to save a pipeline, and the QA plan comment after you approve the plan. It never closes or transitions an issue.

| Tracker | Reference format | Example |
|---------|-----------------|--------|
| Jira | `PROJ-42` | `"Add Stripe payments — PROJ-42"` |
| GitLab | `#42` | `"Add Stripe payments — issue #42"` |
| Bitbucket | `#42` | `"Add Stripe payments — issue #42"` |

```bash
# Jira (jira-cli):
jira issue comment add PROJ-42 "## PM Analysis\n\n..."
jira issue comment add PROJ-42 "## Architecture Design\n\n..."

# GitLab (glab):
glab issue note 42 --message "## PM Analysis\n\n..."

# Bitbucket (REST API):
curl -X POST "https://api.bitbucket.org/2.0/repositories/{workspace}/{repo}/issues/42/comments" \
  -u "${BITBUCKET_USER}:${BITBUCKET_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"content":{"raw":"## PM Analysis\n\n..."}}'
```

---

## Error Handling

If any agent reports issues during its phase, the Orchestrator:

1. Flags the problem to the user
2. Asks whether to retry, skip, or abort the step
3. Provides recommendations based on severity
4. Continues to the next step when appropriate

After the third consecutive retry of the same agent on the same issue with no progress, it says so before asking again and suggests skipping the step, stopping the pipeline or rephrasing the input. It is a nudge, not a cap: you can still retry. When a skill the Orchestrator needs (`orchestrator-autonomy`, `-review`, `-resume` and the others) cannot be read, it says so in one line and does not improvise its rules: without `orchestrator-autonomy` the run asks everything (`autonomy: ask`), and for any other it asks you at that point.

---

## Final Output

After the last active phase resolves, the Orchestrator finalizes `_tracking.md` (see [Tracking File](#tracking-file)) and presents a consolidated summary. A section appears only for an agent that ran in this run, because [which agents run is derived](/setup/templates) and not fixed:

```
ANALYSIS (from PM Agent):
  - Scope, Constraints, Risks, Success Criteria

ARCHITECTURE (from Architect Agent):
  - Design Option Selected, Technology Choices
  - Integration Points, Database Changes, API Contracts

PLAN (from the Phase 3a implementer, gated before any code was written):
  - Files to Create / Modify, Test Cases, Waves, Risks dispositioned

IMPLEMENTATION (TDD, code-first or Layered Mode):
  - Code Files Generated, Test Files Generated or Test Decision
  - Coverage Report, TDD Verification, Contract Compliance (Layered Mode)

QUALITY (from Code Reviewer):
  - Standards Compliance, Security Check
  - Performance Analysis, Issues Found (if any)

SECURITY (from Security Reviewer):
  - Findings ranked by exploitable severity
  - Attack scenarios
  - Contract enforcement status (ownership constraints verified)
  - IDOR / ownership gaps

TEST QUALITY (from Test Verifier):
  - Coverage Status, Test Quality Assessment
  - Missing Coverage (if any)

DEPLOYMENT (from Release Planner):
  - Deployment Steps, Risk Mitigation
  - Rollback Strategy, Monitoring Plan

DOCUMENTATION (from Documentation Agent):
  - Docs Touched, Documentation Gaps (if any)

RUN METRICS (this run only):
  - Review wave outcome, fix passes, waves continued automatically, open ledger questions
```

::: tip What a run produces depends on what it covered
A run that covers every area ends with code, tests, review reports and a deployment plan. A run narrowed to `analysis` ends with `01-requirements.md` and `02-architecture.md` (or, for `scrivi le issue`, with `_issues.md`) and writes no code. The Orchestrator names the areas that did not run in the summary, and a later run can pick them up. Every run, whatever it covered, leaves `_tracking.md` with the status, the alignment with the issue's `AC-n` and the log of what you decided.
:::

---

## Usage: model and tokens per agent

In Claude Code the Orchestrator keeps `.kairos/<feature_folder>/_usage.md` current: after every agent that returns it has `scripts/usage.mjs` rewrite the file, so a run stopped halfway still has its table, and nothing is added to the agents' own reports. `/kairos:usage` prints the same report on demand. It has one row per agent call (the Layered Mode lead and layer agents are one grouped row, tokens and time summed) and a total; for every agent the Orchestrator dispatched, the model that actually answered, the peak context (the largest prompt one request of that call carried) and the input, output, cache-write and cache-read tokens, with a flag on any agent whose model differs from the `model.` lines in effect (see [Customizing KAIROS](/customizing)) or its own `model:` line. Under that table a second one shows the orchestrator's own session, the one line the agent rows leave out: it is a session total, kept out of the total above, and it also covers other issues run in the same session and any conversation after the run, so read it as an upper bound.

The figures are measured by `scripts/usage.mjs` from the subagent transcripts Claude Code writes under `~/.claude/projects/`, not reported by an agent about itself (a model asked its own name can be wrong). Each response is counted once, and the four token kinds stay apart because they are billed differently. Claude Code does not document the transcript format, so the script is best effort: when it finds nothing it understands, it says so and `_usage.md` is not written. `/kairos:usage --feature <folder>` reports every session of a feature; with no argument it reports the latest session, primary agent included. Every turn rereads its whole context, so tokens grow with turns times context and the peak is where to look first; [Keeping token use down](/customizing#keeping-token-use-down) shows how to compact earlier and how to read the effect here. It needs Node 18 or later. OpenCode and Kimi Code have no such transcripts and print nothing.
