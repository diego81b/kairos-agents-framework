# Autopilot

**Start a run, walk away, confirm once at the end.** Autopilot skips the gates, fixes what it finds and stops only for what would change the issue or upset the work.

<Flow label="Autopilot" :steps="[
  'you | Start | Type autopilot, or choose it when asked.',
  'run | Everything | Analysis, code, review, fixes. No gates.',
  'opt | A question | Only for the cases below.',
  'you | Final recap | Every decision and doubt, then you confirm.'
]" />

## Start it

```
#42, autopilot
```

`pilota automatico` works too. Without the word, a new run asks **With gates** or **Autopilot**.

It holds for that run only. No setting turns it on, so a project never ends up on autopilot by accident. To turn it off midway, type `ask all` when it asks you something.

Before you walk away:

- **Commit your own changes first**, so the diff holds only the work of the run.
- **Allow the tools you trust** in Claude Code. Its permission prompts still stop the run, and KAIROS cannot answer them.
- **Try it on a small issue**, and read the recap closely the first few times.

## What still stops it

**At the start:** an issue that says too little, a very large one that should be split, or uncommitted changes in your working tree.

**During the run:**

- the problem described does not hold, or a bug cannot be reproduced
- a criterion would change, or the work would go beyond the scope or break a contract
- something contradicts an earlier decision
- a check only you can do before building
- a risky data migration, or anything that cannot be undone
- a serious security choice, before any code exists
- a failure it cannot get past

After your answer it goes on by itself.

## What it decides for you

| What comes up | What it does |
|---|---|
| A serious finding, a review finding or a criterion with no test, with a clear fix | fixes it |
| A security finding, medium or higher, with a clear fix | fixes it, never accepts it |
| Smaller risks | accepts them |
| A fix with more than one option | takes the preferred one and lists it as an assumption |
| Extra behaviour, a gap in the issue, a doubt | changes nothing, and lists it for you |

It fixes and reviews again up to two times. `Auto-fix: 3` in the issue allows one more.

## What it never writes

No commit, no push, no label, no comment, no change to the issue, no documentation file, no QA plan sent. It does not run [browser checks](/qa#the-browser-run) either. Code, tests and changelog entry wait uncommitted in your working tree.

## The final recap

```
🛬 Autopilot finished: <Clean | Not clean: what is still open>
Decided for you:   each point, the option taken and why
Uncertain:         assumptions, points left open, what could not be verified
Not written:       documentation, QA plan, browser checks, issue updates
Changed, not committed: the files
To set by hand:    variables and secrets the change needs, by name
```

Then you choose:

- **Confirm**: the decisions stand
- **Go through the uncertainties**, one at a time
- **Change a decision**: it updates the code
- **Stop here**: leave it unconfirmed, and come back later

After you confirm, KAIROS offers what it held back, each with its usual question.

## Autopilot or the autonomy dial?

| | [Autonomy dial](/customizing#fewer-questions-the-autonomy-dial) | Autopilot |
|---|---|---|
| You review | along the way | at the end |
| You are asked about | scope, security, large risks | only what would change the issue |
| Good for | a run you follow | a run you leave alone |

The exact rules are in the [autopilot skill](/skills/orchestrator-autopilot/SKILL).
