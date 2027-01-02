# What's new in v10

Version 10 in short pills, newest first. Every detail is in the [changelog](/changelog).

**If you read only three:** [fewer questions](#fewer-questions), [autopilot](#autopilot), [browser checks](#kairos-does-the-browser-checks).

## 10.4

<div class="k-cards">
<div>

### QA plans as long as the change

The limit on manual checks follows the size: 3 for a small fix, 12 for the largest. [More](/qa#how-long-the-plan-is)

</div>
<div>

### One device at a time

Longer QA plans are split into sessions that never mix web and phone, with a table for the results and a full preparation list. [More](/qa#how-a-longer-plan-is-organised)

</div>
</div>

## 10.3

<div class="k-cards">
<div>

### End-to-end tests: keep or throw away

If your project has a Playwright or Cypress suite, you choose: new tests in the code, or one check in the browser. KAIROS can then turn the checks that matter into permanent tests. [More](/qa#end-to-end-tests-keep-them-or-throw-them-away)

</div>
<div>

### A chat that becomes work is a run

Start by asking questions, then ask for a change: KAIROS opens a proper run, with its gates and its log.

</div>
<div>

### Lighter browser runs

The QA agent keeps at most three tabs open and closes its own.

</div>
<div>

### A calmer secrets guard

It no longer stops harmless commands that only look like they read a secret. [More](/secrets-guard)

</div>
</div>

## 10.2

<div class="k-cards">
<div>

### Autopilot

Start a run, walk away, confirm once at the end. Nothing is committed or published on the way. [More](/autopilot)

</div>
<div>

### KAIROS does the browser checks

The QA step runs in a real browser what a browser can check. Your tester gets only the rest. [More](/qa#the-browser-run)

</div>
<div>

### QA plans people can follow

A few checks, in product words. Scripts and setup go to a developer, in a separate task. [More](/qa#three-readers-three-texts)

</div>
<div>

### Models by group

One line sets the model and effort for all the agents that do the same job. [More](/customizing#models-and-effort)

</div>
<div>

### Your documentation is read

KAIROS checks your `docs/`, and Outline if you use it, before judging how something works. [More](/skills-mcp#project-documentation-outline)

</div>
<div>

### Less loaded on every turn

Tool descriptions are loaded only when used. The first call of the test review went from 48K to 30K tokens. [More](/token-use)

</div>
</div>

## 10.1

<div class="k-cards">
<div>

### The changelog writes itself

Whoever changes the code also writes the entry, in your file's format. [More](/tests-and-changelog#changelog)

</div>
<div>

### Layered Mode only if you ask

It was slower for about the same tokens, so KAIROS no longer proposes it. [More](/layered-mode)

</div>
<div>

### Reports carry the issue name

The title of every report says which issue it belongs to.

</div>
</div>

## 10.0

<div class="k-cards">
<div>

### Fewer questions

KAIROS settles low-risk points with the answer it would have recommended. You see each one and can undo it. [More](/customizing#fewer-questions-the-autonomy-dial)

</div>
<div>

### Recommendations with a reason

The recommended answer comes first, and explains why with a fact from your issue or code.

</div>
<div>

### Vague issues get an interview

If the issue says too little, KAIROS asks a few questions before building. [More](/use-cases#a-vague-issue)

</div>
<div>

### Findings say whose problem they are

This work, extra behaviour, a gap in the issue, or something already there. [More](/agentic-loop#whose-problem-is-it)

</div>
<div>

### Bugs start from a failing test

The triage can leave a test that reproduces the bug. The fix starts from there. [More](/agents#bug-triage)

</div>
<div>

### One settings file

Everything is in `.kairos-cfg/config`, shared with the team. [More](/customizing)

</div>
<div>

### Profiles

Always skip or add the same agents? Write it once. [More](/customizing#profiles-a-standing-pipeline-shape)

</div>
<div>

### The release plan is optional

It runs only when you ask. The review gate tells you when it may be worth it. [More](/use-cases#a-release-with-a-migration)

</div>
<div>

### Known failures stop you once

A test that was already broken is reported, approved and then left alone. [More](/agentic-loop#findings-that-arrive-later)

</div>
</div>

## Upgrading from 9.x

1. **Want every question back?** Add `autonomy: ask` to `.kairos-cfg/config`. The new default, `balanced`, asks less.
2. **Move your settings.** The separate files of version 9 (`.kairos-cfg/models`, `.kairos/.models`, `.kairos-cfg/manual-qa`, `.kairos-cfg/qa-dir`) are no longer read. Copy their lines into `.kairos-cfg/config`.
3. **Very old runs do not resume.** Folders written before 8.5 must be finished with 9.10, or removed. KAIROS tells you when it finds one.
4. **Used the release plan?** It no longer starts on its own. Add `release-planner-agent` to the issue or to a profile.
5. **Installed by hand?** Copy the `skills/` folder again together with `agents/`.
