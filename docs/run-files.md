# Files of a run

Each issue has one folder in `.kairos/`, in your project. The one file to keep open is `_tracking.md`.

## Files for you

| File | What it tells you |
|---|---|
| `_tracking.md` | where the run is, what blocks it, which criteria are covered, and a log of every decision |
| `_usage.md` | model and tokens of each agent (Claude Code) |
| `_issues.md` | issue text to paste in your tracker, after an analysis-only run |
| `_findings.md` | postponed findings, written as issues to paste |

## Reports of the agents

| File | Written for |
|---|---|
| `00-context.md` | the project scan, if you ran `context-extractor-agent` |
| `00b-impact.md` | the impact assessment |
| `00c-bug-triage.md` | the bug triage |
| `00d-interview.md` | the interview on a vague issue |
| `01-requirements.md` | requirements and acceptance criteria |
| `02-architecture.md` | the design |
| `03-implementation-plan.md` | the plan, before any code |
| `03-implementation.md` | what was built |
| `04-review.md` | the code review |
| `04b-security-review.md` | the security review |
| `05-test-verification.md` | the test review |
| `05b-qa-plan.md` | the QA plan |
| `06-deployment-plan.md` | the release plan |
| `06b-documentation.md` | the documentation draft |

Only the steps that ran leave a file. Most open with a five-line summary, the same one you see at the gate. To read one as a web page, type `/kairos:view 04-review.md`.

## The ledger

The `ledger/` folder is the memory the agents share, so nothing gets lost between one step and the next.

| File | Holds |
|---|---|
| `constraints.md` | what the work must respect, and whether it does |
| `decisions.md` | what was decided, and why |
| `open-questions.md` | questions and their answers |
| `asked.md` | every question you were asked, the recommended answer and yours |
| `run.md`, `loops.md` | settings and state, used to resume |

If a later step contradicts an earlier decision, KAIROS asks you which one holds.

## Files for the whole project

These sit directly in `.kairos/` and last beyond a single issue.

| File | Holds |
|---|---|
| `_lessons.md` | lessons from finished features |
| `_qa-regression.md` | manual checks worth repeating |
| `_tech-debt.md` | the last dependency and debt check |
| `decisions/` | proposals to improve KAIROS |

## At the end of a run

1. If questions or constraints are still open, KAIROS offers to go through them: fix, ship with it, or leave open.
2. It offers to delete the reports. `_tracking.md`, the ledger and the issue texts are always kept.
3. It offers a summary to keep in your project's docs, without security details. You approve it before it is saved.

To answer points 2 and 3 once and for all, set `cleanup` and `project-summary` in the [settings](/customizing#end-of-a-run).

## Should I commit `.kairos/`?

Usually not. The reports can hold security findings and internal notes, so KAIROS offers to add the folder to `.gitignore`. To share the outcome, commit the project summary.

The settings live in another folder, `.kairos-cfg/`, which is meant to be committed.

## What KAIROS writes elsewhere

- **In your working tree:** code, tests and the changelog entry, never committed. Documentation and QA plan files, after you approve them.
- **On the issue:** a size label when you start, the pipeline if you choose to save it, the QA plan and its preparation after you approve. Agents can also post their reports as comments, if you want.

KAIROS never commits, pushes, or closes an issue.
