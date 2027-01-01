# FAQ

## Getting started

### Do I have to learn all the agents?

No. You start the orchestrator and say what you want. It picks the agents and shows you the list before starting. See [Quick start](/quick-start).

### Which tool do I need?

Claude Code gives the full experience. Cursor, VS Code, JetBrains, Codex CLI, OpenCode and Kimi Code also work, with fewer features. See [Setup by tool](/setup/).

### Does it work on existing code?

Yes. It reads your code before proposing anything. For a large or unusual project, run a [project scan](/use-cases#a-project-kairos-has-never-seen) first.

### Do I need an issue?

No. Describe the change in your own words. Without an issue there is no size label, no saved pipeline and no QA comment.

## During a run

### Does a small fix go through everything?

No. It gets measured, built and reviewed. Requirements, design and the plan gate are for larger changes. See [the three paths](/how-it-works#the-path-depends-on-the-size).

### It asks too much. Or too little.

Use [the autonomy dial](/customizing#fewer-questions-the-autonomy-dial): `trust` asks less, `ask` asks everything. For one run, type `ask all` or `autopilot`.

### It feels slower than asking Claude directly

It does more: it measures, reviews and checks. To save time without losing the checks:

- keep fixes on the short path, with `Effort: simple_fix` in the issue
- limit the run to [the areas you need](/setup/templates#areas)
- use [autopilot](/autopilot) when you cannot sit with it

### Can I run only part of it?

Yes. Type `analyse #42` for the analysis, `quick fix` for code and review, `wrap up` for a review only. See [Areas](/setup/templates#areas).

### Can I stop and continue tomorrow?

Yes. Name the same issue in a new session. It resumes where it was.

### I build a large issue in steps. One folder each?

One folder for the issue. When you come back, choose **Start a new run**: the earlier reports are archived, and decisions and constraints stay. Criteria planned for later show as `later`, not as missing.

## Results

### Where does everything go?

The code in your working tree, the reports in `.kairos/<issue>/`. See [Files of a run](/run-files).

### Does it commit, push or deploy?

No. You review the changes and commit them. It can write a release plan if you ask, and does not run it.

### Can it create issues?

It writes the text and you paste it. Type `write the issues for #42`. The one exception is the preparation task for a tester, after you approve it. See [Where the plan goes](/qa#where-the-plan-goes).

### Is the result ready for production?

Treat it as a strong draft. The reviews catch a lot, and your review is still needed. See [Quality](/metrics).

## Cost and teams

### What does a run cost?

It depends on the size. `/kairos:usage` shows the tokens of a run, and the [dashboard](/dashboard) shows what each size usually takes in your projects. To spend less, see [Keeping token use down](/token-use).

### Is Layered Mode worth it?

Usually not. It was slower, for about the same tokens. See [Layered Mode](/layered-mode).

### How do we share it in a team?

Commit `.kairos-cfg/config`, so everyone has the same [settings](/customizing). Pipeline choices can be saved [in the issue](/setup/templates#in-the-issue). Reports stay on each computer, unless you post them on the issue.

### Can I change how an agent works?

Many things are [settings](/customizing). For the rest you need your own copy of the agents. See [Changing what an agent does](/customizing#changing-what-an-agent-does).

### Does it read my passwords?

Its agents are told never to, and in Claude Code a guard blocks the usual ways of doing it. See [Secrets](/secrets-guard).
