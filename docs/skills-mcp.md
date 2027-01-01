# Skills & MCP Enhancements

KAIROS agents declare **optional enhancements** via skills and MCP tools. The framework works fully without them — all enhancements are additive only. No skill or MCP is a hard dependency.

KAIROS does not recommend or depend on any third-party Skill marketplace. Every enhancement below is either an Anthropic-authored Claude Code built-in, an internal skill authored and shipped as part of the KAIROS plugin itself (installed with the plugin, same as every agent file), or an MCP server.

---

## How a Skill Actually Works

A Skill is one Markdown file (`SKILL.md`) with a YAML `description` header and an instruction body — a checklist, a format, a process. It is **not** injected into every prompt: Claude Code's `Skill` tool loads it on demand, only when the current task matches that `description`, and only into the agent that invoked it. This is different from an MCP server, which is a live external tool an agent calls repeatedly (a browser, a database, a deploy target) — a Skill is read-once instructions, an MCP is a running connection.

KAIROS ships its own internal skills, under `skills/` in this repo, for one reason: several agents needed the *identical* checklist (how to tally a Risks table, what error format to show on missing input) and duplicating that prose across 9+ agent files meant it would drift out of sync the first time one file got edited and the others didn't. Each internal skill lives once; every consuming agent's body just says "apply the `<name>` skill" and the shared text loads at that point instead of being copy-pasted per agent.

---

## MCP Tools

| MCP | Stars | Install | Agents that benefit |
|-----|-------|---------|---------------------|
| [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | 42.8k | See [install guide](https://github.com/ChromeDevTools/chrome-devtools-mcp) | `test-verifier-agent`, `teammate-tests-agent`, `teammate-frontend-agent` |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | 33.3k | See [install guide](https://github.com/microsoft/playwright-mcp) | `qa-agent`, `test-verifier-agent`, `teammate-tests-agent`, `teammate-frontend-agent` |

Chrome DevTools MCP enables screenshot capture, console inspection, network monitoring, Lighthouse audits, and custom in-browser assertions. Playwright MCP enables full E2E test execution against a running app.

::: tip KAIROS does not install or start these servers
The plugin ships no `.mcp.json`, on purpose: a bundled server would run unpinned third-party code on every machine, start a second copy next to one you already have, and load its tool schemas into projects with no UI. Install the servers yourself, once, where you want them:

```bash
claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest
claude mcp add playwright --scope user -- npx @playwright/mcp@latest
```

Both are also available as Claude Code plugins. Either way, run `/mcp` in the project and check the server shows as connected before expecting an agent to use it.
:::

::: warning Subagent tool access requires an explicit frontmatter grant
Installing the MCP server is not enough. `test-verifier-agent`, `teammate-tests-agent`, and `teammate-frontend-agent` run as Claude Code subagents (via the `Agent`/`Task` tool), whose `tools:` frontmatter is a strict allowlist — a tool not listed there is unreachable even if the MCP is connected session-wide, and even if the agent's body prose tells it to use that tool. `agents/test-verifier-agent.md`, `agents/team/teammate-tests-agent.md`, and `agents/team/teammate-frontend-agent.md` all list `mcp__chrome-devtools__*, mcp__plugin_chrome-devtools-mcp_chrome-devtools__*, mcp__playwright__*, mcp__plugin_playwright_playwright__*` in `tools:` for exactly this reason — if you add MCP tools to another agent, grant them the same way (`mcp__<server>__*` wildcards a whole server) or the agent will silently never call them.

Each server is listed under two names because the name depends on how it was installed. Added with `claude mcp add` (user or project scope), the server is called `chrome-devtools` or `playwright` and its tools start with `mcp__chrome-devtools__` or `mcp__playwright__`. Installed as a Claude Code plugin, the plugin name is part of the server name, so the tools start with `mcp__plugin_chrome-devtools-mcp_chrome-devtools__` or `mcp__plugin_playwright_playwright__`, and a grant written for the first form matches nothing. If your install uses another server name (`/mcp` lists it), add `mcp__<that name>__*` to the `tools:` of the three agents.

The three agents also list `ToolSearch`. Without it Claude Code loads the schema of every granted MCP tool into each turn of the agent; with it, only the names are loaded and the agent fetches a tool when it uses it. Keep `ToolSearch` in the list of any agent you grant MCP tools to.
:::

---

### Project documentation (Outline)

`impact-assessment-agent`, `bug-triage-agent` and `context-extractor-agent` look for what the project's documentation says before they describe or judge a behaviour: the repository's own `docs/` always, and an Outline server only when the project says its documentation is there. They are granted two read tools, `fetch` and `list_documents`, and no tool that writes.

Turn it on per project with a line in that project's `CLAUDE.md` (or `AGENTS.md`). A link to the collection lets the agents open it directly instead of searching the whole workspace:

```markdown
## Documentation
Project documentation is in Outline: https://<your-outline-address>/collection/<name>
```

With no such line the agents do not call Outline, unless the issue or the bug report links a document.

The server must be named `outline`, or be a claude.ai connector named exactly `Outline`. A connector with any other name (for example one that carries a company name) is not seen. Add one with your own Outline address:

```bash
claude mcp add --transport http --scope user outline https://<your-outline-address>/mcp
```

Then run `/mcp` to sign in. A workspace admin must have MCP turned on (Settings, Workspace, AI), and on a self-hosted install the address is your own domain followed by `/mcp` ([Outline's MCP guide](https://docs.getoutline.com/s/guide/doc/mcp-6j9jtENNKL)). Text read from a document reaches the model, so keep credentials out of documents the agents can search.

---

## Skills

### Built-in Claude Code skills

No install required — these ship with Claude Code.

| Skill | What it does | Agents that benefit |
|-------|---------------|---------------------|
| `code-review` | Structured multi-angle review pass (correctness, security, style, standards) | `code-reviewer-agent` |
| `security-review` | Adversarial security audit checklist — asks "how do I break this," not just "does this pass a compliance box" | `security-reviewer-agent`, `teammate-backend-agent` |
| `verify` / `run` | Actually executes the project (build, test, run) to confirm a change works, instead of trusting a static read of the code | `implementer-tdd-agent`, `implementer-coder-agent`, `test-verifier-agent`, `teammate-tests-agent`, `teammate-frontend-agent`, `release-planner-agent` |
| `deep-research` | Multi-source investigation pattern for open-ended questions, before committing to an answer | `context-extractor-agent`, `impact-assessment-agent`, `pm-agent`, `architect-agent`, `retrospective-agent` |

### Internal (KAIROS-authored) skills

No install required — these ship as part of the KAIROS plugin itself, under `skills/` in this repo, and are installed together with the agent files by `claude plugin install kairos@kairos-agents-framework`. A manual copy of `agents/` needs the `skills/` folder beside it, because agents read a skill by the relative link `../skills/<name>/SKILL.md`. Each row links to the actual `SKILL.md` — open it to see the full checklist, not just the summary below.

| Skill | What it enforces | Agents that use it |
|-------|-------------------|---------------------|
| [`agent-contract`](/skills/agent-contract/SKILL) | One shared `🚨 AGENT ERROR` format for a missing required input, instead of every phase agent inventing its own wording | `pm-agent`, `architect-agent`, `impact-assessment-agent`, `bug-triage-agent`, `code-reviewer-agent`, `security-reviewer-agent`, `test-verifier-agent`, `qa-agent`, `release-planner-agent`, `documentation-agent`, `retrospective-agent`, `dependency-audit-agent` |
| [`analysis-discipline`](/skills/analysis-discipline/SKILL) | Review-side counterpart of `coding-discipline`: evidence-backed findings, restraint on low-value nitpicks, scope-bounded investigation, brief direct pushback when the evidence contradicts the requested approach, and a sweep of the same defect class across the enclosing unit before any finding is recorded, pre-existing occurrences included | `context-extractor-agent`, `impact-assessment-agent`, `bug-triage-agent`, `pm-agent`, `architect-agent`, `code-reviewer-agent`, `security-reviewer-agent`, `test-verifier-agent`, `qa-agent`, `dependency-audit-agent` |
| [`constraint-taxonomy`](/skills/constraint-taxonomy/SKILL) | The closed `Category` vocabulary of `ledger/constraints.md`, written once at row creation and never rewritten, plus the reader/writer/gating rules that let a review section run only when its obligation was declared upstream — an obligation is never inferred from the code | every agent that creates or updates a constraint row, plus `code-reviewer-agent` (Accessibility), `security-reviewer-agent` (Compliance & Privacy) and `qa-agent` (Cross-Environment Verification), which are gated on it |
| [`contract-checklist`](/skills/contract-checklist/SKILL) | 9 questions to resolve before finalizing any API/DB contract — entity lifecycle, IDOR risk, idempotency, delete behavior, pagination, error shape | `architect-agent`, `implementer-lead-agent` |
| [`threat-model`](/skills/threat-model/SKILL) | Design-time STRIDE-lite: trust boundaries, attack surface added, who holds authority, what the attacker controls, data crossing the boundary, failure and abuse, blast radius — findings land in the architecture artifact's own Risks table | `architect-agent` (Step 5b) |
| [`migration-safety`](/skills/migration-safety/SKILL) | Expand/contract sequencing, lock duration at production row counts, idempotent and restartable backfill, reversibility, what a code rollback does to data already written in the new shape, ordering against the code deploy | `architect-agent` (when the data model changes), `release-planner-agent` (rollback strategy) |
| [`code-simplification`](/skills/code-simplification/SKILL) | REFACTOR-step checklist: what to simplify, how to confirm behavior didn't change, when to stop | `implementer-tdd-agent`, `implementer-coder-agent` (REFACTOR step) |
| [`test-scope`](/skills/test-scope/SKILL) | How much of the suite to run at each stop: test files or the tests related to the change (the whole suite only on a trigger), how a targeted run reports coverage, the `test-changed` setting, and the rules for writing tests that are cheap to run | `implementer-tdd-agent`, `implementer-coder-agent`, `test-verifier-agent`, `implementer-lead-agent` |
| [`issue-text`](/skills/issue-text/SKILL) | The layout of `_issues.md`: title, goal, acceptance criteria copied word for word, design notes in full when an architect ran, dependencies by title. Text for a person to paste, never a way to file issues | `pm-agent`, `architect-agent` |
| [`orchestrator-resume`](/skills/orchestrator-resume/SKILL) | Resume and new-run rules of Step 0b: archive a finished run, pick the resume point from `in_flight`, restore the run settings, migrate older folders. Moved out of the orchestrator, read only when the folder holds a `run.md` | `orchestrator-agent` |
| [`orchestrator-run-choices`](/skills/orchestrator-run-choices/SKILL) | The manual pipeline dialog, deciding agent by agent, and the once-per-project Manual QA, QA directory and end-to-end tests settings. Read where the orchestrator names each one | `orchestrator-agent` |
| [`orchestrator-writeback`](/skills/orchestrator-writeback/SKILL) | Saving a pipeline correction into the tracker issue as a `## KAIROS Pipeline` section, with the mandatory mode and the paste-ready fallback. Read only when there is a correction to save | `orchestrator-agent` |
| [`orchestrator-layered`](/skills/orchestrator-layered/SKILL) | The Layered Mode request (cost note and confirmation) and its stage runner (RED, GREEN, VERIFY, FIX, REFACTOR, CLOSE). Claude Code only. Read only when someone asked for Layered Mode | `orchestrator-agent` |
| [`orchestrator-closeout`](/skills/orchestrator-closeout/SKILL) | Step 10 sub-steps: finalize `_tracking.md`, present, the cleanup gate and the project summary. Read when the last phase gate resolves | `orchestrator-agent` |
| [`orchestrator-autonomy`](/skills/orchestrator-autonomy/SKILL) | The autonomy dial (`ask`, `shadow`, `balanced`, `trust`), the attention meter, which rows and gates the orchestrator may decide without asking, the floor that is always asked, and how each decision is logged and reverted. Read after the impact assessment passes its contract check and at any gate when `autonomy` is not `ask` | `orchestrator-agent` |
| [`orchestrator-readiness`](/skills/orchestrator-readiness/SKILL) | The readiness check of Step 0e: whether the issue says enough to build from, the `pm-agent` interview when it does not, the Scope Contract that later drift is measured against, and the XL size question. Read when the impact assessment has returned and analysis or development is in `areas` | `orchestrator-agent` |
| [`orchestrator-review`](/skills/orchestrator-review/SKILL) | Review calibration at the review gate and recheck gates: reading each row's cause and anchor, the recommended disposition by cause, the contract digest, Finish now and the uncertainty question. Read when a review wave or recheck has returned | `orchestrator-agent` |
| [`orchestrator-profiles`](/skills/orchestrator-profiles/SKILL) | The `profile.*` keys of the project's `.kairos-cfg/config`: which profile a run takes and how its `skip`, `add`, `areas`, `effort` and `auto-fix` lines rank against the issue, the prompt and the facts. Read at Step 0e when the config holds a `profile.` key | `orchestrator-agent` |
| [`orchestrator-repro-patch`](/skills/orchestrator-repro-patch/SKILL) | When `bug-triage-agent` may write a test (`Repro test: write` only when a build is certain, otherwise `propose`) and what the orchestrator does when it returns with a test patch pending or proposed: the Keep or Discard question, the revert, and what later agents are told. Read before dispatching the triage and when `00c-bug-triage.md` has `repro_patch: pending` | `orchestrator-agent` |
| [`orchestrator-qa-delivery`](/skills/orchestrator-qa-delivery/SKILL) | What happens after the QA gate: where the developer's preparation is published (section of the issue or linked task), then how the plan reaches the tester: the delivery question, the comment, the file attached to the issue (GitLab) and the file in the repository, the epic case and the tracker commands. Read before the QA plan gate and when it resolves | `orchestrator-agent` |
| [`orchestrator-qa-browser`](/skills/orchestrator-qa-browser/SKILL) | The browser run before the QA gate: asking the person to run the preparation and start what the checks need, dispatching the run, asking again when something was not up, and running the failed checks again after a fix. Read when the plan marks checks a browser can do | `orchestrator-agent` |
| [`qa-browser-run`](/skills/qa-browser-run/SKILL) | How the QA agent runs those checks: one browser call at a time, values put back, failed requests read before an empty page is trusted, and how the results change the plan. Read on `step: run` only | `qa-agent` |
| [`artifact-bookkeeping`](/skills/artifact-bookkeeping/SKILL) | Pure-arithmetic rules for tallying a Risk/Issue/Finding table by impact and deriving each phase's pass/fail status from a fixed threshold — no agent "eyeballs" a count | `pm-agent`, `architect-agent`, `impact-assessment-agent`, `bug-triage-agent`, both implementers, `implementer-lead-agent`, `code-reviewer-agent`, `security-reviewer-agent`, `test-verifier-agent`, `qa-agent`, `release-planner-agent`, `documentation-agent`, `dependency-audit-agent`, `orchestrator-agent` |
| [`artifact-template`](/skills/artifact-template/SKILL) | The mandatory 4-line `## Summary` head block every phase artifact opens with, and the fixed column sets for any table the Risk Disposition Loop parses — so a gate is readable in seconds and no two phases spell `Mitigation/Fix` differently | every agent that writes a `.kairos/` phase artifact, plus `orchestrator-agent` (reads the Summary at each gate) |
| [`coding-discipline`](/skills/coding-discipline/SKILL) | Pre-implementation checklist: scope discipline, no speculative abstraction, surface assumptions, trust boundaries, rare WHY-only comments, plain maintainable code (KISS, SOLID as judgement, no boilerplate or fragmentation) | `implementer-tdd-agent`, `implementer-coder-agent`, `implementer-lead-agent`, all 4 layer agents (`teammate-*-agent`), and `code-reviewer-agent`, which grades a diff against it |
| [`changelog`](/skills/changelog/SKILL) | The project changelog rule: every change a user can observe leaves an entry, in the file's own format; generated changelogs are never hand-edited; `changelog: off` turns it off. Read by the implementers, the Layered Mode lead, the code reviewer and the documentation agent, and usable by hand with `/kairos:changelog`. See [Changelog](/workflow#changelog) |
| [`secrets-access`](/skills/secrets-access/SKILL) | The rule about credential files and environment values: never read, print or search them, which names are blocked (a list generated from the hook script), the allowed existence checks and names-only searches, what to do when a value reaches the conversation, what the Claude Code hook enforces, and what it cannot catch | all 22 agents (17 core, 5 Layered Mode), through one link line in each body |
| [`issue-tracker-comment`](/skills/issue-tracker-comment/SKILL) | Shared jira/glab/bitbucket commands for posting a phase's output as a comment on the originating issue — whole file, title-prefixed, or the extract body `qa-agent` sends a tester (in an orchestrated run the orchestrator posts it, after the QA gate) | every phase agent's own optional tracker-comment step |

These replace what used to be third-party plugin dependencies (`karpathy-guidelines` and 11 Trail of Bits plugins) — see `CHANGELOG.md` for the removal. Their guidance was folded into each consuming agent's own checklist natively (a concrete check item, an unconditional process step) rather than gated behind "if this external skill is installed."

---

## Full agent × enhancement map

| Agent | Phase | Skills | MCP |
|-------|-------|-----------------|-----|
| `orchestrator-agent` | Coordinator | — | — |
| `context-extractor-agent` | Pre | `deep-research` | Outline (read) |
| `impact-assessment-agent` | Pre | `deep-research` | Outline (read) |
| `bug-triage-agent` | Pre (bugs) | `deep-research` | Outline (read) |
| `pm-agent` | 1 | `deep-research` | — |
| `architect-agent` | 2 | `deep-research` | — |
| `implementer-tdd-agent` | 3 | `verify`/`run` | — |
| `implementer-coder-agent` | 3 | `verify`/`run` | — |
| `code-reviewer-agent` | 4 (review wave) | `code-review` | — |
| `security-reviewer-agent` | 4.5 (review wave) | `security-review` | — |
| `test-verifier-agent` | 5 (review wave) | `verify` | Chrome DevTools MCP, Playwright MCP |
| `qa-agent` | 5b | — | Playwright MCP or Chrome DevTools MCP, for the [browser run](/workflow#browser-run) |
| `release-planner-agent` | 6 | `verify`/`run` | — |
| `documentation-agent` | 6b | — | — |
| `retrospective-agent` | Post | `deep-research` | — |
| `improvement-advisor-agent` | Post | — | — |
| `dependency-audit-agent` | Standalone | `deep-research` | — |
| `implementer-lead-agent` | Layered | — | — |
| `teammate-backend-agent` | Layered | `security-review` | — |
| `teammate-database-agent` | Layered | — | — |
| `teammate-frontend-agent` | Layered | `verify`/`run` | Chrome DevTools MCP, Playwright MCP |
| `teammate-tests-agent` | Layered | `verify`/`run` | Chrome DevTools MCP, Playwright MCP |

Every agent above also applies whichever internal (KAIROS-authored) skill from the table above fits its role — omitted here since this table tracks *optional* enhancements, and the internal skills are a native part of each agent's own process, not a bolt-on. `agent-contract` specifically is omitted from every row above for the same reason and because it applies almost universally (see the internal-skills table above for its full agent list), not per-phase.

---

## Gaps (no generic solution available)

- **Database MCP** — no mature generic database MCP exists. All database MCPs are vendor-specific. `teammate-database-agent` has no MCP enhancement.
- **Deploy MCP** — all deploy MCPs (Vercel, Buildkite, etc.) are vendor-specific. `release-planner-agent` uses `verify`/`run` for smoke testing but has no generic deploy automation.
- **LSP** — useful for type-aware code navigation, but no implementation with sufficient adoption exists (all available LSP MCP wrappers have under 400 stars). Excluded pending a more mature option.
