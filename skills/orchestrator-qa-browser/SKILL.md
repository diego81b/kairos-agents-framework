---
description: "Browser run for orchestrator-agent's Phase 5b: before the QA plan gate, ask the person to run the preparation and start what the checks need, have qa-agent run them in a real browser (step: run), ask again when something is not up, and run the failed ones again after a fix. Read when 05b-qa-plan.md says browser_run: pending, blocked or no-tool."
---

# Orchestrator: QA browser run

`qa-agent` marks as `browser` the checks a browser can do in place of the tester. This runs them **before** the QA plan gate, so the person sees one gate with the results in it, and the tester gets only what is left.

**When.** The plan has just returned, or a resumed run finds it, with `browser_run: pending`, `blocked` or `no-tool`. An absent field or `none`, `done`, `declined`: go to the gate. Two cases skip the question, set `browser_run: declined` and say so in one line: `qa-browser: off` in the project `config`, and `autonomy: autopilot`, which writes nothing outside `.kairos/` and lists the checks in its black box instead. Otherwise never skip it because something is not running: **ask for it to be started**.

**Wording, for every question here.** The person may see only the question, not what was printed before it. So the question text itself names each thing they must do: the file by its path, the tool, the target. No option label leaves open who acts (`me`, `you`, `io`, `tu`): write `Done: the script was run`, never `Script run by me`.

B0. **The preparation, on its own and first.** Only when `_qa-prep.md` holds a task a `browser` check needs. Print each such task in full, then ask, in the person's language, before any question about servers: `question` `"Before the browser checks, run <path of the script> yourself, in <tool>, on <the test database the site at <address> uses>. KAIROS does not run it. Has it been run?"`, `header` `"Test data"`. A task that is a configuration or a deploy is named the same way: what, where, by the person; several tasks are listed in the one question. Options:
   - **Not yet** `(Recommended)` the first time, since the task was shown just now: print the path and the steps again with `Write "done" when it has been run`, and end the turn. The next message asks this question again, now with **Done** first and recommended.
   - **Done: it ended without errors**: when a task has a **Tell the tester** value, ask for it now, one free answer per value. Then B1.
   - **Leave those checks to the tester**: the checks that need it are not run. When no other `browser` check is left, set `browser_run: declined` and go to the gate; else B1 with the others.

   **The person runs the preparation, always.** Never run it, and never offer to in an option or a description. A person who asks you to run it is told in one line why not (it needs a database access this run must not read), and the question is asked again. An answer that covers only part of what was asked, such as the servers and not the data, settles that part only: ask for the rest at once, by name.

B1. **Ask.** Print what the run needs, from the plan's `## Browser Run`: the address, what to start (the project's own commands when the plan names them), the role to sign in with, whether the run can create its own account for it (then say so: `it creates QA KAIROS accounts on that site and signs in with them`). The address is `qa-url` from the project `config`, then `.kairos/.qa-url`, then the plan's **Site** line. Then one question, at every `autonomy` value, because the run changes data on that site: `question` `"Are <each thing to start, by name> running? <n> checks will run in a browser on <address> and change test data there."`, `header` `"Browser run"`, options:
   - **Ready, run them** `(Recommended)`: everything listed is up, on a site whose data may change and where the run may create its own test accounts.
   - **Leave them to the tester**: nothing runs, the plan stays as it is.

   A typed address replaces the proposed one. No address known: ask for it in the same message, as free text. Accept `http` and `https` only, with no user name or password in it, and refuse one the person or the project calls production. Keep a new address in `.kairos/.qa-url`. You start no server yourself.

B2. **Dispatch** `qa-agent` with `mode: orchestrated`, `step: run`, `qa_url: <address>`, `checks: <numbers>` and the preparation values, `in_flight` step `run`. Nothing else that drives a browser runs beside it. **Leave them** sets `browser_run: declined`.

B3. **Read `browser_run`** when it returns. A run that was stopped or cut off (lines still under `## Open tabs` in `_qa-run.md`) left tabs open that hold memory: when you dispatch it again it closes them first; when you do not, tell the person in one line to close that browser window.
   - `done`: go to the gate.
   - `blocked`: something was not up. Print each cause once, then ask: `question` `"<cause, in a few words>. Is it fixed?"`, `header` `"Browser run"`: **Fixed, run those again** `(Recommended)`, then B2 with the blocked checks only; **Leave them to the tester**. When the cause is test data that is not there, ask B0's question again instead, with **Done** first and recommended, and say in it that the site does not see the data: the script may have run on another database or stopped with an error. For `sign-in` the question says why the run could not create an account of its own, and that the browser window is open and waits for the person to sign in there. An answer that tells the agent to sign in by itself never covers an existing account: say so and ask again. Never take a password a person types in the answer: do not pass it on, and tell them to change it. When the same cause comes back a second time, **Leave them to the tester** becomes the recommended one.
   - `no-tool`: say that no browser server is connected and that Playwright MCP is the one to add. **Connected, try again**, or **Leave them to the tester** `(Recommended)`.

B4. **The gate** prints the `## Browser Run` rows under the Summary. A `failed` check is a `high` or `critical` row of `## Risks` and is resolved there like any other. Log `<date> | browser run | <passed> passed, <failed> failed, <blocked> blocked` in `_tracking.md`, and print **Left behind** when it is not empty: the person decides whether to delete those records.

B5. **After a fix.** When the gate sends a `failed` check to the fix pass (4.5), hold the delivery until the recheck is over. Then ask `"The fix is in. Is the updated site running?"` with the options of B3, run only the failed checks, and show the gate again only if one still fails. The delivery follows. At most two such rounds: a check that still fails goes to the tester's plan with its row open.
