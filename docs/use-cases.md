# Use cases

Find your situation, copy what to type, see what happens.

**In a run**

| I have | Go to |
|---|---|
| a small bug | [Fix a small bug](#fix-a-small-bug) |
| a bug where the right behaviour is not clear | [A bug that hides a decision](#a-bug-that-hides-a-decision) |
| a normal feature | [Build a feature](#build-a-feature) |
| an issue of two lines | [A vague issue](#a-vague-issue) |
| something to analyse, not build yet | [Analyse now, build later](#analyse-now-build-later) |
| a very large issue | [Split a large issue](#split-a-large-issue) |
| no time to follow the run | [Leave it on autopilot](#leave-it-on-autopilot) |
| a tester who checks by hand | [Hand over to a tester](#hand-over-to-a-tester) |
| code already written | [Review a change already made](#review-a-change-already-made) |
| a fix that needs its test first | [A small fix, test first](#a-small-fix-test-first) |

**Started by you, never by KAIROS**

| I want to | Go to |
|---|---|
| prepare a project before the first run | [A project KAIROS has never seen](#a-project-kairos-has-never-seen) |
| plan a delicate release | [A release with a migration](#a-release-with-a-migration) |
| write a changelog entry without a run | [A changelog entry, without a run](#a-changelog-entry-without-a-run) |
| check a design or a migration of mine | [A second look at your own work](#a-second-look-at-your-own-work) |
| learn from finished work | [Learn from finished features](#learn-from-finished-features) |
| check dependencies and debt | [Check dependencies every few months](#check-dependencies-every-few-months) |
| see costs and progress | [See status and token use](#see-status-and-token-use) |

In the first group, start with `claude --agent kairos:orchestrator-agent` and type the request there.

## Fix a small bug

```
#51 the backup script deletes nothing when a folder is empty
```

<Flow label="Small bug" :steps="[
  'auto | Bug triage | Reproduces it and finds the cause.',
  'run | Measure | Size S.',
  'you | Start Gate',
  'auto | Fix | With a regression test, if the project has tests.',
  'auto | Review'
]" />

**You are asked** whether to run the triage, then to start. After that, only what needs a decision.

**You end up with** the fix and a test that fails without it.

::: tip Want a security review too?
A small fix gets one only when a rule calls for it, for example when it touches sign-in or an external system. To force it, type `add security-reviewer-agent` at the Start Gate.
:::

## A bug that hides a decision

A device is revoked but leaves a secret behind. Lock the secret again, or treat the device as new? The issue does not say.

```
#63 revoking a device leaves its secret in storage
```

<Flow label="Bug with a product decision" :steps="[
  'auto | Bug triage | Suggests a quick fix.',
  'run | Measure | Finds more: several layers, sign-in involved.',
  'you | Start Gate | Shows both opinions. The larger size wins.',
  'you | Design | Asks which behaviour is right.',
  'auto | Plan and code',
  'you | Review | Security included.'
]" />

**You are asked** the product question, with the alternatives.

**You end up with** a fix built on a decision that is written down, not guessed.

## Build a feature

```
#42 turn off offline mode when the licence is removed
```

<Flow label="Medium feature" :steps="[
  'run | Measure | Size M.',
  'you | Start Gate',
  'auto | Requirements',
  'opt | Design',
  'auto | Plan',
  'auto | Code',
  'auto | Review',
  'opt | QA plan, docs'
]" />

**You are asked** to start, then about the risks that matter. Steps with nothing to decide go on and tell you.

**If the size looks wrong**, say what is missing at the Start Gate, for example `it also has to clear old keys`. KAIROS measures again.

## A vague issue

The issue says "improve the export" and nothing more.

<Flow label="Vague issue" :steps="[
  'run | Measure | No clear result, no named screen.',
  'you | Interview first? | Recommended. Or go on as it is.',
  'you | A few questions | Up to 3 at a time, twice at most, with suggested answers.',
  'you | Start Gate | Now with a clear scope.'
]" />

**You end up with** a short agreement: the goal, the criteria and what is out of scope. If the work later drifts from it, KAIROS stops and asks.

## Analyse now, build later

| You write | You get |
|---|---|
| `analyse #42` | requirements and design, when the size calls for them |
| `make ready #42` | requirements and design, always |
| `write the issues for #42` | requirements always, ending in issue text to paste in your tracker |

<Flow label="Analysis only" :steps="[
  'run | Measure',
  'you | Start Gate',
  'auto | Requirements',
  'opt | Design',
  'run | Issue text | In _issues.md. You paste it.'
]" />

**Later**, run the same issue again and choose **Run the remaining areas**. The analysis is not repeated.

## Split a large issue

When an issue measures `XL`, KAIROS asks before doing anything else.

<Flow label="Large issue" :steps="[
  'run | Measure | Size XL.',
  'you | Split it? | Or run it whole, with every gate.',
  'run | Analysis | One issue text for each part.',
  'you | Create the issues | And group them under an epic.',
  'run | One run per issue | Each starts from the shared analysis.'
]" />

The shared analysis is in your local `.kairos/` folder. On another computer, a colleague starts from the issue text, which holds the criteria and the design notes.

## Leave it on autopilot

```
#42, autopilot
```

<Flow label="Autopilot" :steps="[
  'run | Everything | No gates. Fixes what it finds.',
  'opt | A question | Only for what would change the issue or upset the work.',
  'you | Final recap | Every decision and doubt. Confirm or change them.'
]" />

**Nothing is committed or published** on its own. Start from a clean working tree, and try it on a small issue first. See [Autopilot](/autopilot).

## Hand over to a tester

Set `manual-qa: yes` in the [project settings](/customizing#qa-and-end-to-end-tests), or answer yes when asked.

<Flow label="QA handover" :steps="[
  'run | QA plan | At most 5 checks, in plain words.',
  'you | Prepare | You run any script and start the site.',
  'run | Browser checks | KAIROS does the ones a browser can do.',
  'you | QA gate | Results, and where the plan will be sent.',
  'run | Delivery | Comment, attachment or file.'
]" />

**The tester gets** only what is left to check by hand. **A developer gets** the preparation, such as scripts or configuration, as a separate task. See [QA and browser checks](/qa).

## Review a change already made

```
wrap up #42
```

<Flow label="Review only" :steps="[
  'run | Read the diff | Against the default branch.',
  'you | Start Gate',
  'auto | Review | Code, plus security and tests if their rules apply.'
]" />

Type `add delivery` at the Start Gate to include the QA plan and documentation too.

## A small fix, test first

On small fixes KAIROS writes the code first. To get the failing test first, put this in the issue, or paste it at the Start Gate:

```markdown
## KAIROS Pipeline

Effort: simple_fix
Add: implementer-tdd-agent
```

The path stays short: no requirements, no design, no separate plan.

## Things you start yourself

KAIROS never starts what follows on its own. The complete list is in [What you start yourself](/on-demand).

### A project KAIROS has never seen

`context-extractor-agent` reads the whole project once and writes down its stack, patterns and conventions, so the other agents do not each have to find them.

```bash
claude --agent kairos:context-extractor-agent
```

```
Scan this project for issue #42: <paste the issue>
```

Then start the orchestrator on the same issue: it finds the file and uses it. It pays off on a large or unusual project, not on every issue.

### A release with a migration

Ask for a release plan when someone must carry out steps by hand, or when a migration needs a way back.

```
#42 move orders to the new table, add release-planner-agent
```

Or put `Add: release-planner-agent` in the issue. If you forget, the review gate points out the file that suggests a plan and the line to add.

**You end up with** the steps, the rollback and what to watch after the release. KAIROS does not run them.

### A changelog entry, without a run

Inside a run the entry is written with the code. For a change you made yourself, in any Claude Code session:

```
/kairos:changelog
```

It reads your diff, follows the format of your file and shows you the entry.

### A second look at your own work

Some of the checklists the agents use work on their own, in any Claude Code session:

```
/kairos:migration-safety look at the migration in this branch
/kairos:threat-model check the design in docs/sharing.md
```

You get advice, with no gates and no files. See [the ones worth calling by hand](/on-demand#checklists-you-can-call-by-hand).

### Learn from finished features

<Flow label="From finished work to improvements" :steps="[
  'you | After a feature | Run retrospective-agent: 3 to 8 lessons.',
  'you | Every few features | Run improvement-advisor-agent: what keeps coming back.',
  'you | Choose | It only proposes. Nothing changes by itself.'
]" />

```bash
claude --agent kairos:retrospective-agent
claude --agent kairos:improvement-advisor-agent
```

Run the retrospective before you delete the reports of the feature: it reads them.

### Check dependencies every few months

```bash
claude --agent kairos:dependency-audit-agent
```

It lists known vulnerabilities, old versions, licence conflicts, unused packages and the areas with the most debt, by priority, in `.kairos/_tech-debt.md`. It upgrades nothing. Each row can become an issue for a normal run.

### See status and token use

| You want | Type |
|---|---|
| every issue on one page: status, tokens, open points | `/kairos:dashboard` |
| the model and tokens of each agent in a run | `/kairos:usage --feature <folder>` |
| one report as a readable page | `/kairos:view 04-review.md` |
| fewer tokens from now on | `/kairos:setup`, then **Economy** |
