# Quality

KAIROS is a quality framework, not a speed one. It buys you fewer unreviewed decisions, not fewer hours — and this page is deliberate about which of those two it can promise.

There are no benchmark numbers here. Development speed depends on your codebase, your stack, your review culture, and how big the change is; any figure published as a general claim would be marketing, not measurement. What follows is what the framework actually enforces, and what you can measure in your own repository if you want numbers.

---

## What the framework enforces

| Guarantee | Enforced by |
|---|---|
| No phase advances unseen | The Orchestrator's gate after every active phase: Approve, Request changes, Skip next, Stop pipeline. Three gates continue on their own, and only when no check found anything to decide; each prints what it accepted for you |
| Every risk, issue, and finding is dispositioned one by one | The Risk Disposition Loop, which resolves each row before the whole-artifact gate is shown |
| Acceptance criteria carry stable `AC-n` IDs, assigned once and never renumbered | `pm-agent`, read by every later phase and mapped to tests by `test-verifier-agent` |
| On the TDD path, tests are written before the code and the RED phase is actually observed | `implementer-tdd-agent`, re-checked afterwards by `test-verifier-agent`'s TDD reality check. The Orchestrator chooses this path when the project has a test suite and the design can be stated as tests first; otherwise `implementer-coder-agent` writes the code and the tests the touched modules call for |
| Tests sized to the acceptance criteria, with assertions that would fail if the behaviour broke | `test-verifier-agent`, which grades assertion strength and determinism rather than counting lines |
| Findings come with evidence at `file:line`, never with an unsupported verdict | The `analysis-discipline` skill, applied by every reviewing agent |
| Security is reviewed adversarially, with attack scenarios and real severity | `security-reviewer-agent`, which the Orchestrator runs when the change touches `auth` or `integrations`, when a `SECURITY`, `PRIVACY` or `COMPLIANCE` constraint was declared, or when the design carries threat-model rows. You can add or skip it at the gate that decides it |
| What automated tests cannot check is planned, not assumed | `qa-plan-agent` (optional, when a person verifies by hand): manual and exploratory cases, regression retest list, UAT sign-off per `AC-n` |
| Constraints, decisions, and open questions reach a terminal state before release | The ledger, re-walked in full at `architect-agent` and again at `release-planner-agent` when added; otherwise the close-out lists what stays open |
| Every decision is on disk, reviewable like any other file | `.kairos/<feature>/`: one Markdown artifact per phase, the ledger and `_tracking.md`. The folder is local and gitignored by default (the Orchestrator asks once per project); keep it, or commit the sanitized project summary it offers at the end of a run |

None of these is a claim about output quality in the abstract. Each one is a mechanism you can read in the agent file that implements it.

---

## What it does not promise

- **A time saving.** Gates cost you attention on purpose (three of them continue on their own when nothing needs you, see [Gates that continue on their own](/workflow#gates-that-continue-on-their-own)). A run with an attentive human at every gate is not faster than one prompt to one model; it is auditable, which is a different thing.
- **Correct code without review.** The output is a strong draft with a written trail of what was checked. The gates exist because the drafts need you.
- **A number.** No "40% faster", no "90% correct". If you want figures for your team, measure them in your repository — see below.

---

## Measuring it in your own repository

Track these per feature over four to six weeks, with and without KAIROS, and compare like for like — the same kind of change, the same reviewers.

| What to track | How |
|---------------|-----|
| Review cycles | Number of back-and-forth rounds before merge |
| Post-merge incidents | Bugs or regressions traced to the feature |
| Rework after review | Commits made purely to answer review findings |
| Acceptance criteria coverage | `AC-n` rows with a test mapped to them, from `05-test-verification.md` |
| Unresolved questions at release | 🔴 rows left in `ledger/open-questions.md` when the feature ships |
| Escaped defects by phase | Which gate could have caught the defect, read back from the artifacts |

The last three come straight out of the files KAIROS already writes, so they cost nothing extra to collect. Answer the cleanup question at the end of a run with **Keep everything** if you want `05-test-verification.md` and the phase reports later: `_tracking.md`, which is never deleted, keeps the `AC-n` alignment, the open questions and constraints, and a log line for every gate with the rows you dispositioned against the recommendation.
