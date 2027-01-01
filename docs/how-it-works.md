# How a run works

A run goes from your request to reviewed code in a fixed order. Which steps it takes depends on the change.

## The whole run

<Flow label="All the steps of a run, in order" :steps="[
  'opt | Bug triage | Bug reports only: reproduce it, find the cause.',
  'run | Impact assessment | Size, parts of the system touched, risks.',
  'you | Start Gate | The pipeline, and why. Start or change it.',
  'opt | Requirements | What it must do, as numbered criteria.',
  'opt | Design | Options, contracts, data, threats.',
  'auto | Plan | Files, tests and risks, before any code.',
  'auto | Code | Code, tests and changelog entry.',
  'auto | Review | Code, security and tests, together.',
  'opt | QA plan | What a person should check by hand.',
  'opt | Documentation | README, API reference, migration notes.',
  'you | Close | Open points, summary, clean-up.'
]" />

| Step | Agent | Report in `.kairos/<issue>/` |
|---|---|---|
| Bug triage | `bug-triage-agent` | `00c-bug-triage.md` |
| Impact assessment | `impact-assessment-agent` | `00b-impact.md` |
| Requirements | `pm-agent` | `01-requirements.md` |
| Design | `architect-agent` | `02-architecture.md` |
| Plan, then code | one implementer | `03-implementation-plan.md`, `03-implementation.md` |
| Review | `code-reviewer-agent`, `security-reviewer-agent`, `test-verifier-agent` | `04-review.md`, `04b-security-review.md`, `05-test-verification.md` |
| QA plan | `qa-agent` | `05b-qa-plan.md` |
| Release plan, only if you add it | `release-planner-agent` | `06-deployment-plan.md` |
| Documentation | `documentation-agent` | `06b-documentation.md` |

## The path depends on the size

The impact assessment gives the change a size. It looks at how many production files move and what kind of change it is, never at hours.

### Small: `XS` or `S`, up to 2 files

<Flow label="Path of a small change" :steps="[
  'run | Measure',
  'you | Start Gate',
  'auto | Code | Plan and code in one step.',
  'auto | Review | Tests too, if the project has a suite.',
  'run | Summary'
]" />

### Medium: `M` or `L`, 3 to 10 files

<Flow label="Path of a medium change" :steps="[
  'run | Measure',
  'you | Start Gate',
  'auto | Requirements',
  'opt | Design | If it touches database, sign-in or a contract.',
  'auto | Plan',
  'auto | Code',
  'auto | Review',
  'opt | QA plan, docs'
]" />

### Large: `XL`, more than 10 files or a new subsystem

<Flow label="Path of a large change" :steps="[
  'run | Measure',
  'you | Split it? | Into smaller issues, or run it whole.',
  'you | Start Gate',
  'you | Requirements',
  'you | Design',
  'you | Plan',
  'you | Code',
  'you | Review',
  'opt | QA plan, docs'
]" />

A new endpoint, a schema change or an effect on sign-in raises the size whatever the file count. The exact rules, and how to change the result, are in [Pipeline options](/setup/templates).

## At the Start Gate

You see the agents that will run, the rule behind each one, the size and the risks. You can:

- **Start** it
- **Change the pipeline**: add or skip agents, change size, areas or automatic fixes
- **Request changes**: measure again with your remarks
- **Stop**

You can also type a question, such as `why XS?`. The answer names the file and line, and the gate comes back.

An issue that already holds a `## KAIROS Pipeline` section normally starts without this question: you decided when you saved it.

## At every other gate

The gate shows five lines about the work just done:

```
What:                  Requirements for Stripe payments: 6 criteria, 2 constraints
Decision:              hosted checkout page, no card data stored by us
Needs your attention:  R2, see Risks
Open:                  Q1, see ledger
Next:                  architect-agent
```

| Answer | Effect |
|---|---|
| **Approve** | goes on to the next step |
| **Request changes** | the agent does it again with your remarks |
| **Skip next** | approves this and jumps the next agent |
| **Stop pipeline** | ends here; you can resume later |

Type `open` to read the full report. The same gate comes back after it.

### Which gates stop

With the default setting (`autonomy: balanced`), a gate with nothing to decide goes on and says so in one line.

| Gate | Small and medium changes | Large changes |
|---|---|---|
| Start Gate | asks, unless the issue has a saved pipeline | same |
| Bug triage | goes on when the bug is reproduced and its cause found | same |
| Requirements, plan, code, review | go on when clean | ask |
| Design | goes on when clean and with no database, sign-in or contract change | asks |
| Documentation | goes on only when there is no file to write | asks |
| QA plan | always asks | always asks |
| Open points at the end | always asks, if there are any | same |

"Clean" means no open question, no risk left to settle, no failing test, no file outside the plan. On a run with many surprises KAIROS asks more, even at clean gates.

To be asked every time, type `every gate`. To change the balance, see [the autonomy dial](/customizing#fewer-questions-the-autonomy-dial).

## Answering a risk

Before the gate, the risks and findings that need you are asked one at a time.

| You see | Name in the files | Choose it when |
|---|---|---|
| Fix it in this run | Mitigate now | the fix is worth doing now |
| Accept the risk, change nothing | Accept | you can live with it |
| Ship with it, track it as an issue | Defer | it is real, but not for this run |
| Someone else must decide | Escalate | you do not have the answer |
| The issue's premise is wrong | Refute premise | the problem described does not exist |

A postponed finding becomes ready-to-paste issue text in `_findings.md`. KAIROS does not open the issue.

## The review

<Flow label="The review step" :steps="[
  'run | Three reviews | Code, security and tests, at the same time.',
  'opt | Automatic fix | Serious code or test problems, within a limit.',
  'auto | One gate | All the findings together.',
  'opt | One fix pass | Everything you chose to fix.',
  'run | Recheck | Only the reviewers the fix concerns.'
]" />

More in [Review and fixes](/agentic-loop).

## If you stop, or the session ends

Start the orchestrator again and name the same issue. It resumes where it was, with the same settings, and shows again any gate you had not answered.

On a finished issue it offers to run the areas left out, or to start a new run that keeps the earlier decisions.

## Next

- [Use cases](/use-cases): eight made-up issues, and what could happen with each
- [Files of a run](/run-files): what each file holds
- [Settings](/customizing): what you can change, and where
