# The KAIROS Agents

KAIROS orchestrates a core pipeline of 17 specialized AI agents, plus 5 optional agents for Layered Mode (a lead and four layer agents). Two agents run before the main pipeline: Context Extractor, standalone and launched by you, and Impact Assessment, which the Orchestrator dispatches when the pipeline derivation needs its facts (or reuses when you already ran it yourself). Bug Triage is the entry point when what you have is a defect rather than a feature — run directly by you, or offered by the Orchestrator at its Bug-Input Check and dispatched from there; the numbered core agents run in sequence coordinated by the Orchestrator, which derives which of them run from facts, including an optional Phase 6b (Documentation Agent). Three more agents — Retrospective, Improvement Advisor, and Dependency Audit — are standalone and run after work stops or outside any feature entirely, never invoked by the Orchestrator. Layered Mode agents are Claude Code only, dispatched by the Orchestrator, offered when a test-first change spans two or more layers, and activated only after you confirm.

::: tip Copy agents directly from the documentation
Need the raw agent definition to paste into your tool? Go to **[Agent Files](/agent-files)** — every agent is embedded as a ready-to-copy code block, auto-synced from the source files.
:::

::: warning Contributing — mandatory changelog entry
Every modification to an agent file must be accompanied by an entry in [`CHANGELOG.md`](/changelog). No exceptions.
:::

---

## [Context Extractor](/agents/context-extractor-agent)

Standalone, pre-pipeline — you launch it, the Orchestrator never does. Scans the codebase and an issue draft to produce a structured context file (`00-context.md`) that all downstream agents consume. Run this agent before launching the Orchestrator to give every phase accurate, verified knowledge of your stack, patterns, and conventions — without each agent re-scanning the repository independently.

It also records what the project documentation says about the area, from the repository's `docs/` and from an [Outline server](/skills-mcp#project-documentation-outline) when the project's `CLAUDE.md` says the documentation is there.

::: tip Optional enhancements
**Skills:** `deep-research` (built-in)
:::

---

## [Impact Assessment](/agents/impact-assessment-agent)

Pre-pipeline, issue-scoped grounding agent, and a required fact source for the Orchestrator's pipeline derivation. The Orchestrator dispatches it at Step 0e in **Orchestrated mode** (the same shape as Bug Triage) whenever a fact is needed: a derived run that covers analysis or development, or a manual pipeline where you ticked it. A run limited to review and delivery does not start it, because the code already exists. If `00b-impact.md` already exists because you ran it yourself, that file is reused. It answers two questions before any agent is chosen: How big is this? What already exists and what is missing?

Unlike the Context Extractor, which scans the full repository, this agent reads only the code the issue directly touches. It consumes `00-context.md` if already present rather than rescanning, and a bug triage (`00c-bug-triage.md`) the same way: the triage already reproduced the defect and searched its call sites, so the assessment takes the files, callers and domains from it and reads only what sizing the change still needs, never the same files twice. It reads in proportion to the change: when the issue or the triage names one or two production files, it reads those and the tests that cover them, widens only when what it read shows a criterion of a larger size (an endpoint, a schema change, auth impact, a third file, callers that need different behaviour), checks the callers and the source of what an `XS` or `S` change edits before it writes that size, and for an `XS` or `S` change writes a short artifact, one line each for assets and gaps. Output is `00b-impact.md` with a T-shirt size (`XS / S / M / L / XL`) and the effort estimate that follows from it (`simple_fix / medium / significant_rework`), domains touched (backend / frontend / db / auth / integrations), whether the project has a test suite, whether a contract changes, what kind of change the issue asks for, reusable assets with real file paths, gaps, and risks.

It also checks the project documentation for rules that bind the issue, from the repository's `docs/` and from an [Outline server](/skills-mcp#project-documentation-outline) when the project's `CLAUDE.md` says the documentation is there, and lists them under `## Documentation`.

The size counts production files only (tests, docs, lockfiles and generated files follow a change, they do not size it) and takes the smaller of two adjacent sizes when nothing forces the larger. It measures how much of the codebase the change moves, not hours, and it is a label for people: only the effort decides how thorough each agent is. The Orchestrator puts the size on the issue as a `size:` label once you confirm the Start Gate. It reports facts and never names an agent. The Orchestrator applies its selection rules to those facts and folds this agent's gate into the Start Gate, where you see the derived pipeline and confirm or correct it.

::: tip Optional enhancements
**Skills:** `deep-research` (built-in)
:::

---

## [Bug Triage](/agents/bug-triage-agent)

Standalone entry point from the other direction: a bug report rather than a feature request. Reproduces the defect first — a root cause for a symptom nobody observed is a guess with a citation — then isolates it, states the root cause at `file:line` with an evidence trail, separates it from the contributing factors that let it reach production, and rates severity on observed impact rather than on how hard the fix looks.

Finishes by recommending where the fix re-enters the pipeline: `quick-fix` (local cause, contained fix) sets the run's effort to `simple_fix` unless the impact assessment measured `medium` or more (a triage can raise the effort, never lower it), and `simple_fix` derives the short path with the code-first implementer, `full-pipeline` says the cause is structural and names the phase to start from, `not-a-defect` says the code behaves as designed and the expectation was wrong, or that the report cannot be confirmed on current code (fixed since it was filed, or resting on data only the reporter or QA holds): the Summary then names the check that settles it and who runs it. Before it runs anything the agent reads the report's date and lists what changed in the area since, so a cause is never ruled out by a default that did not exist when the report was filed. A reproduction that needs a precondition the report does not state counts as a mechanism, not a reproduction (`reproduced: no`). Output is `00c-bug-triage.md`.

Two ways in, same artifact. Run it yourself when the bug report arrives before any pipeline does. Or start the Orchestrator with the report: at its Bug-Input Check it recognises a bug report with no triage on disk and offers to run this agent first — accept, and it dispatches it in **Orchestrated mode**, where the agent writes `00c-bug-triage.md` and returns without a gate of its own, and the Orchestrator presents that artifact at its own gate. Alongside Impact Assessment, this is one of the two agents the Orchestrator may dispatch outside the numbered phases, and only from Step 0e: in that mode both skip every gate and question of their own and return the artifact, and the Orchestrator runs the Risk Disposition Loop and presents it, so nothing is lost by running them as subagents.

Never fixes anything. It has `Bash` to reproduce — run a test, read a log, `git blame` — and writes its own artifact under `.kairos/`, with one exception.

Before reproducing, it looks at what the project documentation says the behaviour should be: the repository's `docs/`, and an [Outline server](/skills-mcp#project-documentation-outline) when the project's `CLAUDE.md` says the documentation is there.

When the project is a git repository with a test suite and the defect can be stated as a behaviour, the cheapest reproduction is often a test: an existing one whose assertion, data or scenario misses the case, or a new one beside the code. The triage writes one only when the orchestrator tells it a build is certain (`Repro test: write`: the issue's `Areas:` line, a checklist with an implementer, a phrase such as `implementiamo` or `fix rapido`, or a resumed run that holds `development`). In every other case, and always when you run it on its own, it writes no code: it sets `repro_patch: proposed` and records the test to add or edit in `## Verification Handoff` (cases, data, assertion, the failure it must show, not run), for the issue text and for the implementer, who writes that test first. A defect that only a new test could reproduce is then `reproduced: no`. In `write` mode the triage may add or edit test files and their data or fixtures, only files git shows as clean (a file with uncommitted changes gets a new file beside it), never source, configuration or build files, and never more than three run-and-adjust rounds. The change stays in the working tree and is recorded in `00c-repro.patch`, with a `## Repro Patch` section (files, command, the red output) and a `## Verification Handoff` section (what to verify, where the test goes, the data, the assertion and how to confirm it). Then you choose: keep the patch, which the implementer takes as its RED (the test must fail on the unchanged source before any code changes), or discard it, which reverts it with `git apply -R` and leaves the handoff note for the implementer. KAIROS creates no branch and no commit. Without a suite, outside git, or for a defect no test can express, the triage and the implementer work as before.

::: tip Optional enhancements
**Skills:** `deep-research` (built-in)
:::

---

## [Orchestrator](/agents/orchestrator-agent)

Master coordinator — initiates workflow, routes tasks to specialist agents, manages phase transitions, and ensures quality gates are passed before moving forward.

The review wave's three reviewers do not write the ledger themselves: it applies their `## Ledger Update` blocks one after another, so two reviewers never overwrite each other. In Claude Code it also keeps `_usage.md`, the model and tokens of every agent call, rewritten after each agent returns and measured from the transcripts. It also keeps `_tracking.md`, the one file written for you rather than for the agents: current status, blockers, open points, how far the work has moved from the issue's acceptance criteria and scope, and a log of every gate, wave, fix pass and resume. It opens that file once and keeps it current; phase reports open only when you ask, except the implementation plan. It runs Code Reviewer, Security Reviewer and Test Verifier as one review wave with a single gate and a single fix pass.

---

## [PM Agent](/agents/pm-agent)

Analyzes requirements, creates detailed specifications, identifies edge cases, and documents acceptance criteria. Transforms a vague feature request into a precise implementation brief.

When the issue says the work lands in several steps (parts that ship at different times, parts blocked on another branch) or is `XL` with independent parts, it also writes a `## Slices` table: every acceptance criterion belongs to exactly one slice, a later run of the same issue keeps the earlier slices and IDs, and the test verification and the tracking file use the table to show a criterion of an unbuilt slice as `later` instead of as a gap.

When no development follows and no architect runs (say `scrivi le issue` or `write the issues`), it also writes `_issues.md`: paste-ready issues in product words, one per slice or one issue, in the layout of the [`issue-text`](/skills/issue-text/SKILL) skill. KAIROS never files them; see [Proposed Issues](/workflow#proposed-issues).

::: tip Optional enhancements
**Skills:** `deep-research` (built-in)
:::

---

## [Architect Agent](/agents/architect-agent)

Designs system architecture, plans database schema, designs API contracts, considers performance implications, and defines error handling patterns.

Writes a single `02-architecture.md`: a YAML frontmatter header (selected option, table/error-code counts) followed by the design doc body — the full data model and API contracts as Markdown tables. Integration points are one row per file (the `file:line` of the seam and what changes), never the code of the change, and the design carries no test list: the implementer derives its test cases from the criteria.

For bug-type inputs that state a reachability or severity claim, it also runs a **Premise Check** before designing: the claim is verified against the actual code, and a refutation surfaces as a `Premise refutation:` risk row — never as a deferrable scope question. The Orchestrator's Risk Disposition Loop gives such rows a dedicated disposition (**Refute premise**) and flips the gate's recommendation to **Stop pipeline**, so a pipeline cannot silently ship a fix for a scenario that cannot occur.

When the change alters what a user of an already-shipped flow can observe, it adds a **Behaviour Delta**: for each affected flow, what the user sees before and after, including on any new rejection or limit, with every new limit recorded as a constraint that names its unit. `N/A` otherwise.

When no development follows, it writes `_issues.md` too (as the last analysis agent, it adds the design notes the PM could not): paste-ready text, one issue per slice or one issue, in the layout of the [`issue-text`](/skills/issue-text/SKILL) skill. KAIROS never files them; see [Proposed Issues](/workflow#proposed-issues).

::: tip Optional enhancements
**Skills:** `deep-research` (built-in)  
Note: `trailmark/diagramming-code` skipped — plugin installs 10 skills, only 1 needed. Inline call graph analysis via Read + Grep is used instead.
:::

---

## [Implementer Agent — TDD](/agents/implementer-tdd-agent)

Implements code using **real TDD** (tests written before code). Runs tests iteratively until they pass, applies team coding patterns, and handles error cases explicitly. This is the **default implementer when the project has a test suite** and the change is not a `simple_fix` — the Orchestrator chooses it unless the architecture reports `test_first: no`. Works with Claude Code, API, and local models.

It runs as two Orchestrator invocations. Step 3a produces the implementation plan — `03-implementation-plan.md`, listing files to create and modify, every test case with its declared intent, TDD order and risks — and writes no source file. Step 3b re-invokes the same agent with the approved plan and runs the TDD cycle. The plan is written to disk unconditionally and opened in the editor, so it is reviewable on its own instead of scrolling past RED/GREEN output.

::: tip Optional enhancements
**Skills:** `coding-discipline` (internal), `verify` / `run` (built-in), `changelog` (internal)
:::

---

## [Implementer Agent — Code First](/agents/implementer-coder-agent)

Generates production-ready code **first, then the tests the project calls for** — no RED → GREEN cycle. Its plan carries a `## Test Decision`: where the touched modules already have tests it must extend them, a bug fix gets a regression test that fails without the fix, and a project with no test suite gets no tests plus a stated way the change was verified. Skipping tests anywhere else needs a written reason visible at the plan gate, and it never adds a test framework. Follows the same two-gate, two-invocation workflow as the TDD Implementer (step 3a plan approval, step 3b implementation approval), except on a `simple_fix`, where it runs once (`step: 3ab`), writes the plan file and goes straight on, so there is no plan gate. Compatible with all platforms.

The Orchestrator chooses it, right before the plan, for a `simple_fix`, for a project with no test suite, and when the architecture reports `test_first: no`; Test Verifier runs whenever it wrote a test, or wrote code in a project that has a test suite.

::: tip Optional enhancements
**Skills:** `coding-discipline` (internal), `verify` / `run` (built-in), `changelog` (internal)
:::

---

## Implementer Lead and Layer Agents: Layered Mode (Claude Code only, optional)

For complex multi-layer features, the Orchestrator can run the implementation in stages, across a lead and up to four layer agents, instead of the single Implementer Agent. It never offers it: it runs only when you [ask for it](/setup/claude-code#how-to-ask-for-layered-mode), on Claude Code, after you confirm. On the runs measured so far it was slower than one implementer for about the same tokens. (Until v9.5.0 this was called Team Mode.)

**Why Claude Code only?** Because nobody has run it elsewhere. The Orchestrator coordinates each stage as an ordinary subagent call, with no Agent Teams, no peer messaging, no shared task list and no live progress: every agent hands its work to the next through files in the feature folder, and `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` is no longer needed. The agents are not mirrored to OpenCode or Kimi Code (a separate decision, deferred), and the Orchestrator runs the mode only on Claude Code. See the [stages of Layered Mode](/setup/claude-code#stages) for the detail.

The [Implementer Lead](/agents/team/implementer-lead-agent) acts as coordinator of the contracts (not a coder). It creates binding contracts (API, database, test, pattern) and verifies the layers against them, while the Orchestrator dispatches the layer agents: Tests always, plus Backend, Frontend and Database only for the layers in scope.

### [Implementer Lead](/agents/team/implementer-lead-agent)

Contract owner and verifier, applying the full TDD discipline across the layer agents. Defines four binding contracts (API, database, test, pattern) before anyone starts, and is the only agent that writes the ledger and the contracts. The Orchestrator then runs the stages:

- **RED**: `teammate-tests-agent` runs first and alone; tests are written against the contracts before any implementation exists. The step 3a plan gate has already covered the test plan.
- **GREEN**: `teammate-backend-agent`, `teammate-frontend-agent`, `teammate-database-agent` run in parallel, one call per layer in scope; their goal is to write code to the contract so the pre-existing tests pass. They run static checks at most, never the full suite.
- **VERIFY**: the lead checks every layer against the contracts and runs the tests related to what the layers wrote, after confirming the test environment can run them (an unreachable test database stops the stage with a question to you), writing `03-verify.md`. Layers it names get a **FIX** call, then VERIFY runs again.
- **REFACTOR**: the implementation layers improve quality while keeping tests green.
- **CLOSE**: the lead re-verifies, updates the ledger and writes `03-implementation.md` last. Every run is limited to the tests related to the change, the widest at the CLOSE of the last planned wave of the first pass, see [Test Scope](/workflow#test-scope).

Does not write code itself, and is dispatched by the Orchestrator: running it on its own is not supported.

::: tip Optional enhancements
**Skills:** `coding-discipline` (internal), `changelog` (internal)
:::

### [Teammate Tests](/agents/team/teammate-tests-agent)

Test specialist — writes the tests of the RED phase of TDD (failing tests first), one per behaviour an acceptance criterion or plan risk names, extending the project's existing tests before adding files, and cheap to run. No fixed coverage target.

::: tip Optional enhancements
**Skills:** `coding-discipline` (internal), `verify` / `run` (built-in)  
**MCP:** Chrome DevTools MCP, Playwright MCP
:::

### [Teammate Backend](/agents/team/teammate-backend-agent)

Backend specialist — implements API routes and business logic exactly per the API contract defined by the Lead. Validates input, calls services, returns responses, and handles errors as specified.

::: tip Optional enhancements
**Skills:** `coding-discipline` (internal), `security-review` (built-in)
:::

### [Teammate Frontend](/agents/team/teammate-frontend-agent)

Frontend specialist — implements UI components and client code that calls the Backend APIs exactly per the API contract. Handles all response and error codes defined in the contract.

::: tip Optional enhancements
**Skills:** `coding-discipline` (internal), `verify` / `run` (built-in)  
**MCP:** Chrome DevTools MCP, Playwright MCP
:::

### [Teammate Database](/agents/team/teammate-database-agent)

Database specialist — creates schema migrations and rollback scripts exactly per the database contract. Adds indexes and constraints as specified.

::: tip Optional enhancements
**Skills:** `coding-discipline` (internal)  
Note: No generic database MCP available — all database MCPs are vendor-specific.
:::

---

## [Code Reviewer](/agents/code-reviewer-agent)

Checks code quality against standards, verifies pattern compliance, reviews architecture alignment, and suggests improvements. Runs in the review wave alongside Security Reviewer and Test Verifier; inside the wave it leaves test execution to Test Verifier. A defect it finds on lines the change did not introduce is marked `Pre-existing:`: it still reaches you at the gate, but never drives an automatic retry.

::: tip Optional enhancements
**Skills:** `code-review` (built-in), `security-review` (built-in), `coding-discipline` (internal, backs the Simplicity check), `changelog` (internal)
:::

---

## [Security Reviewer](/agents/security-reviewer-agent)

Adversarial security review — posture is "how do I break this", not "looks okay". Optional; runs in the review wave, alongside Code Reviewer and Test Verifier, when the Orchestrator derives it at the implementation gate (or you add it there). Its findings never trigger an automatic retry: they reach the implementer only through your decision at the gate. Read-only agent (`tools: Read, Grep, Glob, AskUserQuestion`, `model: opus`).

Covers eight categories: authorization and IDOR (including writes through nested payloads where a PUT on a parent can mutate a child belonging to a different parent), authentication on sensitive endpoints, injection (SQL, command, template, NoSQL), secret handling, data over-exposure in responses, input validation at the server boundary, dependency risks, and, only when a `PRIVACY` or `COMPLIANCE` constraint was declared upstream, compliance and privacy.

Also includes a mandatory **contract enforcement check**: reads `02-architecture.md` and verifies that ownership constraints defined by the Architect are actually present in the implementation code. Gaps are flagged regardless of direct exploitability.

Output is a single `04b-security-review.md`: frontmatter (status, finding counts) plus the full findings table — each ranked by exploitable severity, with a concrete attack scenario and remediation. Because this agent is read-only, the Orchestrator writes the file on its behalf.

::: tip Optional enhancements
**Skills:** `security-review` (built-in)
:::

---

## [Test Verifier](/agents/test-verifier-agent)

Verifies test quality, reports coverage (a threshold fails only when the project or a constraint declares one), flags redundant and unneeded tests (behaviour no criterion names, code the change did not touch), validates assertion quality, and ensures edge cases are covered. Blocks progression if test quality is insufficient. Runs in the review wave and is the only reviewer there that executes the test suite. It runs the tests related to the whole change on its first run and on the loop's final pass, and only those related to the fix on a recheck; the whole suite runs only on a trigger, see [Test Scope](/workflow#test-scope). Reads the architecture's Behaviour Delta, when there is one, to check that the new user-visible behaviour on shipped flows is actually tested.

::: tip Optional enhancements
**Skills:** `verify` / `run` (built-in)  
**MCP:** Chrome DevTools MCP, Playwright MCP  
Note: `coverage-analysis` skipped — `testing-handbook-skills` installs 15 skills (AFL++, fuzzing stack, etc.), only 1 needed. Inline coverage check used instead.
:::

---

## [QA Plan Agent](/agents/qa-plan-agent)

Optional Phase 5b. Plans the verification the automated suite cannot give: manual and exploratory test cases, regression retest selection, preparation needs, and UAT sign-off criteria. Every row traces to an acceptance criterion, an uncovered line from Test Verifier, the bug triage's reproduction, or a `file:line` caller found in the code — it never invents scenarios from the feature request. It writes for two readers: the gate gets the evidence, the tester gets product language only, opening with a `## Core` block that names what the change fixes and the cases that prove it, so the plan leads with what matters instead of listing every automation residue at the same weight. Each manual case carries a `Setup` cell — the applications, configuration, concurrent sessions, machines and roles the case needs — which is exactly what an acceptance criterion cannot carry without becoming unreadable. It is also the only writer of `.kairos/_qa-regression.md`, the project-wide catalogue of manual cases: it appends the reusable ones it wrote, retires those this change automated or removed, and at the next feature selects the existing `QA-n` cases whose area the change touched — the manual half of regression testing, which grepping callers cannot find. A tester is never sent to the developer's tools: no dev tools, scripts or hand edits to the database, because a case that needs them is either staged by a developer, named in `Setup`, or written up as a risk. It keeps the tester's part short on purpose, because QA testers complained that manual plans were long and complicated: at most 5 cases (3 in a `simple_fix`) of a one-line setup and three steps, 3 one-line regression retests, 4 data rows, one page in all. Every step says where it happens (app or web, by a label `Setup` defines once) and the expected result is tied to the step that produces it, at most two parts, each opening with its step number. When Test Verifier did not run, as on every `simple_fix`, it reads the tests the implementer wrote instead of treating every criterion as unverified, and a plan with nothing left for a person says so and is not delivered (`delivery: none`). Every manual case carries a `Who` cell, `QA` when a tester alone can stage and check it and `QA + prep` when a developer prepares a state first, and a `## Preparation` section ahead of the cases says whether a preparation phase exists or the cases are steps only. Test Verifier tags each uncovered row `QA`, `QA + prep`, `Dev` or `—`, and a `Dev` row a named test could close goes to the review gate as an issue, not to the tester. A check enters the plan only when no assertion can see the outcome or no developer environment can stage it; anything a unit, component or integration test could close is routed back as a risk row, and **Mitigate now** sends it through the fix pass to the implementer. The plan reaches the tester through the issue tracker, after you approve it, so nobody has to go looking in `.kairos/`, and you choose how at that moment: a comment on the issue, a file attached to the issue (GitLab) or a file in the repository (the directory comes from the `qa-dir` setting, asked once per project when it is not set). With an epic, every issue of that epic writes its own section into one cumulative repository file and the comment goes on the epic. The `AC-n` list in the issue stays the developer's to satisfy, and this plan is the manual half beside it.

---

## [Release Planner](/agents/release-planner-agent)

Optional, never derived: it runs only when you add it. Plans the unit of release, deployment steps, rollback procedures and monitoring for a release with steps a person must execute or a migration whose rollback must be written.

::: tip Optional enhancements
**Skills:** `verify` / `run` (built-in)  
Note: No generic deploy MCP available — all deploy MCPs are vendor-specific (Vercel, Buildkite, etc.).
:::

---

## [Documentation Agent](/agents/documentation-agent)

Optional Phase 6b, runs after the review wave, and after Release Planner when it ran. Writes feature-facing documentation in the **target project** — README updates, API reference entries, a CHANGELOG entry, migration notes for breaking changes — matching whatever doc conventions the project already has. The second agent in the framework, after the Phase 3 implementer, permitted to write real files outside `.kairos/`; scoped strictly to documentation, never source code. The Orchestrator also uses it at the end of a run: a `step: summary` call drafts the project summary (reading each report's summary and the ledger, redacting security detail, proposing a target path from the project's own docs layout) into `.kairos/`, and nothing else. The summary and the QA plan file are then two verbatim writes: the Orchestrator runs the gate itself, and only an approved draft is handed over, so the agent checks the target is a documentation file and writes it.

Run by the Orchestrator it works in two calls, like the implementer: a draft that writes only `06b-documentation.md`, and, after you approve it at the Orchestrator's gate, a write that applies the approved text to the documentation files. The CHANGELOG entry is normally already there, written by the implementer: this agent corrects it, and writes one only when it is missing. Output is `06b-documentation.md`: a Docs Touched table plus the drafted content, and a Documentation Gaps table (same 5-column shape as every other Risks/Findings table) for anything it can't confidently write without inventing details. It drafts only the text of files this run changes, restates no ledger row or review finding, and on a second pass edits the existing draft in place instead of writing it again.

---

## [Retrospective Agent](/agents/retrospective-agent)

Standalone, post-pipeline. Run any time after work on a feature stops — not necessarily after Release Planning; a `simple_fix` that skipped Phase 6 still has lessons worth capturing. Reads everything already on disk for that one feature (its phase artifacts and ledger) and distills 3–8 lessons, split Diataxis-style into **Why This Happened** (root cause) and **What To Do Differently** (actionable). Appends one dated entry to the project-root `.kairos/_lessons.md` — the only write in the framework that targets a path outside the current feature folder.

If the project gitignores `.kairos/` (the Orchestrator's Step 0c recommends it), `_lessons.md` would never reach git history — so after approval the agent offers to also append the same condensed entry to a durable in-project copy, discovered from the project's own docs (`README.md`/`CLAUDE.md`/`docs/`) or chosen by you. `.kairos/_lessons.md` remains the canonical store that agents read; the durable copy is append-only project documentation, mirroring the project summary the Orchestrator offers at Step 10d.

::: tip Optional enhancements
**Skills:** `deep-research` (built-in)
:::

---

## [Improvement Advisor](/agents/improvement-advisor-agent)

Standalone and infrequent — run every few features, not every run. Reads the accumulated `.kairos/_lessons.md` across all past features and looks for friction confirmed in 3 or more of them. For each confirmed pattern, drafts a new `.kairos/decisions/ADR-*.md` (`Status: Proposed`) proposing a concrete framework change, and refreshes `_lessons.md`'s curated `Recurring Patterns` table (capped at 10 rows — the only section the Orchestrator injects into every subagent prompt).

Never edits `agents/*.md`, `.opencode/`, `.kimi-code/`, or `docs/` itself — every ADR is a proposal a human applies by hand, the same "never self-implement" principle the Orchestrator follows for source code, applied here to the framework's own definition files.

---

## [Dependency Audit](/agents/dependency-audit-agent)

Standalone and periodic — run it every few months, outside any feature. Surveys the whole project's dependency surface and accumulated debt: known CVEs (with a judgment on whether the vulnerable path is actually reachable from this project, which the tooling cannot tell you), how far behind each direct dependency is and what kind of gap it is, license conflicts, packages declared but never imported, the same library resolved at several versions, and the small number of code areas where debt has genuinely accumulated.

Output is a prioritized backlog at the project-root `.kairos/_tech-debt.md`, overwritten on each run as a current-state snapshot. Each row is a candidate for one pipeline run, which a human starts.

Applies nothing — no upgrade, no lockfile regeneration, no package removal. Its boundary with the Security Reviewer runs both ways: that agent's Dependency Risks check covers what a single change introduces or bumps, inside a feature's review; this one covers the whole project, on demand.

::: tip Optional enhancements
**Skills:** `deep-research` (built-in)
:::

---

> **Want to copy an agent?** Go to **[Agent Files](/agent-files)** — every agent is embedded as a ready-to-copy code block, kept in sync with the source automatically.

> **Want to customize an agent?** Edit the corresponding file in the `agents/` folder of the repository — each agent is a plain markdown file with instructions you can tailor to your team's patterns.
