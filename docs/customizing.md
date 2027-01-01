# Configuring KAIROS

You can change three things without editing an agent: which models the agents use and how hard they think, how often KAIROS asks you a question, and what it knows about your project (where QA plans go, how to run related tests, whether it keeps your changelog). All three live in one small text file, `.kairos-cfg/config`. This page lists every setting, which place holds it and which one wins. Anything not on this page is not a setting: it is the text of an agent file.

## Start here

Most people need one of these.

| I want | Do this |
|--------|---------|
| lower token cost | run `/kairos:setup` and choose **Economy** |
| fewer questions during a run | nothing: `autonomy` is `balanced` by default. To see what it would do first, set `autonomy: shadow`. See [Fewer questions](#fewer-questions-the-autonomy-dial) |
| every question, as before v10 | `autonomy: ask` in the project config, or say `ask all` in the launch prompt |
| the same agents skipped or added on most runs | write a profile: `/kairos:setup`, then **Pipeline profile**. See [Profiles](#profiles-a-standing-pipeline-shape) |
| to stop answering the two questions at the end of every run | `cleanup: keep` and `project-summary: no` (or `yes`), in your home config or the project's |
| KAIROS to stop asking where QA plans go | add `qa-delivery: comment` (or `attachment`, or `repository` with `qa-dir: docs/qa-plans/`) and `qa-prep: section` (or `task`) to the project config |
| browser checks on a fixed address, or none at all | add `qa-url: http://localhost:3000`, or `qa-browser: off` |
| end-to-end tests always in the code, or never | add `e2e-tests: suite` or `e2e-tests: browser`. See [End-to-end tests](/workflow#end-to-end-tests-in-the-code-or-throwaway) |
| flows checked twice in a browser to become tests by themselves | add `e2e-keep: repeated` |
| faster test runs | add `test-changed: npm test -- --findRelatedTests {files}` (your runner's command) |
| KAIROS to leave your changelog alone | add `changelog: off`. See [Changelog](/workflow#changelog) |

A complete project file, every line optional:

```
# .kairos-cfg/config
model.reviewers: opus
effort.reviewers: high
autonomy: balanced
manual-qa: yes
qa-dir: docs/qa-plans/
qa-prep: section
qa-delivery: comment
qa-url: http://localhost:3000
e2e-tests: suite
test-changed: npm test -- --findRelatedTests {files}
changelog: on
```

## Which one do I use?

KAIROS has five places where you can change how it behaves, from the narrowest to the widest.

| I want to | Use | Who sees it |
|-----------|-----|-------------|
| change the pipeline for one issue (size, effort, areas, agents to add or skip, auto-fix) | the `## KAIROS Pipeline` block in the issue, see [Pipeline Templates](/setup/templates) | everyone who opens the issue |
| change how much KAIROS asks for one run | a phrase in the launch prompt (`ask all`, `trust`, `autopilot`), see [Fewer questions](#fewer-questions-the-autonomy-dial) and [Autopilot](/autopilot) | this run |
| set the models, the dial, the QA plan folder, the manual QA answer, the related-tests command or the changelog switch for the whole team | `.kairos-cfg/config` in the project, committed | the team |
| use my own models in every project | `model.` and `effort.` lines in `~/.kairos-cfg/config` | only me |
| answer a question once and keep the answer on this machine | nothing to do: KAIROS asks when it needs the answer and stores it in `.kairos/` | only this machine |
| spend fewer tokens per run | Claude Code's auto-compact window, see [Keeping token use down](#keeping-token-use-down) | whoever sets it, in their own Claude Code settings |
| change what an agent does (its rules, wording, limits) | fork the agent file, see [Changing an agent](#changing-an-agent) | whoever has the fork |

## The two folders

`.kairos/` is where a run works. It holds the feature folders, the ledger, the tracking file and the answers KAIROS asks for once. The first run offers to add it to `.gitignore`, and you should accept: its artifacts can carry security findings and other internal detail.

`.kairos-cfg/` is where you configure. It holds one file, `config`, with one `key: value` line per setting, and it is meant to be committed. KAIROS never writes it, `/kairos:setup` is the only thing that does, and the Gitignore check leaves it alone because the check only looks for `.kairos/`.

There is a `.kairos-cfg/` in the project and one in your home directory (`~` on macOS and Linux, `%USERPROFILE%` on Windows). The home one holds only the `model.` and `effort.` lines and the two close-out lines (`cleanup`, `project-summary`): where a QA plan is saved, whether a person verifies by hand and how much a run asks are facts about one project, so a personal default for them would be wrong in the next repository, while the close-out answers describe you and apply everywhere.

**Never put a secret in either folder.** A project `.kairos-cfg/` ends up in git and a home one is a plain file. No setting needs a credential: API keys and tokens stay in your operating system's keychain or in your tool's own login. KAIROS reads only `config` and ignores everything else in the folder and any key it does not know.

## Settings

`.kairos-cfg/config` is a plain text file: one `key: value` per line, blank lines and lines starting with `#` ignored.

| Key | Project | Home | What it holds |
|-----|---------|------|---------------|
| `model.<group>` | yes | yes | the model for a [group of agents](#models-and-effort), aliases `opus`, `sonnet`, `haiku`, `fable` |
| `effort.<group>` | yes | yes | how hard that group's model thinks: `low`, `medium`, `high`, `xhigh`, `max` |
| `model.<agent>` | yes | yes | the model for one agent, read when no line names its group |
| `autonomy` | yes | no | `ask`, `shadow`, `balanced` or `trust`: how many questions a run asks. Default `balanced` |
| `cleanup` | yes | yes | at the end of a run: `keep` leaves the phase files, `delete` removes them without asking but only when no retrospective is still due, no question is open and every area ran (otherwise it keeps and says why), `ask` (default) asks |
| `project-summary` | yes | yes | at the end of a run: `yes` skips the question and goes straight to the draft, which you still approve, `no` skips it, `ask` (default) asks |
| `profile.default`, `profile.<name>.skip`, `.add`, `.areas`, `.effort`, `.auto-fix` | yes | no | a standing pipeline shape for the project. See [Profiles](#profiles-a-standing-pipeline-shape) |
| `manual-qa` | yes | no | `yes` or `no`: does a person verify features by hand in this project |
| `qa-prep` | yes | no | `section`, `task` or `ask`: where the work a developer must do before QA goes, a section of the issue or a linked task. The QA gate says what will be written there and your approval confirms it. With `ask` the place is asked every time |
| `qa-delivery` | yes | no | `comment`, `attachment` (GitLab), `repository` or `ask`: how the approved QA plan reaches the tester. The QA gate names it, and approving is the go-ahead; type `approve, write nothing` to send nothing |
| `qa-browser` | yes | no | `on` (default) or `off`: whether KAIROS offers to run in a browser the checks a browser can do. See [Browser run](/workflow#browser-run) |
| `e2e-tests` | yes | no | for a project that has a Playwright, Cypress or similar suite: `suite` writes the end-to-end tests of a change into it, `browser` writes none and has KAIROS check those flows once in a browser, `ask` asks at every run. Without it KAIROS asks once and remembers. See [End-to-end tests](/workflow#end-to-end-tests-in-the-code-or-throwaway) |
| `e2e-keep` | yes | no | after a throwaway browser run, which passed flows become permanent end-to-end tests: `ask` (default) proposes up to three and you pick, `repeated` writes without asking the ones an earlier feature already had checked and proposes nothing else, `off` never proposes. Needs a suite in the project |
| `qa-url` | yes | no | the address of the local or test site for the browser run, `http` or `https`, with no user name or password in it. Still confirmed before each run |
| `qa-dir` | yes | no | where QA plans are written in the repository, relative to the project root, never absolute and never containing `..` |
| `test-changed` | yes | no | the project's own command for running only the tests related to some files, with `{files}` standing for the changed files (`npm test -- --findRelatedTests {files}`); or `off`, which makes every check run the whole suite (the only setting that does, besides a trigger described in Test scope). See [Test scope](/workflow#test-scope) |
| `changelog` | yes | no | `on` (default) or `off`: whether whoever changes the code also writes the changelog entry. See [Changelog](/workflow#changelog) |

A new setting is one more line in this file and one more row in this table, never a new file.

A line with a value KAIROS cannot use (an unknown alias, `maybe` in `manual-qa`, an absolute path) is reported once in one line and ignored, so the next place in the order below applies. An unknown `autonomy` value reads as `balanced` and the Start Gate names it.

### Models and effort

Agents are set in five groups, so the ones doing the same kind of work always run the same way. These are the shipped values:

| Group | Agents | Model | Effort |
|-------|--------|-------|--------|
| `analysis` | `pm-agent`, `architect-agent`, `impact-assessment-agent`, `bug-triage-agent` | `opus` | `medium` |
| `security` | `security-reviewer-agent` | `opus` | `medium` |
| `reviewers` | `code-reviewer-agent`, `test-verifier-agent` | `sonnet` | `medium` |
| `implementers` | `implementer-tdd-agent`, `implementer-coder-agent`, the four `teammate-*` of Layered Mode | `sonnet` | `medium` |
| `delivery` | `documentation-agent`, `qa-agent`, `release-planner-agent` | `haiku` | `high` (`documentation-agent`: `medium`) |

Outside the groups: `orchestrator-agent` (`opus`, and the effort of your session), `implementer-lead-agent` (`opus`, `medium`) and the agents you start yourself, `context-extractor-agent` and `improvement-advisor-agent` (`opus`, `medium`), `retrospective-agent` and `dependency-audit-agent` (`sonnet`, `medium`). The orchestrator does not start those four, so no line here reaches them: ask for another model in your request ("run the retrospective with opus").

Set `model.` and `effort.` together. A `model.` line alone keeps the effort the agent ships with, so `model.delivery: sonnet` runs Sonnet at `high`, which in measured runs used about 2.5 times the tokens of `medium`.

An `effort.` line needs a Claude Code whose Agent call takes an effort (2.1.292 or later), and `CLAUDE_CODE_EFFORT_LEVEL` beats it. It is not the `effort` of a run (`simple_fix`, `medium`, `significant_rework`), which sizes the pipeline.

**The alias `haiku` follows the latest Haiku** on the Anthropic API: it means Haiku 5.5 from Claude Code 2.1.293. **On Amazon Bedrock, Google Cloud and Microsoft Foundry** it means Haiku 4.5, with a 200K context and no effort levels. Long `delivery` calls can pass 200K there, so put these two lines in your config:

```
model.delivery: sonnet
effort.delivery: medium
```

### Which place wins

For each key the first match wins. Models and effort are looked up per agent: the project file before your home file, and inside one file the group line before the agent line.

| Key | Order |
|-----|-------|
| `model.<group>`, `model.<agent>` | `.kairos-cfg/config` in the project (group, then agent), then `~/.kairos-cfg/config` (group, then agent), then the agent's own `model:` |
| `effort.<group>` | `.kairos-cfg/config` in the project, then `~/.kairos-cfg/config`, then the agent's own `effort:` |
| `autonomy` | a phrase in the launch prompt, then `.kairos-cfg/config` in the project (never the home folder), then `balanced` |
| `cleanup`, `project-summary` | `.kairos-cfg/config` in the project, then `~/.kairos-cfg/config`, then the question |
| `profile.*` | per line: the issue's `## KAIROS Pipeline` section, then what you typed to start the run, then the profile, then the rules. See [Profiles](#profiles-a-standing-pipeline-shape) |
| `manual-qa` | `.kairos-cfg/config`, then `.kairos/.manual-qa`, then the question |
| tracked configuration files you keep | `.kairos/.tracked-config`, one path per line, written when you accept the review's row on a file already in the repository. The review does not report it again until a change touches it; delete the line to undo |
| `qa-dir` | `.kairos-cfg/config`, then `.kairos/.qa-dir`, then the question |
| `qa-prep` | `.kairos-cfg/config`, then `.kairos/.qa-prep`, then the question |
| `qa-delivery` | `.kairos-cfg/config`, then `.kairos/.qa-delivery`, then the question |
| `e2e-keep` | `.kairos-cfg/config`, then `ask` |
| `qa-url` | `.kairos-cfg/config`, then `.kairos/.qa-url`, then the address the project's documentation gives, then the question |
| `qa-browser` | `.kairos-cfg/config`, then `on`. It is never asked |
| `e2e-tests` | `.kairos-cfg/config`, then `.kairos/.e2e-tests`, then the question, only in a project that has an end-to-end suite |
| `test-changed` | `.kairos-cfg/config`, then the runner's own related-tests option (Jest, Vitest, pytest, Go), then the test files the change touches. It is never asked |
| `changelog` | `.kairos-cfg/config`, then `on`. It is never asked |

The project beats your home folder, so a team that commits `model.` or `effort.` lines overrides your personal preference for the agents they cover. Commit them only when the team means it, and leave them out when cost is each person's own choice.

The Start Gate prints what is in effect with the place each came from: the model lines (`reviewers opus/high (project)`, `delivery sonnet/medium (user)`) and the dial (`Autonomy: balanced (default)`), so you never have to work it out.

### Setting things up with `/kairos:setup`

`/kairos:setup` is the one thing that writes the folder, and it has two guided paths. **Models** asks whether they are for the project or for you, offers **Default**, **Economy**, **Custom** and **Advanced**, replaces only the `model.` and `effort.` lines of the right `config` (every other line stays) and prints what it wrote. **Pipeline profile and close-out answers** writes the `profile.` lines of the project file and the `cleanup` and `project-summary` lines at the scope you choose, and nothing else. It never writes `autonomy`. The other keys are plain lines you add by hand; the file is meant to be edited.

### Files from older versions

Until 9.10 the model lines could also live in per-setting files (`.kairos-cfg/models`, `.kairos/.models`, `~/.kairos-cfg/models`, `.kairos-cfg/manual-qa`, `.kairos-cfg/qa-dir`). Version 10 no longer reads them: move the lines into `config`. Answers KAIROS asks for itself (`manual-qa`, `qa-dir`, `qa-prep`, `qa-delivery`, `qa-url`, `e2e-tests`) are still stored in `.kairos/`, which is local to the machine; to share one with the team, add it to `.kairos-cfg/config` and the question stops being asked.

## Fewer questions: the autonomy dial

A run asks you at gates and about risk rows. In real runs most of those answers were the option KAIROS had already marked `(Recommended)`. `autonomy` lets KAIROS take that option for you when the stakes are low, and tell you it did.

It never invents a decision. It only executes the recommended option the agent would have shown you, and only while it stays under a limit that grows with the size and the surprises of the issue.

| Value | What a run does |
|-------|-----------------|
| `ask` | every question, as before v10 |
| `shadow` | asks exactly as `ask` (it decides nothing, so a run on `shadow` is no less chatty than `ask`), and writes in the log what `balanced` would have decided for you. Use it for a week to see what you would save, then switch to `balanced` |
| `balanced` | the default. Decides low-risk rows and continues clean gates on its own (architecture, release plan, implementation plan and review gate of a `simple_fix` or `medium` change, a documentation draft with nothing to write), always traced |
| `trust` | as `balanced`, with a higher limit |

**What it never decides for you** with any of these values ([Autopilot](/autopilot) has its own rules): security findings of medium impact or more, rows where an agent doubts the premise, anything that changes scope or a product decision, a contract mismatch between layers, anything written outside `.kairos/` or posted to the tracker (documentation, QA delivery, the size label), irreversible steps (the cleanup, a risky migration or rollback), failures, and every `critical` row. Rows of medium impact or more that touch auth or the database stay with you at the architecture and plan gates. The Start Gate always asks, and so does the implementation plan of a `significant_rework` run or one with a skipped test, an open `MUST` constraint it does not name, or a file off the impact assessment's surface.

**How it decides how much to ask.** KAIROS gives the issue a score from facts it already measured (size, domains touched, contract change, unknowns, risk rows) and adds to it each time the run surprises it: a finished review that adds a medium risk, a changed acceptance criterion, a file outside the plan, an answer you gave against the recommendation. Decisions it takes without you add to a second counter, and your next real answer resets that one. While the two stay under the limit it decides, past it it asks. So a small fix flows through, and a large issue asks almost everything, which is the point. A row that only repeats something the ledger already binds (the same risk raised again by the next agent, with a constraint already in force) is accepted without a question, because accepting it changes nothing. The limits are first estimates. In three real v10 runs on one auth-heavy project, run on `shadow` so nothing was decided, 76 of the 77 questions were answered with the recommended option, and the largest issue started with almost no room, so the limit for `balanced` is 30 and for `trust` 42. Read the `Autonomy` line of your own runs before you move them again.

**You can always see and undo it.**
- The tracking file shows an `Autonomy` line (value, score, room left, drift) and an `Auto-decisions` section with each row, the option taken and the rule.
- The next gate that asks prints what was decided for you since the last one.
- `revert R3` (or `annulla R3`) at any gate reopens that row and asks it normally. A second revert, or a second answer against a recommendation, puts the rest of the run back to `ask`.
- If a run drifts from what you approved (a file outside the plan, a dropped criterion, a contract change nobody announced), KAIROS stops deciding and asks what to do with the extra work first.

**Changing it for one run.** Say it in the launch prompt or at any gate: `ask all` (or `chiedi tutto`) for every question, `trust` (or `fidati`) for the higher limit. The phrase must stand alone (a whole line, or a clause between commas or semicolons): the word `trust` inside a sentence sets nothing. In the config file the line is exactly `autonomy: <value>`. The Start Gate's **Change the pipeline** accepts the same words and `balanced` and `shadow`. Nothing you say changes the saved file.

## Autopilot: run to the end, confirm once

Write `autopilot` or `pilota automatico` in the launch prompt, or pick `Autopilot` when a new run asks, and the run goes to a final confirmation without gates. It holds for that run only: no config or profile line turns it on. The full guide is [Autopilot](/autopilot).

## Profiles: a standing pipeline shape

A profile is the set of agents a project always skips or adds, written once. It sits in the project's `config` (never the home file) and is a set of overrides of the lowest rank: KAIROS still derives the pipeline from the facts of each run, and anything you wrote for this issue or typed for this run wins.

```
profile.default: backend
profile.backend.skip: qa, documentation
profile.backend.add: security-reviewer
profile.backend.areas: analysis, development, review
profile.backend.effort: medium
profile.backend.auto-fix: 1
```

Every line is optional. Agent names take the `-agent` suffix or not; `areas` takes the words of an issue's `Areas:` line; `effort` is `simple_fix`, `medium` or `significant_rework`; `auto-fix` is 0 to 5. Which profile a run takes: `profile <name>` or `no profile` in the prompt that starts it, else `profile.default`, else the only one defined, else one question at the start when two or more exist and none is the default.

- **A skip is never silent.** A profile may skip an agent whose rule fires; the gate says so and names the rule (`security-reviewer-agent skipped by profile backend, the rule would run it: auth in domains`).
- **An add never widens the areas.** `add` runs inside the areas the run covers, so `analizziamo` on a profile that adds the security reviewer runs no reviewer.
- **`effort` replaces the measured effort** unless the issue has its own `Effort:` or `Size:` line, and the Start Gate prints the measured value next to it. Leave it out when you want each run measured.
- **A saved pipeline in the issue wins.** A checklist, the manual pipeline and a resumed run ignore the profile, with one printed line.
- **No profile line sets `autonomy`.** The dial and its floor are separate and stay so.

## Troubleshooting

| What you see | Why, and what to do |
|--------------|---------------------|
| A profile does nothing | Profile lines are read from the project file only. Then check the Start Gate's `Profile:` line: a saved pipeline in the issue, a resumed run and a prompt saying `no profile` all turn it off, and two profiles with no `profile.default` ask at the start |
| A `model.` or `effort.` line has no effect | The lines work on Claude Code only; the Start Gate says so on other hosts. Check the value: a bad one is reported once and ignored. The project file beats your home file, and a group line beats an agent line in the same file. An `effort.` line takes a group, not an agent |
| It asks everything and the tracking file says `Autonomy: shadow` | `shadow` only records what it would do. Set `autonomy: balanced` in `.kairos-cfg/config` |
| `autonomy: balanced`, and it still asks everything | The issue is large or surprised the run, so the limit was reached. Read the `Autonomy` line in `_tracking.md`: `room` is what is left. Rows on the never-decided list stay with you at any value |
| KAIROS decided a row you wanted to see | Say `revert R3` at the next gate. If you want none of it, set `autonomy: ask` |
| The same question comes back every issue (`manual-qa`, `qa-dir`) | The answer is stored in `.kairos/` on this machine only. Add it to the project `config` and it stops being asked, for the whole team |
| `autonomy` in my home file does nothing | Home files read only `model.`, `effort.`, `cleanup` and `project-summary`. Put `autonomy` in the project file |
| A settings file from before v10 stopped working | Version 10 reads only `config`. Move the lines into it |

## Which hosts read what

The `model.` and `effort.` lines work on Claude Code only, because they depend on the Agent call taking those parameters. OpenCode and Kimi Code ignore them and the Start Gate says so; their own model settings are on their [setup pages](/setup/). `autonomy`, `manual-qa`, `qa-dir` and the `profile.` lines are read by the orchestrator on every host, and `autonomy` and the profiles need the `skills/` folder next to the agents, like the other orchestrator skills. `test-changed` is read by the agents that run tests (both implementers, Test Verifier and the Layered Mode lead), not by the orchestrator, and also on every host.

## Keeping token use down

This is a Claude Code setting and not a KAIROS one, so it lives in none of the folders above. It is on this page because the orchestrator's session is the longest conversation a run holds, and its cost is easy to misread.

Every turn rereads the whole conversation, so the tokens a session spends are its turns times its context, and 97% of them are cache reads. In 19 real runs of one project the orchestrator's context grew from about 90K to between 300K and 650K inside a single session, and the implementer's longest calls from about 70K to about 280K. At the time Claude Code compacted a 1M model at about 967K, so none of those sessions ever compacted. Today's default window (`auto`) is 400K, which compacts at about 367K ([model configuration](https://code.claude.com/docs/en/model-config)).

Claude Code lets you compact earlier. The documented ways are the `/autocompact <size>` command (saved per model in your user settings; `/autocompact` alone shows the window, `/autocompact auto` restores the default), the `autoCompactWindow` key in `settings.json`, the `--autocompact 250k` launch flag (one launch, Claude Code 2.1.221 or later) and the `CLAUDE_CODE_AUTO_COMPACT_WINDOW` environment variable (a plain token count, 100000 to 1000000). The docs do not say whether the variable is honored in a `settings.json` `env` entry or only in the shell, so prefer the key or the flag.

Replaying those 19 sessions with an earlier window gives the figures below. They are a simulation: after each compaction the context restarts at its early size plus 15K for the summary, one extra pass over the full context pays for the summary, and the number of turns stays the same. It does not model what a summary loses.

| Window | Orchestrator tokens | Implementer tokens | All tokens of the sample |
|--------|---------------------|--------------------|--------------------------|
| 300K | −38% | −19% | −20% |
| 250K | −42% | −31% | −27% |
| 200K | −47% | −39% | −32% |

The last column assumes the implementers compact too: the docs say the percentage override applies to subagents and do not say the same of the window. If only the orchestrator compacts, 250K saves about 13% of the sample.

Two things are not verified, which is why the first run matters. The docs say the system prompt survives a compaction and do not name an agent started with `--agent`, so check that the orchestrator still holds its gates after one. And an implementer that compacts in the middle of a wave can lose a detail it needed. The run's state is on disk, and the orchestrator re-reads `ledger/run.md` after a compaction, but a summary can still drop something. After a change, read `/kairos:usage --feature <folder>`: the Peak ctx column should stop near the window, the tokens of the run should drop, and the number of fix passes should not rise. If it rises, raise the window.

**Start each issue in its own session** ([why](/setup/claude-code#step-3-%E2%80%94-start-a-kairos-session)): it costs nothing and keeps the context small without compacting.

**Do not go as low as 250K for an orchestrated run.** One real XL run compacted at about 217K, which fits a window near 250K. The orchestrator's first request already carried 174K (agent file, project instructions, skill, agent and tool listings), the first request after each compaction was again between 190K and 224K, and it compacted 31 times. A window helps only when it sits well above what the session carries before any work: `/context` in a fresh session shows that figure. The same load is the other lever: a shorter project `CLAUDE.md` and fewer plugins and MCP servers lower it for every turn.

### What a session carries before any work

`/context` in a fresh session shows it. These are the large items, measured on real runs:

| Item | Size | What lowers it |
|------|------|----------------|
| The orchestrator's own instructions | about 70K tokens | Nothing on your side |
| Your project's `CLAUDE.md` files | 4K to 36K tokens in the measured projects, loaded by the orchestrator and by every agent | Move history and reference text into files that are read only when needed |
| Skill listing | about 10K tokens in the orchestrator session | Disable plugins the project does not use |
| MCP server instructions | 4K to 5K tokens, in every agent | Disconnect the servers the project does not use |
| MCP tool descriptions | loaded on demand since 10.2 | Nothing to do |

A shorter `CLAUDE.md` is usually the largest saving you control. A terser writing style saves little: replies and reports are about 1% of the tokens a run processes. The models and the effort of the agents are a separate lever, under [Models and effort](#models-and-effort).

## Seeing all your runs: the dashboard

`/kairos:dashboard [root ...] [--since <date>] [--project <name>]` renders the `.kairos/` folders it finds under the roots (default: the current folder) as one HTML page: status per issue, tokens, open points, gates asked against gates continued automatically, and a weekly trend. It reads files and writes nothing inside `.kairos/`, and it has no setting: the options are the command's arguments. `.kairos/` is local, so the view covers this machine only. See [Dashboard](/dashboard).

## Changing an agent

Everything else about how an agent behaves is its Markdown file, and there is no setting for it. KAIROS has no mechanism yet for team rules that every agent would read (a library to prefer, a wording, a different limit). Today the only way is a fork:

- **Plugin install:** a same-named file in the project's `.claude/agents/` outranks the plugin's copy for the bare name, but the plugin's orchestrator calls its agents by scoped name and keeps using the plugin's own. A pipeline-wide change needs all the agent files copied and the scoped calls rewritten, which `/kairos:setup`'s advanced path automates for models. See [Customizing models](/setup/claude-code#customizing-models).
- **Manual copy:** edit the files you copied. If you edit a file in `agents/`, mirror the same body change into `.opencode/agents/` and `.kimi-code/agents/`, which are maintained by hand on purpose.

A fork is yours to maintain: a plugin update does not reach it. If you keep wanting the same change, say so, because a repeated need is what would justify a setting.
