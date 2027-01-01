# Skills and tools

A **skill** is a short set of instructions for one job, such as a checklist or a format. An agent opens it only when it needs it, so it takes no space the rest of the time. A **tool server** (MCP) is a program an agent can use, such as a browser.

- **Skills** come with KAIROS. There is nothing to install.
- **Tool servers** are optional, and you install them yourself.

You never have to start a skill for a run to work. Each name below opens the full text.

## Skills you can call yourself

Agents use these during a run. They also work on their own, in Claude Code, on your design, diff or code.

| Type | What it does | In a run, used by |
|---|---|---|
| [`/kairos:changelog`](/skills/changelog/SKILL) | writes the changelog entry for your current diff, in your file's format | implementers, code reviewer, documentation |
| [`/kairos:threat-model`](/skills/threat-model/SKILL) | asks who could attack a design, from where and with what effect | architect |
| [`/kairos:contract-checklist`](/skills/contract-checklist/SKILL) | nine questions to settle before fixing an API or data model | architect, Layered Mode lead |
| [`/kairos:migration-safety`](/skills/migration-safety/SKILL) | checks a migration: locks, restarts, way back | architect, release planner |
| [`/kairos:code-simplification`](/skills/code-simplification/SKILL) | makes code simpler without changing what it does | implementers |

See them in a real situation: [a changelog entry](/use-cases#a-changelog-entry-without-a-run), [a second look at your own work](/use-cases#a-second-look-at-your-own-work).

## Skills the agents use on their own

Useful to read if you want to know why KAIROS behaves as it does.

**How they work**

| Skill | What it sets |
|---|---|
| [`analysis-discipline`](/skills/analysis-discipline/SKILL) | findings need evidence, no nitpicking, say so when the facts contradict the request |
| [`coding-discipline`](/skills/coding-discipline/SKILL) | plain code, nothing beyond the request, few comments |
| [`test-scope`](/skills/test-scope/SKILL) | which tests to run and which to write. See [Tests](/tests-and-changelog) |
| [`secrets-access`](/skills/secrets-access/SKILL) | never read passwords or keys. See [Secrets](/secrets-guard) |
| [`constraint-taxonomy`](/skills/constraint-taxonomy/SKILL) | the kinds of constraint, and which checks each one turns on |
| [`qa-browser-run`](/skills/qa-browser-run/SKILL) | how the QA agent uses the browser. See [QA](/qa#the-browser-run) |

**How they write**

| Skill | What it sets |
|---|---|
| [`artifact-template`](/skills/artifact-template/SKILL) | the five-line summary and the tables of every report |
| [`artifact-bookkeeping`](/skills/artifact-bookkeeping/SKILL) | how findings are counted and when a step counts as passed |
| [`issue-text`](/skills/issue-text/SKILL) | the layout of the issues it prepares for you |
| [`issue-tracker-comment`](/skills/issue-tracker-comment/SKILL) | the commands to comment on Jira, GitLab and Bitbucket |
| [`agent-contract`](/skills/agent-contract/SKILL) | the error shown when an input is missing |

## Skills of the orchestrator

Each covers one situation. The orchestrator opens it only when that situation comes up. They are not commands: you get there with the words in the last column.

| Skill | What it covers | How it starts |
|---|---|---|
| [`orchestrator-resume`](/skills/orchestrator-resume/SKILL) | picking up a stopped run, or starting a new one on the same issue | you name an issue that already has a folder |
| [`orchestrator-run-choices`](/skills/orchestrator-run-choices/SKILL) | choosing agents by hand, and the questions asked once per project | **Choose the pipeline myself**, `decide each step` |
| [`orchestrator-readiness`](/skills/orchestrator-readiness/SKILL) | a vague issue, or a very large one | the issue says too little, or measures `XL` |
| [`orchestrator-profiles`](/skills/orchestrator-profiles/SKILL) | the standing pipeline of a project | a [profile](/customizing#profiles-a-standing-pipeline-shape) in the settings |
| [`orchestrator-repro-patch`](/skills/orchestrator-repro-patch/SKILL) | the failing test a bug triage can leave | a bug report |
| [`orchestrator-autonomy`](/skills/orchestrator-autonomy/SKILL) | what may be decided without asking you | on by default. See [the dial](/customizing#fewer-questions-the-autonomy-dial) |
| [`orchestrator-autopilot`](/skills/orchestrator-autopilot/SKILL) | a run with one confirmation at the end | `autopilot` |
| [`orchestrator-layered`](/skills/orchestrator-layered/SKILL) | a lead and one agent per layer | `layered mode` |
| [`orchestrator-review`](/skills/orchestrator-review/SKILL) | reading the findings and what to recommend | after every review |
| [`orchestrator-qa-browser`](/skills/orchestrator-qa-browser/SKILL) | getting ready for the browser checks | a QA plan with checks a browser can do |
| [`orchestrator-qa-delivery`](/skills/orchestrator-qa-delivery/SKILL) | sending the plan to the tester | you approve the QA plan |
| [`orchestrator-writeback`](/skills/orchestrator-writeback/SKILL) | saving your pipeline changes in the issue | you changed the pipeline at the Start Gate |
| [`orchestrator-closeout`](/skills/orchestrator-closeout/SKILL) | open points, clean-up, and findings that arrive late | the end of a run |

::: tip Installed by hand?
The agents look for the `skills/` folder next to the `agents/` folder. Copy both.
:::

## Browser tools

Needed for the [browser checks](/qa#the-browser-run) of the QA step, and useful to the test review on projects with a user interface. Install one of them, or both:

```bash
claude mcp add playwright --scope user -- npx @playwright/mcp@latest
claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest
```

| Server | Best for |
|---|---|
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | going through a flow as a user would |
| [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | looking at the console, the network and performance |

Type `/mcp` to check that the server is connected. Both also exist as Claude Code plugins. KAIROS does not install them, so nothing runs on your machine that you did not choose.

::: details The server is connected but the agents do not use it
An agent can use only the tools named in its own file. `qa-agent`, `test-verifier-agent`, `teammate-tests-agent` and `teammate-frontend-agent` know these servers by their usual names, `playwright` and `chrome-devtools`, and by their plugin names.

If `/mcp` shows another name, install the server with one of the names above. In your own copy of the agents, you can instead add `mcp__<name>__*` to `tools:`. Keep `ToolSearch` in that list: without it every tool description is loaded on every turn.
:::

## Project documentation (Outline)

Before they judge how something works, `impact-assessment-agent`, `bug-triage-agent` and `context-extractor-agent` read your repository's `docs/`. They can also read an [Outline](https://www.getoutline.com) workspace. They never write to it.

**1. Connect the server**, with your own address. It must be named `outline`, or be a claude.ai connector named exactly `Outline`.

```bash
claude mcp add --transport http --scope user outline https://<your-outline-address>/mcp
```

Type `/mcp` to sign in. An Outline administrator must have turned MCP on ([guide](https://docs.getoutline.com/s/guide/doc/mcp-6j9jtENNKL)).

**2. Say so in your project's `CLAUDE.md`**, with a link to the collection:

```markdown
## Documentation
Project documentation is in Outline: https://<your-outline-address>/collection/<name>
```

Without that line the agents do not open Outline, unless the issue links a document.

::: warning
What the agents read is sent to the model. Keep passwords out of those documents.
:::

## Claude Code's own skills

Some agents can also use skills that ship with Claude Code. Nothing to install.

| Skill | Used by |
|---|---|
| `code-review` | `code-reviewer-agent` |
| `security-review` | `security-reviewer-agent`, `teammate-backend-agent` |
| `verify`, `run` | the implementers, `test-verifier-agent`, `release-planner-agent`, `teammate-tests-agent`, `teammate-frontend-agent` |
| `deep-research` | `context-extractor-agent`, `impact-assessment-agent`, `bug-triage-agent`, `pm-agent`, `architect-agent`, `retrospective-agent`, `dependency-audit-agent` |
