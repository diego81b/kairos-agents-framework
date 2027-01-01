# What is KAIROS?

KAIROS is a team of AI agents that takes a change from request to reviewed code. Each agent has one job, writes down what it did and hands over to the next. You stay in charge of the decisions.

<Flow label="The idea in five steps" :steps="[
  'run | Analyse | How big is it? What must it do?',
  'you | Agree | You confirm the path before anything is built.',
  'run | Build | Code and tests, from a plan.',
  'run | Review | By agents that did not write the code.',
  'you | Decide | You settle the findings and review the diff.'
]" />

## Why not one long chat?

A single conversation fills up. By the time it writes code it still carries the analysis, the discarded ideas and every correction. Then the same model that wrote the code judges it.

With KAIROS each agent starts with a clean context and reads only what it needs, and the reviewers see the code with fresh eyes. What passes from one to the next is a short file you can open.

## Six words to know

<div class="k-cards">
<div>

### Run

One pass of the pipeline over one issue. It can stop and resume, and its files live in `.kairos/<issue>/`.

</div>
<div>

### Gate

A point where you choose: go on, ask for changes, skip or stop. Some gates continue on their own when there is nothing to decide.

</div>
<div>

### Pipeline

The agents that run, in order. You do not pick them: KAIROS measures the change, applies fixed rules and tells you why. You can correct it.

</div>
<div>

### Risk

One risk or finding, with a proposed fix. Each one gets its own answer: fix now, accept, postpone, or pass to someone else.

</div>
<div>

### Ledger

The run's memory: constraints, decisions and open questions. The agents read it, so a requirement does not get lost on the way.

</div>
<div>

### Autonomy

How much KAIROS settles without asking, from every question to one confirmation at the end ([autopilot](/autopilot)).

</div>
</div>

## What you get

- Code that follows your project's patterns, uncommitted, ready for your review
- Tests sized to the change, when the project has a test suite
- A code review, and a security review when the change calls for one
- A changelog entry, when users can see the change
- A record of every decision, in files you can read

Depending on the change, also requirements, a design, a QA plan and documentation. A release plan is written only [when you ask](/on-demand#agents-you-add-to-a-run).

## What it does not do

- **Deploy.** It can write a release plan, then it stops.
- **Commit, push or close issues.** Those stay yours.
- **Promise speed.** It is built for fewer unreviewed decisions, not fewer hours. See [Quality](/metrics).

## Next

[Quick start](/quick-start) · [How a run works](/how-it-works) · [Use cases](/use-cases)
