# Layered Mode

Instead of one implementer, a lead agent writes the contracts first, then one agent per layer builds its part: tests, backend, frontend, database. Claude Code only.

::: warning Most changes do not need it
In our measurements it was slower than one implementer, for about the same tokens. KAIROS never proposes it: you ask for it.
:::

## When to use it

Consider it when a change crosses several layers and they really do get out of step without written contracts. For everything else, one implementer is the better choice.

## How to ask for it

| Where | What you write |
|---|---|
| When you start | `implement #123 with layered mode` |
| At any gate up to the plan | `layered mode` |
| In the issue | `Add: implementer-lead-agent` |
| Choosing the pipeline yourself | tick `implementer-lead-agent` |

KAIROS shows what it costs and asks you to confirm. You can still choose **Single agent** there.

## Stages

<Flow label="Stages of Layered Mode" :steps="[
  'you | Contracts and plan | The lead writes them. You approve.',
  'run | Tests first | Written alone, and they must fail.',
  'run | Layers | Backend, frontend, database, in parallel. Only those needed.',
  'run | Check | The lead compares each layer with the contracts.',
  'opt | Fix | Only the layers that do not match.',
  'run | Tidy and close | Layers clean up, the lead closes.'
]" />

The review that follows is the same as in any run.

- **Contracts settle how the layers meet:** the API, the database, the tests and the patterns to follow.
- **Only the lead runs the shared tests** once the layers are working, so agents in the same folder do not disturb each other.
- **If a layer keeps missing the same point** of a contract, KAIROS stops and asks you.
- **Migrations are written, never applied.**

## What we measured

Five Layered runs against nine with one implementer, on changes of similar size. A small sample from our own projects, not a controlled test.

| Per changed file | Layered Mode | One implementer |
|---|---|---|
| Agent time (median) | 2.4 minutes | 1.5 minutes |
| Tokens | 0.64 million | 0.58 million |

Running the layers in parallel saved 4 to 6 minutes per run. No first check found a mismatch between backend and frontend. We did not compare the quality of the results.

To see what yours used, open `_usage.md` in the folder of the run: all the calls of Layered Mode are in one row.

## The agents

| Agent | Job |
|---|---|
| [`implementer-lead-agent`](/agents/team/implementer-lead-agent) | contracts, plan, checks and close. Writes no code |
| [`teammate-tests-agent`](/agents/team/teammate-tests-agent) | the failing tests |
| [`teammate-backend-agent`](/agents/team/teammate-backend-agent) | API and business logic |
| [`teammate-frontend-agent`](/agents/team/teammate-frontend-agent) | screens and client code |
| [`teammate-database-agent`](/agents/team/teammate-database-agent) | schema changes and migrations |

The orchestrator starts them. You never start one by hand.

Until version 9.5 this was called Team Mode and needed an experimental Claude Code flag. The flag is no longer used.
