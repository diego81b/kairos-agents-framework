# What is KAIROS?

KAIROS turns an issue into reviewed code. You give it a feature request or a bug report, and separate AI agents analyse it, write the code and review the result. It stops when a decision is yours, and it never commits.

It is not another AI tool or model. It is a set of agents you add to the tool you already use, such as Claude Code or Cursor.

## The problem it solves

Ask an AI chat for a feature and you usually get code that looks right. What you do not get is what it assumed, what it left out and whether anyone checked.

| In one long chat | With KAIROS |
|---|---|
| The AI starts coding and fills the gaps in the request by guessing | The code is read first, and open points become questions for you |
| The model that wrote the code also judges it | The reviewers are other agents, which see the code with fresh eyes |
| The longer the chat, the more old ideas and corrections weigh on it | Each agent starts clean and reads only what it needs |
| Decisions are lost when you close the window | Every decision is in a file, with who took it |

## How it works

<Flow label="From issue to reviewed code" :steps="[
  'run | Measure the change | An agent reads the code involved and estimates the size. A small fix gets a short path, a large feature the full one.',
  'you | Approve the path | You see which agents will run and why. Start, or change the list.',
  'run | Plan and build | Requirements and design come first when the change needs them. Then a plan, then the code and its tests.',
  'run | Review | Agents that did not write the code look for defects, weak tests and, when the change calls for it, security holes.',
  'you | Settle the findings | Each problem comes with a proposed fix. Fix it, accept it or postpone it. The final diff is yours to commit.'
]" />

KAIROS may also stop along the way, when it meets a choice or a risk that needs you. You decide [how much it asks](/customizing#fewer-questions-the-autonomy-dial), down to a single confirmation at the end with [autopilot](/autopilot).

## An example

You type one line:

```
#42 add a "remember me" option to the login page
```

The change is small to describe, but it touches sign-in. So KAIROS does not treat it as a quick fix:

1. **It measures.** It finds the login page, the session code and their tests, and proposes a path with requirements, design and a security review.
2. **It asks what the issue does not say.** For example: how long should the sign-in last? You get the alternatives, with one recommended and the reason.
3. **It builds.** Your answer becomes a numbered criterion. The code and the tests are written against it.
4. **It reviews.** Suppose the security reviewer notices that signing out leaves the long session valid. You see the problem, the file and the proposed fix, and choose to fix it now.
5. **It hands over.** The code is in your working tree, and the story of the run is in `.kairos/`.

More issues like this one, with the questions and the answers, are in [Use cases](/use-cases).

## What you get

- **Code** that follows your project's patterns, uncommitted, ready for your review
- **Tests** sized to the change, when the project has a test suite
- **Independent reviews**, with the findings already settled by you
- **A record** of requirements, decisions and open points, in files you can read

Depending on the change, also a design, a changelog entry, documentation and a [short plan for your testers](/qa).

## What it does not do

- **Commit, push, deploy or close issues.** Those stay yours.
- **Replace your review.** The result is a strong draft, with a record of what was checked.
- **Promise speed.** It is built for fewer unreviewed decisions, not fewer hours. See [Quality](/metrics).

## Words you will meet

| Word | Meaning |
|---|---|
| **Run** | One pass over one issue. It can stop and resume later. |
| **Pipeline** | The agents that run, in order. KAIROS picks them by fixed rules and tells you why. |
| **Orchestrator** | The one agent you talk to. It starts the others and asks you the questions. |
| **Gate** | A point where you choose: go on, ask for changes, skip or stop. |
| **Ledger** | The run's memory: constraints, decisions and open questions, read by every agent. |

## Next

Try it on something small with the [Quick start](/quick-start), or see [How a run works](/how-it-works) step by step.
