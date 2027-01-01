# What's new in v10

Version 10 is about how many questions a run asks you, and about one place to configure it. Three new concepts, one cleanup that breaks old folders, and a few rules that got stricter. If you only read one thing, read the first section.

## Autopilot (10.2)

**Start a run, walk away, confirm once at the end.** Write `pilota automatico` (or `autopilot`) in the prompt, or pick `Autopilot` when the run asks. Gates continue, findings with a concrete fix are fixed, and only what would change the issue or upset the work stops it. No commit, label or comment is written. It closes on a recap of every decision and uncertainty, and nothing is complete until you confirm it. Read [Autopilot](/autopilot).

## Fewer questions, all of them traced

A run used to stop at every gate and on every risk row, and in real runs almost every answer was the option already marked `(Recommended)`. v10 adds an **autonomy dial**: KAIROS takes that recommended option for you when the stakes are low, writes down that it did, and lets you undo it.

| Concept | What it is |
|---------|-----------|
| **Dial** | `autonomy: ask`, `shadow`, `balanced` (default) or `trust`, in `.kairos-cfg/config` or as a phrase in the launch prompt (`ask all`, `trust`) |
| **Attention meter** | a score from the size and risk of the issue, raised by each surprise during the run. While it stays under the dial's limit KAIROS decides low-risk rows itself; past it, it asks |
| **Floor** | what is never decided for you by these values (autopilot, added in 10.2, has its own rules): security findings of medium impact or more, scope and product decisions, anything written outside `.kairos/` or posted to a tracker, irreversible steps, failures, every `critical` row |
| **Drift alarm** | if the work grows past what you approved (a file outside the plan, a dropped criterion, an unannounced contract change), KAIROS stops deciding and asks what to do with the extra work |
| **Revert** | `revert R3` at any gate reopens a row KAIROS decided and asks it normally. A second surprise puts the run back to `ask` |
| **Shadow** | asks exactly as before and logs what `balanced` would have decided, so you can see the saving before you turn it on |

The tracking file gains an `Autonomy` line and an `Auto-decisions` section, and the next gate that asks tells you what was decided for you. The limits are first estimates: small fixes had most rows decided in the first real runs, and a large issue with a contract change asked nearly everything. Full description and every case in [Configuring KAIROS](/customizing#fewer-questions-the-autonomy-dial).

Because most answers are "take the recommended one", the recommendation has to carry its own argument. Every question now puts the `(Recommended)` option first, and its description opens with `Why this one:` followed by a fact of your issue or project (a criterion, a file, a constraint, an earlier answer) and the alternative it beats. A reason that would fit any project ("lowest risk", "safe default") does not count; KAIROS reads the cited file or artifact until it has a real one.

## Models and effort by group (10.2)

Agents doing the same kind of work now share a model and an effort, and you change them with one line per group (`model.reviewers: opus`, `effort.reviewers: high`). `pm-agent` moved to Opus, the three delivery agents to Haiku at `high` (`documentation-agent` at `medium` since v10.3.0), and every agent but the orchestrator ships its effort, so what the agents spend no longer depends on the effort of your session. See [Models and effort](/customizing#models-and-effort).

## Less loaded on every turn (10.2)

Agents that use MCP tools now load a tool's description only when they use it. With browser servers connected, the first call of `test-verifier-agent` went from 48K to 30K tokens, and the orchestrator no longer carries every artifact tool on each turn. [Keeping token use down](/customizing#keeping-token-use-down) lists what else a session carries, and what you can do about it.

## The project documentation is read (10.2)

`impact-assessment-agent`, `bug-triage-agent` and `context-extractor-agent` read the repository's `docs/` before they describe or judge a behaviour, and an Outline server when your project's `CLAUDE.md` says the documentation is there. See [Project documentation](/skills-mcp#project-documentation-outline).

## One configuration file

Everything you can set lives in `.kairos-cfg/config`: the models, the dial, the manual QA answer, the QA plan folder, the related-tests command and two close-out answers (`cleanup` and `project-summary`, so the two questions at the end of a run can be answered once for good). One `key: value` per line, committed with the project, written by `/kairos:setup` for the model lines. [Configuring KAIROS](/customizing) now opens with the five things most people want to change, lists every key with the place that wins, and ends with a troubleshooting table.

## A thin issue gets interviewed once

Before the pipeline starts, KAIROS checks whether the issue says enough to build from: does it state an observable result, does it name a screen, endpoint, entity, role, file or job, and did the impact assessment find the facts it needed. When at least two are missing it says which and asks: **Interview first**, **Proceed as written** or **Stop here**. The interview is at most three questions a round and two rounds, each one citing the file or screen that raised it, with two or three readings and a recommended one. The answers become a **Scope Contract** in `00d-interview.md`: goal, acceptance criteria, what is out of scope, slices. Every later agent receives it, an out-of-scope item is recorded as a decision, and touching one stops the run, so the contract is also what the drift alarm measures against. Waiving the interview is your call and costs the run some of its room to decide on its own. It is a question at every dial value.

## Review rows say whose job they are

Every row a reviewer writes now carries a cause and the thing it is measured against, so KAIROS stops asking you to bless a defect that is the work's own debt and stops letting the work absorb a requirement the issue never gave. The seven causes are `Work:`, `Extra:`, `Issue:`, `Design:`, `Pre-existing:`, `Taste:` and `Unsure:`. A reviewer proves the cause with a lookup before it writes it (the criterion, constraint or decision cited, the `file:line`, the diff hunk) and KAIROS re-checks what a lookup can prove: a row that fails is read as `Unsure:`.

What changes for you: the recommended answer follows the cause; scope questions and unverifiable rows are always asked, at every dial value; only `Work:` rows start or feed the automatic fix loop, and a recheck reports rows about the fix only, with the nits counted in one `Held back` figure; the review gate prints `Review found:` (the split by cause) and `Contract:` (criteria covered, scope rows, unsure, polish held back, fix passes, drift); when no work row, criterion gap, scope or unsure row stands, **Approve** reads `Approve and finish now`; and an open `Unsure:` row or a criterion still without a test is asked once before the gate, with **Finish it now**, **Move it to a later slice**, **Cut the criterion** and **Stop**. A reviewer `status` the gate's answers made stale is recomputed after the dispositions.

## A plan that says what each file is

Both implementers' plan tables now carry a `Kind` column (`code` or `test`, and `docs` for the changelog, the same values as the files each implementer reports as written) on every file they list. KAIROS counts the production files in a plan to tell whether the work grew past the issue, which is how the drift alarm knows. You do not set it; you will see it when you read a plan.

## A bug triage can reproduce with a test

When the project has a test suite and the run is certain to build (you said `implementiamo` or `fix rapido`, the issue's `Areas:` line holds `development`, or the saved pipeline ticks an implementer), the triage can add a failing test, or change the assertion or the data of an existing one that misses the case, run it, and show you the red output. The change stays in the working tree and is saved as `00c-repro.patch`. After the triage you keep it, so the implementer starts from a test that is already red for the reported reason, or discard it and hand the implementer a note on what to verify and where to cover it. Only test files change, never ones with uncommitted work of yours, and KAIROS makes no branch and no commit.

In every other run (a triage on its own, `analizziamo`, `dev ready`, or an issue key with the areas still unasked) the triage writes no code at all. It records the test it would write, or the existing one to change, in the `## Verification Handoff` of `00c-bug-triage.md` (cases, data, the assertion, the failure it must show, marked not run), and an analysis run copies it into the issue text. When the run later builds, the implementer writes that test first. A bug that only a new test could reproduce is then reported as not reproduced, so the triage gate can stop more often. Projects with no test suite work exactly as before.

## A finding that arrives after the run is asked, not dismissed

Sometimes a message reaches the session after a run has finished: the host's own review after a push, a bot, a late agent notice. KAIROS no longer decides those alone. It looks the finding up in the run's ledger and review files, shows the matching row (`already known: 04b R3`) or says it is not there, and asks once what to do: nothing (already accepted), write follow-up issue text, fix it in a new run, or ignore. It asks at every autonomy setting, because no review loop is left to fix it. A confirmation or date is quoted only when a ledger row holds it. KAIROS also waits for background commands it started before it completes, commits or pushes.

## A known broken test stops a run once

A test that already fails before your change used to stop the run at every gate that reported it: the implementation gate, then each recheck. Now the first stop names the test and what the artifact says about it (pre-existing). If that was the only reason to stop and you approve, KAIROS writes a `Known failure:` row in the decisions and stops asking about that test from then on (the row lives in the feature folder's ledger, so it also holds for a later run of the same issue; delete the row to make the test count again). Any other failing test, or a lower test count, still stops.

## The size can go on the issue as a comment

At the Start Gate KAIROS sets a `size:<XS|S|M|L|XL>` label on the issue so the tracker can group an epic's issues by size. If your team does not group by label, reply `size as comment` (or `size come commento`) and KAIROS posts one line instead, `KAIROS size: M (effort medium)`. The label stays the default, and the confirmation of the start says which one was used. Only the size is posted: the impact assessment is not, because a comment of findings and risks ages as soon as the run decides them. Details in [the development workflow](/workflow#phase-0-prep-pipeline-derivation).

## Layered Mode shows as one row in the usage report

A Layered Mode run calls a lead and up to four layer agents, many times each, so the usage table used to grow by a row per call. `_usage.md` and `/kairos:usage` now show them as one grouped row: tokens and time summed, the peak context the largest of its calls, the members and the number of calls in the Agent cell, and the model flag set when any member ran on a model other than the one its agent file names. `/kairos:usage --json` still prints one row per call. See [Usage](/workflow#usage-model-and-tokens-per-agent).

## Stricter than before

- **A criterion with no test is always asked.** A Test Verifier row that names an `AC-n` with no covering test and no `VERIFICATION` row is never accepted automatically, at any dial value, and no longer by the quick-fix shortcut either. It is the only trace of a criterion nobody verified.
- **Declared obligations are asked too.** A row of medium impact or more on a `SECURITY`, `PRIVACY` or `COMPLIANCE` constraint is not accepted by the quick-fix shortcut any more.
- **Checklists get effort presets.** A saved pipeline checklist with no `Auto-fix` line now takes the auto-fix budget of its effort, like every other path.

## A pipeline shape you write once

If most of your runs skip the same agents (no QA plan and no documentation on backend work, say), write that as a profile in the project's `.kairos-cfg/config` instead of typing it into each issue. `/kairos:setup` has a guided path for it, **Pipeline profile and close-out answers**, which also stores the two answers asked at the end of every run (`cleanup`, `project-summary`).

A profile is a set of overrides of the lowest rank. KAIROS still derives the pipeline from the facts of each run: your issue's `## KAIROS Pipeline` section, the words you type to start a run and anything you answer at a gate win over it, a skip of an agent whose rule fires is allowed and named at the gate with the rule, and an `add` never widens the areas of a run. `profile <name>` or `no profile` in the launch prompt picks one for a run. No profile line touches `autonomy`. Full reference: [Configuring KAIROS](/customizing#profiles-a-standing-pipeline-shape).

## The release plan is opt-in

`release-planner-agent` no longer runs because a rule fired. Add it (`Add: release-planner-agent`, a profile's `add` line, the manual pipeline, or a box in Decide each step) for a release with steps a person must execute or a migration whose rollback must be written. When the change ships a migration, a deployment or CI file, a configuration template or a dependency change, the review gate names the file and the line that adds it. Without the plan, the close-out lists every constraint still open, so nothing the plan used to close disappears silently.

## The project changelog is kept (10.1)

Whoever changes the code now writes the changelog entry in the same pass, so a small fix no longer ships without one because the documentation phase did not run. It is on by default, adds no agent call and no gate, and `changelog: off` turns it off. See [Changelog](/workflow#changelog).

## Layered Mode only when you ask (10.1)

The Orchestrator no longer offers Layered Mode. A run uses one implementer unless you write `layered mode` in the launch prompt or at a gate, add `Add: implementer-lead-agent` to the issue, or pick it in the manual pipeline. On the runs we measured it was slower than one implementer for about the same tokens, and its parallel layers saved only a few minutes. Numbers and how to ask: [Layered Mode setup](/setup/claude-code#how-to-ask-for-layered-mode).

## Every report names its issue (10.1)

The title of each report and ledger file now carries the feature folder, which holds the issue key: `# Code Review — PROJ-42_add-stripe-payments`. Files written by earlier runs keep their old titles.

## Upgrading from 9.x

- **Old folders do not resume.** A feature folder written before v8.5 (`_recap.md`, `ledger/audit-log.md`, or phase files without `ledger/run.md`) is not resumed: KAIROS prints one line telling you to finish it with 9.10 or remove it.
- **Per-setting files are ignored.** `.kairos-cfg/models`, `.kairos/.models`, `~/.kairos-cfg/models`, `.kairos-cfg/manual-qa` and `.kairos-cfg/qa-dir` are no longer read. Move their lines into `.kairos-cfg/config`. Answers KAIROS asked for itself are still kept in `.kairos/`.
- **The default changes.** A run with no setting now behaves as `balanced`. To keep every question, add `autonomy: ask` to the project config.
- **Little else moves.** The phases, the gates you already knew and the agent files keep their names. New: `00d-interview.md` when a thin issue is interviewed, a cause prefix on every reviewer row, and the five new orchestrator skills (`-autonomy`, `-readiness`, `-review`, `-profiles`, `-repro-patch`) the plugin ships and a manual install must copy.
