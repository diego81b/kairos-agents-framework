# Review and fixes

Up to three agents that did not write the code check it at the same time. You answer once for all of them.

<Flow label="Review and fixes" :steps="[
  'run | Reviews | Code, security, tests.',
  'opt | Automatic fix | Within the limit you set.',
  'auto | One gate | All the findings together.',
  'opt | One fix pass | What you chose to fix.',
  'run | Recheck | Only what the fix concerns.'
]" />

## Who checks what

| Agent | Looks for | Runs when |
|---|---|---|
| `code-reviewer-agent` | defects, standards, contracts, performance, changelog | KAIROS wrote the code, or you asked for a review |
| `security-reviewer-agent` | ways to break it: access to other people's data, injection, exposed secrets | the change touches sign-in or external systems, or a declared constraint or a design threat calls for it |
| `test-verifier-agent` | missing or weak tests, criteria nobody tested. It is the one that runs the tests | tests were written, or code changed in a project that has a suite |

## Whose problem is it?

Each finding starts with its cause, which tells you what kind of answer it needs.

| Cause | Meaning | What happens |
|---|---|---|
| `Work:` | the change does not do what was agreed | usually fixed now |
| `Extra:` | the change does something nobody asked for | you are always asked |
| `Issue:` | the issue does not say what should happen | you are always asked |
| `Design:` | the design led here | you are always asked |
| `Pre-existing:` | it was there before | usually postponed |
| `Taste:` | a matter of style | usually accepted |
| `Unsure:` | the reviewer could not verify it | you are always asked |

Autopilot does not stop to ask: it sets those findings aside for its final recap.

When nothing is left to do after the review, the gate also offers **Approve and finish now**.

## Automatic fixes

KAIROS can fix its own serious problems before it stops to ask you. You set how many attempts it gets.

| Change | Attempts |
|---|---|
| Small or medium | 1 |
| Large | asks you |
| Autopilot | 2 |

Change it with `Auto-fix: 2` in the issue, or at the Start Gate. With `0` it always asks. The most you can set is 5, or 2 with Layered Mode and 3 in autopilot.

**What it fixes:** critical and high findings about this work, and criteria with no test.

**What it leaves to you:** security findings, unless you chose autopilot, and problems that were there before.

It stops early when an attempt does not reduce the problems. Whatever is left reaches you at the gate.

## An example

*Add a limit to sign-in attempts, with 2 automatic fixes allowed.*

1. The three reviews start together.
2. The test review finds that two requests at the same moment are not tested. Serious.
3. KAIROS adds the test without asking, then reviews again. Clean.
4. You see one gate. A medium security finding about the error message waits for you.
5. You choose to fix it. One fix, one recheck, done.

## Findings that arrive later

If a bot or another review reports something after the run is over, paste it in the session. KAIROS looks it up in the run's records, tells you whether it was already known and asks what to do.

A test that was already failing before your change stops the run once. If you approve it, KAIROS does not stop for that test again.
