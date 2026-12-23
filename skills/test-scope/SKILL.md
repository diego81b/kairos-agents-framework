---
description: How much of the test suite to run at each stop (test files or the tests related to the change; the whole suite only on a trigger), how a targeted run reports coverage, and how to write tests that are cheap to run. Shared by both implementers, the test verifier and the Layered Mode lead.
---

# Test Scope

Shared reference for `implementer-tdd-agent`, `implementer-coder-agent`, `test-verifier-agent` and `implementer-lead-agent`.

A whole suite mostly re-tests code this change did not touch, and the answer it gives about that code is not a question this run asked. Run at every stop it is the largest cost of a run: a project with a 25 minute suite waited for it three to five times. KAIROS checks the change: the tests that exercise the files the run wrote, and nothing wider unless a trigger in section 2 says so. Pick the cheapest rung that can still catch what you are checking, and say which one you picked.

## 1. The rungs

1. **Files**: only the test files this change adds or touches (the runner's path or name filter).
2. **Related**: the files above plus the tests that exercise the production files the change touched. Resolve them as in section 3.
3. **Full**: the whole suite. Only on a trigger of section 2, never because a stage is the last one.

**The change set** is every file the run wrote, `Kind: docs` rows aside: the `## Files Written` rows of all passes in `03-implementation.md` (before that, the plan's file table), and in a standalone run `git diff` against `base_commit` from `run.md` or, without one, the working-tree diff plus untracked files. A rung that says *over the change set* is resolved over these files; one that says *over the files the pass wrote* is resolved over the rows of that pass only.

## 2. Who runs what

Every agent runs the files or the related rung. Nobody owns a full run unless a trigger below buys one.

| Agent | Runs |
|-------|------|
| `implementer-tdd-agent` | an earlier planned wave: files. The last planned wave (`wave` equals `total_waves`; a plan with one wave has one): related, over the change set. Any other pass (a review loop iteration, a fix pass after the gate, a re-run after Request changes): related, over the files that pass wrote |
| `implementer-coder-agent` | related, over the files it wrote (files, when it adds only tests) |
| Test Verifier | its first run when it has no run to reuse (the coder path, or a TDD run without a clean related pass over the change set) and any run with `final_pass: true`: related, over the change set. Every other recheck: related, over the files the latest pass wrote |
| Layered Mode lead | the `close` of the last planned wave of the first pass: related, over the change set. Every other `verify` and `close`: related, over the files written since its last run. That covers `verify` of the first pass, an earlier wave's `close`, a fix round, a review loop iteration and a post-gate fix pass |

`code-reviewer-agent` runs no tests, as before.

**The full suite runs only when** any of these holds:
- the change touches a file no test imports directly: a manifest or lockfile, a build or test configuration (`tsconfig`, `jest.config.*`, `vitest.config.*`, `pytest.ini`, `conftest.py`, `go.mod`), a shared test helper, fixture or setup file, a migration or a schema file;
- `test-changed` is `off` (section 4);
- the person, an acceptance criterion or a constraint row asks for the full suite by name.

**A trigger buys one full run, not one per stage.** The last planned wave of the first pass runs it (a one-wave or coder pass included; in Layered Mode, the lead's `close` of that wave). Earlier waves, fix passes, loop iterations and rechecks stay on files or related while the same trigger still holds, and a verifier that has that run reuses it. Two cases buy one more: a later pass that itself changes a trigger file, and a `final_pass: true` run after the code changed, when a criterion or a constraint row names the suite. `test-changed: off` is the exception: every stop runs the full suite. When code changed after the last full run, the verifier's row for a criterion that names the suite says so.

When you cannot tell which rung applies, take the narrower one you can justify by name (a changed file and the test that imports it), write in the report what it may miss, and never widen to the full suite to hide the doubt. What the full suite adds, a regression in code the change never touched, is the project's CI to catch: KAIROS reports the related tests as the last run, and says so.

## 3. Resolving the related rung

Take the first that works:

1. The project's `test-changed` command (section 4), with `{files}` replaced by the changed files, production and test, separated by spaces.
2. The runner's own selection. These come from the runners' documentation and were not run while writing this skill: confirm the first one that matters to you with `--help` before relying on it.

| Runner | Related run |
|--------|-------------|
| Jest | `npx jest --findRelatedTests <files>` |
| Vitest | `npx vitest related <files> --run` |
| pytest | no built-in selection: run the test modules that import or name the changed modules (search for the module name in the test folders) |
| Go | `go test <the packages that contain the changed files>`, plus the packages that import them when an exported identifier changed |
| .NET and others | the touched test files plus the test classes whose name or imports match the changed types |

3. A search of the test folders for the changed module's name, import path or exported names.

A related run that finds **no** test for a changed production file is a result: no test reaches that file. Report it. Never write it as a pass and never widen to the full suite just to hide it.

## 4. The `test-changed` setting

One line in the project's `.kairos-cfg/config`:

```
test-changed: npm test -- --findRelatedTests {files}
```

The value is the project's own command for running the tests related to some files, with `{files}` standing for them, or the word `off`, which makes every stop run the full suite.

Read only the project file, never the home folder, and never ask for it:

```bash
grep -i '^test-changed:' .kairos-cfg/config 2>/dev/null | head -n 1 | sed 's/^[^:]*:[[:space:]]*//; s/[[:space:]]*$//' | tr -d '\r'
```

An empty result means section 3 decides. A value without `{files}` that is not `off` is unusable: say so in one line and fall back to section 3. The orchestrator ignores this key, so you are the reader.

## 5. Coverage on a targeted run

A run with coverage writes its output to a folder outside the repository, made in the same command (`D=$(mktemp -d)`, then the runner's own output option), so no `coverage/`, `.coverage` or results folder lands in the project.

A related run reaches part of the code, so its numbers describe that part. Measure coverage on the run itself, restricted to the changed production files when the runner can do it (Jest `--collectCoverageFrom` per changed file, pytest `--cov=<module>`, Go `-coverpkg`), and write the numbers as `over: changed files`. Never present them as project-wide. A declared coverage target is judged over the changed files, and no project-wide number exists unless a trigger of section 2 made a full run. A runner that cannot restrict coverage reports `coverage: not measured (runner cannot restrict it)`; never run the full suite to get a number.

- `implementer-tdd-agent`: an earlier planned wave reports no coverage of its own; the last planned wave and any other pass report it over the changed files. `implementer-coder-agent` reports none.
- `implementer-lead-agent`: the `close` that runs the related tests over the change set writes `coverage` over the changed files into `03-implementation.md`; a `verify` or an earlier wave's `close` leaves `coverage` out of `tests:` and judges no target. A `close` after a fix round recomputes it over the files the fix wrote and carries the rest over from the earlier `close`, saying so.
- Test Verifier: when it re-executes, it measures its own run as above and sets `execution.scope: targeted` (`full` only when a trigger forced it). When it reuses the implementer's run, it copies `coverage_summary` from `03-implementation.md`. A recheck over a fix pass carries the earlier `coverage_summary` forward for the files the fix did not touch and replaces it for those it did, with one line in `## Test Execution` naming the source.

## 6. Say what you ran

One line in the report, in the section that already lists the run: `scope: related (change set, 9 files, jest --findRelatedTests)`, `scope: files (2 test files)`, `scope: full (jest.config.ts changed)`. A reader must be able to tell a narrow run from a full one without opening the log.

## 7. Tests that are cheap to run

Most of a long suite is not the number of tests but how each is written. When you write or change a test:

- **Lowest level that can see the outcome.** A rule about a calculation is a unit test, not a test that starts the application. Use integration only for what crosses a boundary, end-to-end only for what nothing below it can see.
- **Expensive setup once.** Build the application, the database schema or a large fixture once per file or per suite and reset state between tests; never once per test.
- **No real waiting.** No sleep, no real timer, no real network or third-party call. Fake the clock, fake the call, or inject the dependency.
- **Parameterize, do not copy.** One test over a table of inputs, not a copy per input. The same behaviour across N methods or entities is one parametrized test with N cases, or N new cases of an existing parametrized test that already covers the same path.
- **One behaviour at one level.** The same rule asserted in a unit test, an API test and a UI test costs three runs and protects once.
- **Independent and order-free.** A test that needs another to run first cannot be run alone, and the narrow rungs above depend on running one test alone.

## 8. Is the environment ready to run them

Before a run that needs something outside the code (a database, a service, a container, a port), probe that one thing with the cheapest command that can fail the same way, and run the tests only when it passes. A database the test configuration points at and nothing answers on is not a test result: a full run against it produced 522 failures in 13 minutes in a real run, all one connection error. Name what you probed and what it said. If the probe fails, do not run the suite and do not narrow the run to dodge it: report the missing piece and let a person fix it (`implementer-lead-agent` writes it as a `## Needs Human` row opening with `Environment:`; any other agent says it in its report's notes). Probe once per stage, not per command, and never probe by starting the missing thing yourself.

## 9. A run that may take longer than three minutes

The host moves a foreground command to the background once it has run 180 seconds, and a `timeout` above 180000 ms does not stop that: the call returns `moved to the background` while the run goes on, and `Monitor`, the tool the host suggests for waiting, is not among your tools. So a test, build or restore that can pass three minutes starts with `run_in_background: true` and its output redirected to a file, and you read it with short foreground polls, `sleep 60; tail -n 5 <file>`, until the process has exited and the file holds the result line. Never sleep longer than that: a three-minute sleep sits on long after the run has ended. Never use `Monitor`, never poll in a loop that can itself pass 180 seconds, and never report with the run still going.

A command the host moved to the background on its own is the same case when it is a finite run (a test suite, a build): poll its output file the same way. It is hung, not working, when it is a watch mode or a server, or when two polls a minute apart show no new output: stop waiting, redo the step with the right tool and name the command in the report. A run that is still going when you must report is also named there.
