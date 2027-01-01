# QA and browser checks

Automated tests cannot see everything: a layout that breaks, a message nobody understands, two applications talking to each other. The QA step finds what is left for a person, and does as much of it as it can.

<Flow label="The QA step" :steps="[
  'run | Plan | At most 5 checks. 3 in a small fix.',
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

**The preparation** goes to a section of the issue or to a linked task (`qa-prep: section` or `task`). The plan then waits until you say the preparation is done. The linked task is the only issue KAIROS ever creates.

**Issues in an epic** share one file, with a section for each issue.

::: warning Not tried on a real tracker yet
The attachment and linked-task commands follow each tracker's documentation and have not been run against a live one. If one fails, KAIROS prints the text for you to paste.
:::

## Checks that come back

Checks worth repeating are kept in `.kairos/_qa-regression.md`. Later runs pick from it only the ones their change could break.
