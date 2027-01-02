# QA and browser checks

Automated tests cannot see everything: a layout that breaks, a message nobody understands, two applications talking to each other. The QA step finds what is left for a person, and does as much of it as it can.

<Flow label="The QA step" :steps="[
  'run | Plan | Few checks, in proportion to the change.',
  'you | Preparation | You run the scripts and start the site.',
  'run | Browser run | KAIROS does the checks a browser can do.',
  'you | QA gate | You approve the plan and where it goes.',
  'run | Delivery | The tester gets what is left.'
]" />

## When it runs

`qa-agent` runs after the review when both are true:

- a person checks features by hand in this project (`manual-qa: yes`, asked once)
- the change leaves something to check: no tests were written, a criterion needs a manual check, or the change touches the screen

If a requirement names a check that no developer machine can do, it runs in any project. To decide yourself, type `add qa-agent` or `skip qa-agent`.

## Three readers, three texts

| For | Contains |
|---|---|
| **The tester** | what changed, what to have ready, numbered steps with what must appear, and what looks like a bug but is wanted. No code names, no internal ids |
| **A developer** | the preparation: scripts, configuration, test data that no screen can create |
| **You, at the gate** | which check covers which criterion, what stays uncovered, the risks |

If nothing is left to check by hand, KAIROS says so and sends nothing.

## How long the plan is

The size of the change sets the most checks a person can get:

| Size | At most |
|---|---|
| `XS`, `S` | 3 |
| `M` | 5 |
| `L` | 8 |
| `XL` | 12 |

It is a limit, not a target: many plans have two checks. Checks a browser can do are counted apart. What does not fit is listed at the QA gate. A plan for several issues, such as a whole version, adds up their limits.

## How it reads

A plan is made to be followed with the product open, not read from top to bottom:

- **Lists and tables**, never long paragraphs.
- **A table of the checks** at the top, with room for the result and notes, as soon as there are two.
- **One action per step**, with what must appear on its own line, marked ✅.
- **A table of values** when the same steps are tried with different data.

## How a longer plan is organised

A plan that needs more than one device or site, or has more than five checks, is split into **sessions**:

1. **One device at a time.** Web checks in one session, phone checks in another.
2. **Then two devices together**, only for the checks that really need both.
3. **Last, the checks that need a developer present.** The plan says where to stop and whom to ask.

The table at the top groups the checks by session. Each session says what state to start from, and each check starts where the one before ends.

The **preparation** comes before everything and is split by who does it. Each developer task says how to do it, how to tell it is ready, how to undo it and which checks need it. The tester gets the list of devices and accounts to have ready.

## The browser run

KAIROS runs the checks a browser can do before you see the QA gate. It needs [a browser tool](/skills-mcp#browser-tools), Playwright MCP or Chrome DevTools MCP.

1. **Test data first.** If a script is needed, KAIROS names the file, the tool and the database. You run it, KAIROS never does.
2. **Then the site.** It lists what must be running and asks you to start it.
3. **Then the checks.** The gate shows one table with the results.

| Result | What happens |
|---|---|
| Passed | it leaves the tester's list |
| Failed | it becomes a finding. If you choose to fix it, only the failed checks run again |
| Blocked | KAIROS names what was missing. You fix it, or leave the check to the tester |

**What it will not do:** open an address you did not confirm, use the password of an existing account, or press anything that deletes, pays or sends. It restores the values it changes. To sign in it creates a throwaway account and tells you which one; if the site does not allow that, you sign in yourself in its window.

Use a local or test site, where data may change. To turn the browser run off, set `qa-browser: off`. Autopilot does not run it: it lists the checks in its recap.

## End-to-end tests: keep them or throw them away

If your project has Playwright or Cypress tests and the change touches the screen, KAIROS asks once what to do with the new end-to-end tests:

| Choice | What you get | Good when |
|---|---|---|
| **In the code** | the tests are written in your suite and stay there | somebody runs that suite |
| **Throwaway** | the flows are checked once in the browser, no new test is added | the suite is abandoned |

It recommends one from facts: whether CI runs the suite, when it last changed, whether it covers this screen. It does not run the suite, and says so.

With **Throwaway**, KAIROS then proposes up to three passed checks worth turning into permanent tests, such as one it had to repeat. You pick, and the implementer writes them.

To settle it for the team, use `e2e-tests` and `e2e-keep` in the [settings](/customizing#qa-and-end-to-end-tests). Without an end-to-end suite nothing is asked.

## Where the plan goes

You approve the plan at the QA gate. Nothing is sent before that.

| `qa-delivery` | The tester finds the plan |
|---|---|
| `comment` | in a comment on the issue |
| `attachment` | in a file attached to the issue (GitLab) |
| `repository` | in a file in your repository, under `qa-dir` |

Without the setting KAIROS asks. Type `approve, write nothing` to keep the plan in `.kairos/`.

**The preparation** goes to a section of the issue or to a linked task (`qa-prep: section` or `task`). The plan then waits until you say the preparation is done. When the plan is a file in the repository, the preparation is in the same file, before the checks, unless `qa-prep` says otherwise. The linked task is the only issue KAIROS ever creates.

**Issues in an epic** share one file, with a section for each issue.

::: warning Not tried on a real tracker yet
The attachment and linked-task commands follow each tracker's documentation and have not been run against a live one. If one fails, KAIROS prints the text for you to paste.
:::

## Checks that come back

Checks worth repeating are kept in `.kairos/_qa-regression.md`. Later runs pick from it only the ones their change could break.
