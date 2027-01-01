# Pipeline options

KAIROS decides which agents run from facts about the change. This page shows the rules, and how to correct them for an issue or a run.

To correct a whole project instead, use a [profile](/customizing#profiles-a-standing-pipeline-shape).

## In the issue

Add this section to the issue description. Every line is optional: keep only what you want to fix.

```markdown
## KAIROS Pipeline

Size: M
Auto-fix: 1
Skip: documentation-agent
Add: security-reviewer-agent
```

| Line | Takes | Effect |
|---|---|---|
| `Size:` | `XS`, `S`, `M`, `L`, `XL` | replaces the measured size, and the effort with it |
| `Effort:` | `simple_fix`, `medium`, `significant_rework` | sets how thorough the run is, without changing the size |
| `Areas:` | `all`, or any of `analysis`, `development`, `review`, `delivery` | limits the run. See [Areas](#areas) |
| `Skip:` | agent names | these never run |
| `Add:` | agent names | these run even if no rule asks for them |
| `Auto-fix:` | 0 to 5 | how many times KAIROS may fix its own review problems. See [Automatic fixes](/agentic-loop#automatic-fixes) |
| `Epic:` | `PROJ-10`, `&5` | the epic, when the tracker does not say it. Issues of an epic share a QA file |
| `Analysis:` | a folder name in `.kairos/` | reuses an earlier analysis. See [Reuse an analysis](#reuse-an-analysis) |

An issue with this section normally starts **without asking**: you have already decided. KAIROS still prints the pipeline, and asks if something is wrong, such as an issue it could not read.

Without an issue, paste the same section at the Start Gate.

### Examples

A hotfix that keeps the short path, whatever KAIROS measures:

```markdown
## KAIROS Pipeline

Effort: simple_fix
```

A small fix with the failing test written first:

```markdown
## KAIROS Pipeline

Effort: simple_fix
Add: implementer-tdd-agent
```

Anything that touches money or personal data:

```markdown
## KAIROS Pipeline

Add: security-reviewer-agent
```

A large refactor, with more automatic fixes:

```markdown
## KAIROS Pipeline

Effort: significant_rework
Auto-fix: 2
```

## The rules

### Which agents run {#how-the-pipeline-is-derived}

| Agent | Area | Runs when |
|---|---|---|
| `pm-agent` | analysis | the change is medium or large |
| `architect-agent` | analysis | the change is large, or medium and touches the database, sign-in or a contract |
| an implementer | development | the issue asks for code |
| `code-reviewer-agent` | review | an implementer runs |
| `test-verifier-agent` | review | tests were written, or code in a project that has a test suite |
| `security-reviewer-agent` | review | the change touches sign-in or external systems, a security, privacy or compliance constraint exists, or the design found threats |
| `qa-agent` | delivery | people test by hand in this project and something is left to check. See [QA](/qa#when-it-runs) |
| `documentation-agent` | delivery | a contract changes, or users will see something different in an existing flow |
| `release-planner-agent` | delivery | only when you add it |

The impact assessment and the bug triage belong to no area: they provide the facts.

KAIROS prints each decision with its rule. Reply `add <agent>` or `skip <agent>` to change it. When a fact it needs is missing, it runs the agent rather than skip it.

### Which implementer

| Case | Implementer |
|---|---|
| a small change, or a project with no tests | `implementer-coder-agent`: code first, then tests |
| a project with tests, and a design that can be tested first | `implementer-tdd-agent`: tests first |
| you ask for [Layered Mode](/layered-mode) | `implementer-lead-agent` |

To force one, use `Add:`.

### Size

Size says how much of the code moves. It is never an estimate of time.

| Size | What it means | Effort |
|---|---|---|
| `XS` | 1 file | `simple_fix` |
| `S` | 2 files | `simple_fix` |
| `M` | 3 to 6 files, at most one endpoint | `medium` |
| `L` | 7 to 10 files, two or three endpoints | `medium` |
| `XL` | more than 10 files, a new subsystem, changes to sign-in, or several parts of the system | `significant_rework` |

Only production files count, not tests or docs. A new endpoint, a schema change or an effect on sign-in is never `XS` or `S`.

When you start, KAIROS puts a `size:M` label on the issue, where the tracker has labels. Reply `size as comment` for a one-line comment instead.

If a bug triage and the impact assessment disagree, the larger one wins.

## Areas

A run can cover only part of the work.

| Area | What it covers |
|---|---|
| `analysis` | requirements and design |
| `development` | the code |
| `review` | code, security and test reviews |
| `delivery` | QA plan, documentation, release plan |

KAIROS asks at the start, unless the issue or your message already says it. You can choose:

- **Let KAIROS decide (all areas)**, recommended
- **Choose the pipeline myself**: you tick the agents. See [below](#choosing-the-pipeline-by-hand)
- **Decide each step**: the rules propose, and you confirm each agent as its turn comes

You can also type area names, such as `analysis, review`. When a run covered only some areas, run the issue again and choose **Run the remaining areas**.

### Say what the run is for

These words, in the message that starts the run, answer the question for you:

| English | Italian | Covers |
|---|---|---|
| `analyse`, `analyze` | `analizziamo`, `analizza` | analysis |
| `make ready`, `make it ready`, `dev ready`, `ready for dev` | `rendi ready`, `rendiamo ready`, `pronta per lo sviluppo` | analysis, always with requirements and design |
| `write the issues`, `write issues` | `scrivi le issue`, `scrivere le issue` | analysis, always with requirements, ending in issue text |
| `implement` | `implementiamo`, `implementa`, `sviluppiamo` | everything |
| `quick fix` | `fix rapido`, `fix veloce` | development and review |
| `wrap up`, `finalize` | `finalizziamo`, `finalizza`, `chiudiamo la issue` | review |

They hold for that run only. If the issue already has a `## KAIROS Pipeline` section, the section wins and KAIROS tells you.

Other words you can use are in [What you start yourself](/on-demand#words-that-change-a-run).

### Choosing the pipeline by hand

With **Choose the pipeline myself**, exactly the agents you tick will run, and no rule adds or removes any. KAIROS saves your choice in the issue as a list, so a colleague finds it:

```markdown
## KAIROS Pipeline

Effort: medium
Auto-fix: 1

- [x] pm-agent
- [ ] architect-agent
- [x] implementer-coder-agent
- [x] code-reviewer-agent
```

You can write such a list yourself. Tick one implementer at most. To ignore a saved list and let the rules decide, type `derive` when you start.

## Saving corrections to the issue

If you change the pipeline at the Start Gate, KAIROS offers to save the change in the issue, so the next run starts from it. It touches only its own section.

- **GitLab and Bitbucket:** it writes the section for you.
- **Jira:** it prints the section for you to paste. Only the description is read back, not comments.

## Reuse an analysis

An analysis-only run ends with `_issues.md`: one or more issues ready to paste in your tracker. Each ends with a line like this:

```markdown
### KAIROS Pipeline

Analysis: feature_waste-return
```

Keep it when you paste. The run on that issue then starts from the earlier requirements and design, and skips the agents whose work is already there.

`.kairos/` is local. On another computer the folder is missing, so KAIROS says so and works from the issue text, which already holds the criteria and the design notes. It also repeats the analysis if the criteria or the code have changed since.

## Issue templates in your tracker

| Tracker | Where to put the section |
|---|---|
| GitLab | `.gitlab/issue_templates/kairos.md`, then pick it under **Templates** |
| Jira | the default description of the issue type, in the project settings |
| Bitbucket | paste it in the description of each issue |
