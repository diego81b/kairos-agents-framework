# Autopilot

**Start a run, walk away, confirm once at the end.** Autopilot takes a run from the first phase to a final confirmation without gates. It stops only for what would change the issue or upset the work, writes no commit, label or comment, and shows you every decision it took before anything counts as done. New in 10.2.

## Start it

Say it in the launch prompt, as a clause of its own:

```
PROJ-42, pilota automatico
```

`autopilot` works too. Without the phrase, a new run asks `With gates` or `Autopilot` before it starts. The choice holds for that run only: no config or profile line turns it on, so a project never ends up on autopilot by accident.

The agents it runs are the same as always: derived from the facts of the issue, taken from the issue's `## KAIROS Pipeline` section, or picked by you with `Choose the pipeline myself`. `Decide each step` is the one choice it cannot be combined with.

## What you still get asked

At the start, before anything is built: the questions about a thin issue, the split of an `XL` one, and uncommitted changes already in your working tree.

During the run, only these:

- a premise or a bug that does not hold
- an acceptance criterion that would change or be dropped, work outside the scope, a contract change nobody announced
- a clash with an earlier decision or constraint
- a check only you can run before the build
- a risky data migration or a destructive step
- a serious security choice before any code exists
- a failure the run cannot get past

After your answer it goes on by itself.

## What it decides for you

| What comes up | What autopilot does |
|---------------|---------------------|
| A gate or a finished wave | continues |
| A `high` or `critical` finding, a review finding, a criterion with no test, with a concrete fix | fixes it |
| A security finding of `medium` or more with a concrete fix | fixes it, never accepts it |
| Another finding with a concrete fix, and `low` ones | accepts it |
| A fix that offers a choice | takes the preferred alternative and lists it as an assumption |
| Extra behaviour, a gap in the issue, a design doubt, something the reviewer is unsure of | changes nothing and lists it |

Review and fix run two rounds without asking (`Auto-fix:` sets the number, three at most), plus a fix pass after the review when one is still owed.

## What it never writes

No commit, no push, no label, no comment, no issue update, no QA delivery, no documentation file. Code, tests and the changelog entry stay uncommitted in your working tree, so you review the diff and decide what happens to it.

## The black box

The run ends on a recap, saved in the run's `_tracking.md`:

```
🛬 Autopilot finished: <Clean | Not clean: what is still open>
Decided for you:   each row, the option taken and why
Uncertain:         assumptions, rows left open, reviews skipped, what could not be verified
Not written:       documentation draft, QA plan delivery, issue pipeline block, size label
Changed, not committed: the files
To set by hand:    variables and secrets the change needs, by name
```

Then it asks you to confirm. You can:

- **Confirm**, and the decisions stand
- **Go through the uncertainties** one at a time
- **Change a decision**, and it fixes the code accordingly
- **Stop here** and leave the run unconfirmed

Only after you confirm does KAIROS offer the writes it held back, each with its usual question.

## Before you walk away

- Claude Code's own permission prompts still stop a run, and KAIROS cannot answer them. Allow the tools you trust first.
- Start from a clean working tree, so the run's diff holds only the run's changes.
- Try it on a small issue first, and read the black box closely the first few times.

## Autopilot or the autonomy dial?

The [autonomy dial](/customizing#fewer-questions-the-autonomy-dial) saves you some questions and still keeps you at the Start Gate, on security findings and on scope. Autopilot moves your review to the end. Use the dial for a run you follow, autopilot for one you leave alone.

The exact rules are in the [autopilot skill](/skills/orchestrator-autopilot/SKILL).
