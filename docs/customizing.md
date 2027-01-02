# Settings

Everything you can set lives in one small text file, `.kairos-cfg/config`, in your project. One `key: value` per line, every line optional. Without the file, KAIROS uses its defaults and asks when it needs an answer.

## Start here

| I want | Do this |
|---|---|
| to use fewer tokens | run `/kairos:setup` and choose **Economy** |
| fewer questions | `autonomy: trust`, or [autopilot](/autopilot) for one run |
| every question | `autonomy: ask`, or type `ask all` when you start |
| the same agents skipped or added every time | a [profile](#profiles-a-standing-pipeline-shape) |
| no questions at the end of a run | `cleanup: keep` and `project-summary: no` |
| KAIROS to stop asking about testers | `manual-qa: no` |
| QA plans always in the same place | `qa-delivery: comment` and `qa-prep: section` |
| no browser checks | `qa-browser: off` |
| KAIROS to leave your changelog alone | `changelog: off` |

An example of a project file:

```
# .kairos-cfg/config
autonomy: balanced
model.reviewers: opus
effort.reviewers: high
manual-qa: yes
qa-delivery: comment
qa-prep: section
test-changed: npm test -- --findRelatedTests {files}
```

Commit it, and the whole team gets the same behaviour.

::: danger Never put a secret here
The file ends up in git. No setting needs a password or a key.
:::

## All the settings

### How much it asks

| Key | Values | Default |
|---|---|---|
| `autonomy` | `ask`, `shadow`, `balanced`, `trust`. See [the dial](#fewer-questions-the-autonomy-dial) | `balanced` |

### Models and effort {#models-and-effort}

| Key | Values | Default |
|---|---|---|
| `model.<group>` | `opus`, `sonnet`, `haiku`, `fable` | see below |
| `effort.<group>` | `low`, `medium`, `high`, `xhigh`, `max` | see below |
| `model.<agent>` | the model of one agent, used when its group has no line | none |

Agents that do the same kind of work share a group. These are the shipped values:

| Group | Agents | Model | Effort |
|---|---|---|---|
| `analysis` | `pm-agent`, `architect-agent`, `impact-assessment-agent`, `bug-triage-agent` | `opus` | `medium` |
| `security` | `security-reviewer-agent` | `opus` | `medium` |
| `reviewers` | `code-reviewer-agent`, `test-verifier-agent` | `sonnet` | `medium` |
| `implementers` | `implementer-tdd-agent`, `implementer-coder-agent`, the four `teammate-*` agents | `sonnet` | `medium` |
| `delivery` | `documentation-agent`, `qa-agent`, `release-planner-agent` | `haiku` (`qa-agent`: `sonnet`) | `high` (`documentation-agent`: `medium`) |

- **Set model and effort together.** A `model.` line alone keeps the shipped effort: `model.security: sonnet` would run Sonnet at the `medium` chosen for Opus. Sonnet at `high` used about 2.5 times the tokens of `medium` in our measurements.
- **Claude Code only.** `effort.` needs version 2.1.292 or later, and the `CLAUDE_CODE_EFFORT_LEVEL` variable wins over it.
- **Agents outside the groups** keep their own values: the orchestrator (`opus`, effort of your session), the Layered Mode lead and the agents you start by hand. For those, ask in your request: "run the retrospective with opus".

::: warning On Amazon Bedrock, Google Cloud and Microsoft Foundry
There `haiku` means Haiku 4.5, with a smaller context. Long delivery calls may not fit. Add this line, and leave the effort as shipped:

```
model.delivery: sonnet
```
:::

### QA and end-to-end tests {#qa-and-end-to-end-tests}

What these do is explained in [QA and browser checks](/qa).

| Key | Values | Without it |
|---|---|---|
| `manual-qa` | `yes`, `no`: does a person test features by hand? | asked once |
| `qa-delivery` | `comment`, `attachment` (GitLab), `repository`, `ask` | asked |
| `qa-prep` | `section` of the issue, linked `task`, `ask` | asked |
| `qa-dir` | folder for QA plans, relative to the project | asked when needed |
| `qa-browser` | `on`, `off` | `on` |
| `qa-url` | address of the local or test site, with no user or password | asked, still confirmed at each run |
| `e2e-tests` | `suite` keeps new end-to-end tests in the code, `browser` checks the flows once, `ask` | asked once, if the project has an end-to-end suite |
| `e2e-keep` | `ask` proposes flows to turn into tests, `repeated` keeps the repeated ones without asking, `off` | `ask` |

### Tests and changelog {#tests-and-changelog}

| Key | Values | Default |
|---|---|---|
| `test-changed` | your command for related tests, with `{files}`, or `off` to run the whole suite | your test runner's own option |
| `changelog` | `on`, `off` | `on` |

### End of a run

| Key | Values | Default |
|---|---|---|
| `cleanup` | `keep` the reports, `delete` them when nothing still needs them, `ask` | `ask` |
| `project-summary` | `yes` goes straight to the draft, which you still approve, `no`, `ask` | `ask` |

### Pipeline shape

| Key | Values |
|---|---|
| `profile.default` | the profile to use when you name none |
| `profile.<name>.skip`, `.add`, `.areas`, `.effort`, `.auto-fix` | see [Profiles](#profiles-a-standing-pipeline-shape) |

## Fewer questions: the autonomy dial

Most questions have an obvious answer, and KAIROS has already marked it `(Recommended)`. The dial lets it take that answer for you when little is at stake.

| Value | What a run does |
|---|---|
| `ask` | asks everything |
| `shadow` | asks everything, and logs what `balanced` would have decided. Good for a trial |
| `balanced` | the default. Settles low-risk points and continues clean gates |
| `trust` | the same, with more room before it asks |

[Autopilot](/autopilot) goes further, and is chosen run by run. It cannot be set here.

**It asks more when it matters.** Each issue starts with a score from its size, the parts it touches and its risks. Every surprise raises it, such as a file outside the plan or a new risk. Past the limit, KAIROS goes back to asking. A small fix flows through; a large one asks almost everything.

**What no value decides for you:**

- security findings of medium impact or more, and anything critical
- changes of scope, and product decisions
- risks on sign-in or the database, at the design and plan gates
- anything written to your docs or your tracker
- steps that cannot be undone, and failures

**You can see and undo it.** `_tracking.md` lists each decision taken for you, and the next gate repeats them. Type `revert R3` to reopen one.

**For one run only,** write `ask all` or `trust` when you start, alone between commas or on its own line. You can switch to `ask all` at any gate.

## Profiles: a standing pipeline shape

If most runs of a project skip or add the same agents, write it once. `/kairos:setup` can do it for you.

```
profile.default: backend
profile.backend.skip: qa, documentation
profile.backend.add: security-reviewer
profile.backend.areas: analysis, development, review
```

KAIROS still decides the rest from the facts of each run. Two more lines are possible: `effort` (`simple_fix`, `medium`, `significant_rework`) and `auto-fix` (0 to 5).

- **Choosing one:** `profile <name>` or `no profile` when you start a run. With several profiles and no default, KAIROS asks.
- **What wins over it:** the issue's own `## KAIROS Pipeline` section, what you type at the start, and your answers at a gate.
- **A skip is never silent.** If a rule wanted that agent, the gate tells you.
- **An added agent stays within the areas of the run.** A run that only analyses will not start a reviewer.

## Where settings can live

| Place | Good for | Who it affects |
|---|---|---|
| the issue's `## KAIROS Pipeline` section | [one issue](/setup/templates) | whoever runs that issue |
| what you type when you start | [one run](/on-demand#words-that-change-a-run) | that run |
| `.kairos-cfg/config` in the project, committed | the team | everyone |
| `.kairos-cfg/config` in your home folder | your own models and end-of-run answers | you, in every project |
| `.kairos/` | answers you gave once. KAIROS writes them | this computer |

**Your home file** is read only for `model.`, `effort.`, `cleanup` and `project-summary`. The project file wins over it.

**Answers you gave once** are `manual-qa`, `qa-dir`, `qa-prep`, `qa-delivery`, `qa-url` and `e2e-tests`. To change one, edit or delete its file in `.kairos/` (for example `.kairos/.manual-qa`). To share it with the team, add the line to the project file, which wins.

**Configuration files you accepted.** When a review flags a configuration file that is already in the repository and you accept it, its path goes in `.kairos/.tracked-config` and it is not reported again until it changes. Delete the line to undo.

The Start Gate prints the models and the autonomy in effect, and where each came from.

### Who writes the file

You, by hand, or `/kairos:setup`. The command has two paths: **Models**, and **Pipeline profile and close-out answers**. It changes only those lines and leaves the rest. A run never writes this file.

### In other tools

`model.` and `effort.` work only in Claude Code. OpenCode and Kimi Code have [their own model settings](/setup/). The other settings work in every tool, as long as the `skills/` folder sits next to the agents.

## Troubleshooting

| What you see | Why, and what to do |
|---|---|
| `autonomy` in my home file does nothing | put it in the project file |
| a `model.` or `effort.` line has no effect | check the value and the group name. The project file wins over your home file, and a group line wins over an agent line |
| it still asks everything with `balanced` | the issue is large or full of surprises. The `Autonomy` line in `_tracking.md` shows the room left |
| it asks everything and says `shadow` | `shadow` only records. Set `balanced` |
| it decided something I wanted to see | type `revert R3` at the next gate, or set `autonomy: ask` |
| the same question comes back on another computer | answers are local. Add the line to the project file |
| a profile does nothing | profiles are read from the project file only. A saved pipeline in the issue, a resumed run or `no profile` turn it off |
| a settings file from version 9 stopped working | move its lines into `config`. See [Upgrading](/whats-new#upgrading-from-9-x) |

A value KAIROS cannot use is reported once, then ignored.

## Changing what an agent does

There is no setting for an agent's own rules. You need your own copy of the agent files, and updates will not reach it.

- **With the plugin:** the orchestrator calls the plugin's agents by their full name, so a single copied file is not used. `/kairos:setup`, **Advanced**, copies them all and fixes the names.
- **With a manual copy:** edit the files you copied.

If you keep wanting the same change, [open an issue](https://github.com/diego81b/kairos-agents-framework/issues): a repeated need is a good reason for a new setting.
