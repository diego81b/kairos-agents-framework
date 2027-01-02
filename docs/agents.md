# The agents

You talk to one agent, the **orchestrator**. It starts the others when a rule calls for them. This page says what each one does; the names link to their full instructions.

| Group | Agents | Who starts them |
|---|---|---|
| [In a run](#in-a-run) | 12 | you start the orchestrator, it starts the rest |
| [On their own](#on-their-own) | 5 | you. The orchestrator can also offer one of them, the bug triage |
| [Layered Mode](/layered-mode) | 5 | the orchestrator, when you ask for that mode |

The exact rules are in [Pipeline options](/setup/templates#how-the-pipeline-is-derived). Models are in [Settings](/customizing#models-and-effort).

## In a run

### Orchestrator

[`orchestrator-agent`](/agents/orchestrator-agent) runs the show. It reads the issue, decides which agents run, asks you the questions and keeps the log. It never writes code.

### Impact Assessment

[`impact-assessment-agent`](/agents/impact-assessment-agent) measures the change before anything else.

- **Gives you:** size, parts of the system touched, what can be reused, what is missing, risks
- **Runs when:** the run covers analysis or development
- **Report:** `00b-impact.md`

### PM

[`pm-agent`](/agents/pm-agent) turns the request into numbered acceptance criteria that later agents build and test against. It also runs the interview on a vague issue.

- **Gives you:** criteria, constraints, open questions, and slices when the work lands in steps
- **Runs when:** the change is medium or large
- **Report:** `01-requirements.md`

### Architect

[`architect-agent`](/agents/architect-agent) compares solutions and fixes the contracts: API, data, errors. It looks for threats, and for what users of existing flows will notice. On a bug it first checks that the problem described can really happen.

- **Gives you:** the chosen design, and why
- **Runs when:** the change is large, or medium and touches the database, sign-in or a contract
- **Report:** `02-architecture.md`

### Implementer, tests first

[`implementer-tdd-agent`](/agents/implementer-tdd-agent) writes a failing test, then the code that makes it pass, then tidies up.

- **Gives you:** first a plan, with no code. Then code, tests and changelog entry
- **Runs when:** the project has tests and the design allows starting from them
- **Report:** `03-implementation-plan.md`, `03-implementation.md`

### Implementer, code first

[`implementer-coder-agent`](/agents/implementer-coder-agent) writes the code, then the tests it needs. A bug fix gets a test that fails without the fix, when the project has tests. Skipping tests needs a written reason.

- **Gives you:** the same as above. On a small fix, plan and code come in one step
- **Runs when:** the change is small, the project has no tests, or the design says so
- **Report:** `03-implementation-plan.md`, `03-implementation.md`

### Code Reviewer

[`code-reviewer-agent`](/agents/code-reviewer-agent) checks the code against the plan, your standards and the design.

- **Gives you:** findings with file, line and cause
- **Runs when:** an implementer ran, or you asked for a review
- **Report:** `04-review.md`

### Security Reviewer

[`security-reviewer-agent`](/agents/security-reviewer-agent) looks at the code as an attacker would: access to other people's data, sign-in, injection, exposed secrets. It only reads.

- **Gives you:** each weakness with a concrete attack, and how to close it
- **Runs when:** the change touches sign-in or external systems, or a constraint or a threat calls for it
- **Report:** `04b-security-review.md`

### Test Verifier

[`test-verifier-agent`](/agents/test-verifier-agent) runs the tests and judges them: would they fail if the behaviour broke?

- **Gives you:** which criteria are tested, and what is not covered
- **Runs when:** tests were written, or code in a project that has tests
- **Report:** `05-test-verification.md`

### QA

[`qa-agent`](/agents/qa-agent) plans what a person should check by hand, and runs in a browser what it can. See [QA and browser checks](/qa).

- **Gives you:** a short list of checks in plain words, in proportion to the size of the change
- **Runs when:** people test by hand in this project, and something is left to check
- **Report:** `05b-qa-plan.md`

### Documentation

[`documentation-agent`](/agents/documentation-agent) updates README, API reference and migration notes. It shows you a draft first, and writes the files after you approve.

- **Gives you:** documentation in your project's style
- **Runs when:** a contract changes, or users will see a difference
- **Report:** `06b-documentation.md`

### Release Planner

[`release-planner-agent`](/agents/release-planner-agent) writes the steps of a release, the way back and what to watch. It runs nothing.

- **Gives you:** a plan for a person to follow
- **Runs when:** only when you add it. See [A release with a migration](/use-cases#a-release-with-a-migration)
- **Report:** `06-deployment-plan.md`

## On their own

Start each in its own session: `claude --agent kairos:<name>`. Examples are in the [use cases](/use-cases#things-you-start-yourself).

### Context Extractor

[`context-extractor-agent`](/agents/context-extractor-agent) scans the whole project once and writes down stack, patterns and conventions for the other agents.

- **Use it:** before the first run on a large or unusual project
- **Report:** `00-context.md`

### Bug Triage

[`bug-triage-agent`](/agents/bug-triage-agent) reproduces a bug, finds its cause in the code and says how big the fix is. It also says when it is not a bug.

- **Use it:** on a bug report. In a run the orchestrator offers it
- **Leaves a failing test:** when the run will go on to build, it can write a test that reproduces the bug. You keep it or discard it. Otherwise it describes the test in the report
- **Report:** `00c-bug-triage.md`

### Retrospective

[`retrospective-agent`](/agents/retrospective-agent) reads the files of a finished feature and writes three to eight lessons. Later runs read the ones that keep coming back.

- **Use it:** when work on a feature ends, before deleting its reports
- **Report:** `07-retrospective.md`, and a new entry in `.kairos/_lessons.md`

### Improvement Advisor

[`improvement-advisor-agent`](/agents/improvement-advisor-agent) looks for the same problem in three or more features and proposes a change to KAIROS. You decide whether to make it.

- **Use it:** every few features
- **Report:** proposals in `.kairos/decisions/`

### Dependency Audit

[`dependency-audit-agent`](/agents/dependency-audit-agent) checks the whole project for known vulnerabilities, old versions, licence conflicts, unused packages and debt. It upgrades nothing.

- **Use it:** every few months
- **Report:** `.kairos/_tech-debt.md`

## Copy or change an agent

Each agent is a Markdown file. [Agent files](/agent-files) has them all, ready to copy. Before you change one, read [Changing what an agent does](/customizing#changing-what-an-agent-does).
