# What you start yourself

Most of KAIROS starts on its own during a run. What is on this page does not, so it helps to know it exists. The [use cases](/use-cases#things-you-start-yourself) show when each one pays off.

## Commands

Type them in Claude Code, with the plugin enabled.

| Command | What it does | Use it |
|---|---|---|
| `/kairos:setup` | sets models, effort and a standing pipeline, by asking you | once per project, or to lower token use |
| `/kairos:dashboard` | one page with every issue: status, size, tokens, open points | to see where things stand ([guide](/dashboard)) |
| `/kairos:usage` | model and tokens of each agent call, measured | after a run that felt expensive |
| `/kairos:view <file>` | one report as a readable web page | to read or show a long report |
| `/kairos:changelog` | writes the changelog entry for your current diff | for a change made outside a run |

```
/kairos:dashboard C:/projects --since 2026-12-01
/kairos:usage --feature issue-42_add-stripe
/kairos:view 04-review.md
```

## Agents you start by hand

Start each one in its own session, with `claude --agent kairos:<name>`.

| Agent | What you get | Use it |
|---|---|---|
| `context-extractor-agent` | stack, patterns and conventions, in `00-context.md` | before the first run on a large or unusual project |
| `bug-triage-agent` | the cause of a bug with evidence, in `00c-bug-triage.md` | to understand a bug without fixing it yet. In a run, the orchestrator offers it |
| `retrospective-agent` | lessons from a finished feature, in `_lessons.md` | when work on a feature ends, before deleting its reports |
| `improvement-advisor-agent` | proposals to improve KAIROS, from lessons that repeat | every few features |
| `dependency-audit-agent` | vulnerabilities, old versions and debt, in `_tech-debt.md` | every few months |

None of them changes your source code.

## Agents you add to a run

They belong to the pipeline, but need your request.

| To get | Type at the start or at a gate | Or write in the issue |
|---|---|---|
| a release plan with rollback | `add release-planner-agent` | `Add: release-planner-agent` |
| [Layered Mode](/layered-mode): a lead and one agent per layer | `layered mode` | `Add: implementer-lead-agent` |
| a security review the rules did not pick | `add security-reviewer-agent` | `Add: security-reviewer-agent` |

To add the same agent to every run of a project, write a [profile](/customizing#profiles-a-standing-pipeline-shape).

## Words that change a run

In the message that starts the run:

| You write | Effect |
|---|---|
| `autopilot` | no gates, one confirmation at the end |
| `ask all` | every question |
| `trust` | fewer questions than the default |
| `analyse`, `make ready` | analysis only |
| `write the issues` | analysis, ending in text for your tracker |
| `implement` | the whole pipeline |
| `quick fix` | code and review only |
| `wrap up` | review of a change already made |
| `decide each step` | asks you about each agent |
| `profile <name>`, `no profile` | picks a profile, or none |

`autopilot`, `ask all` and `trust` must stand alone, between commas or on their own line. Italian forms work too: see [all the phrases](/setup/templates#say-what-the-run-is-for).

At a gate:

| You write | Effect |
|---|---|
| `open` | opens the full report, then shows the gate again |
| `every gate` | stops at every gate from now on |
| `revert R3` | reopens a decision KAIROS took for you |
| `add <agent>`, `skip <agent>` | changes the rest of the run |
| `size as comment` | at the Start Gate: writes the size as a comment, not a label |

After a run, `send the QA plan` delivers a plan that was waiting for its preparation.

## Checklists you can call by hand

The agents read these by themselves during a run. In Claude Code you can also call them on your own work:

| Command | Use it on |
|---|---|
| `/kairos:threat-model` | a design, before building it |
| `/kairos:contract-checklist` | an API or data model about to be fixed |
| `/kairos:migration-safety` | a database migration |
| `/kairos:code-simplification` | code that works but is hard to read |

Outside a run they are advice: no gate follows and nothing is recorded. The full list is in [Skills](/skills-mcp).
