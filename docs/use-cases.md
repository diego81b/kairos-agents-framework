# Use cases

Eight made-up issues, and what could happen with each one. They all belong to the same invented product: a small web app where the members of a gym book their classes.

The names, files and findings are made up. The questions are shortened, but they are the kind KAIROS asks, and so are the answers you can give. A real run depends on your code, so yours will differ.

| The issue | What it shows |
|---|---|
| [A cancelled booking keeps its place](#a-small-bug) | a small bug, from report to fix |
| [Removed members still appear in classes](#a-bug-that-hides-a-decision) | a bug nobody can fix without a decision |
| [Reminders arrive an hour late](#a-bug-that-is-no-longer-there) | a report that turns out to be out of date |
| [Book the same class every week](#a-normal-feature) | a feature, with questions and a serious finding |
| [Improve the export](#a-vague-issue) | an issue that says too little |
| [Online payments](#an-issue-that-is-too-big) | an issue too large for one run |
| [Teacher's name in the email](#a-run-you-leave-alone) | autopilot |
| [A pull request from a colleague](#code-somebody-else-wrote) | a review, with no code written |

To start any of them, open KAIROS with `claude --agent kairos:orchestrator-agent` and type the request. Looking for a migration, a changelog entry or a dependency check? Go to [Things you start yourself](#things-you-start-yourself).

## A small bug

<div class="k-issue">

**#51 Cancelling a booking does not free the place**

A member cancels, the booking disappears from their list, but the class still shows as full. It should show one free place.

</div>

You type `#51`.

<div class="k-talk">

**KAIROS** This reads as a bug report. Run the bug triage first?

> **You** Run triage first

**KAIROS** Reproduced. The place is given back only when the gym cancels: the member's own button follows another path, in `cancelBooking`, which never updates the count. The fix is contained. Size S, two files. Start?

> **You** Start

**KAIROS** Fixed, with a test that fails without the fix. Code review and test review found nothing to settle.

</div>

**You end up with** a two-file diff, a regression test and a changelog entry. You answered a few short questions, and no requirements or design were written because the change did not need them.

::: tip Want the failing test written first?
On small fixes KAIROS writes the code first. To reverse the order, put this in the issue or paste it at the Start Gate:

```markdown
## KAIROS Pipeline

Effort: simple_fix
Add: implementer-tdd-agent
```
:::

## A bug that hides a decision

<div class="k-issue">

**#63 Removed members still appear in the class list**

We removed a member last week. The teacher still sees them in Thursday's class.

</div>

It looks like a one-line fix. The triage thinks so too, but the impact assessment finds that bookings are also read by the attendance report.

<div class="k-talk">

**KAIROS** The triage suggests a quick fix, the measure says size M: the change touches stored bookings and the attendance report. The larger one wins, so a design step is added. Start?

> **You** Start

**KAIROS** The issue does not say what should happen to the bookings of a removed member.
1. Cancel the future ones and keep the past ones (Recommended). Why this one: the attendance report counts past bookings, and deleting them would change last month's numbers.
2. Delete them all.
3. Keep them all and hide the name.

> **You** The first. And the free place goes to the waiting list.

**KAIROS** The waiting list was not in the issue. I add it as a criterion and do the design again.

</div>

**You end up with** the fix, and a line in the decision log that says why past bookings stay. Without the question, the quick fix could have deleted them and changed a report nobody was looking at.

## A bug that is no longer there

<div class="k-issue">

**#77 Reminder emails arrive an hour late**

Reported in October by three members. Reminders should arrive two hours before the class, they arrive one hour before.

</div>

<div class="k-talk">

**KAIROS** I could not reproduce it. Since the report, the reminder job was changed to use the gym's time zone, and with the code of October the error does appear. Current code sends the email at the right time. Recommendation: not a defect. To settle it, check the time of one reminder sent this week.

> **You** Approve

**KAIROS** There is nothing to build. The run stops here.

</div>

**You end up with** no code change, and a reason with the commit that fixed it, ready to paste in the issue.

## A normal feature

<div class="k-issue">

**#42 Book the same class every week**

Members want to book "Yoga, Tuesday 18:00" once and keep the place for the next weeks, up to eight.

</div>

KAIROS measures size L: a new table, two endpoints and the booking page. The path has requirements, design, code and review. You start it.

**The requirements raise a question**

<div class="k-talk">

**KAIROS** What happens when one of the eight weeks is already full?
1. Book the others and say which one was skipped (Recommended). Why this one: the booking page already handles single refusals, and refusing all eight would make the option useless for popular classes.
2. Refuse the whole request.
3. Put the member on the waiting list for that week.

> **You** The first

</div>

Then the gate sums up the step in five lines:

```
What:                  Requirements for weekly bookings: 6 criteria, 2 constraints
Decision:              full weeks are skipped and listed, the others are booked
Needs your attention:  nothing
Open:                  nothing
Next:                  architect-agent
```

**The review finds something serious**

The code works and its tests pass. Then the code reviewer, which did not write it, reads how places are counted.

<div class="k-talk">

**KAIROS** Two members who book the last place at the same moment can both get it: the free places are read first and written later, in `weeklyBooking`. Proposed fix: check and write in the same database transaction, with a test that books twice at once.

> **You** Fix it in this run

**KAIROS** A second finding: a member can have only one weekly booking for each class. The issue does not mention this limit.

> **You** Accept, it is what we want

</div>

Everything you chose goes in one fix pass, then only the reviewers it concerns check again.

**You end up with** the feature, its tests, a changelog entry and the updated API documentation. The double booking never reached production, and the limit of one is a decision with your name on it, not a surprise.

**If people test by hand in your project**, KAIROS also writes a short plan for them, after running in a browser the checks a browser can do. What is left reads like this:

```
1. A full week is skipped, the others are booked
   Start from: a member, signed in, on the booking page of your phone
   1. Open Yoga, Tuesday 18:00, and press "Every week".
   2. Choose 8 weeks.
   3. Press "Confirm".
      ✅ You should see: 7 bookings, and a message that names the week that was full.
```

More in [QA and browser checks](/qa).

## A vague issue

<div class="k-issue">

**#58 Improve the export**

The export should be better.

</div>

<div class="k-talk">

**KAIROS** This issue is thin: it gives no expected result and names no screen. Interview first?

> **You** Interview first

**KAIROS** There are two exports, the class list for teachers and the monthly report for the office. Which one?

> **You** The monthly report

**KAIROS** What is missing from it today? The file has name, class and date, but not whether the member came.

> **You** That, and Excel opens the accents wrong

</div>

The answers become a short agreement, which the rest of the run has to respect:

```
Goal:          the office can see who attended, in a file Excel opens correctly
In scope:      an "attended" column · accents readable in Excel
Out of scope:  the class list for teachers · new file formats
```

**You end up with** a small, clear change instead of a guess. If the work later drifts towards the teachers' list, KAIROS stops and asks.

## An issue that is too big

<div class="k-issue">

**#90 Online payments**

Members pay for classes and subscriptions by card. Refunds when a class is cancelled. The office sees all payments.

</div>

<div class="k-talk">

**KAIROS** Size XL: more than 10 files, a new external service and a new area for the office. Split it into smaller issues, or run it whole?

> **You** Split it

</div>

KAIROS writes requirements and design for the whole, and no code. It ends with the text of three issues, ready to paste in your tracker:

1. Pay for a single class by card
2. Refund a cancelled class (after 1)
3. Payments page for the office (after 1)

**You end up with** issues you create yourself, each with its criteria and design notes. Each one becomes its own run and starts from the analysis already done. A colleague on another computer starts from the text of the issue.

::: tip The same works for issues of any size
Type `make ready #42` to get requirements and design without code, or `write the issues for #42` to end with issue text. Later, run the issue again and choose **Run the remaining areas**.
:::

## A run you leave alone

<div class="k-issue">

**#70 Show the teacher's name in the confirmation email**

Members ask who is teaching. Add the teacher's name under the class name.

</div>

You commit your own work first, type `#70, autopilot` and go to a meeting. When you are back:

```
🛬 Autopilot finished: Clean
Decided for you (2):   long names wrap to a second line · the plain-text email is updated too
Uncertain (1):         a class with no teacher yet shows no line. The issue does not say
Not written:           size label
Changed, not committed: 2 files, 1 test, changelog
```

<div class="k-talk">

**KAIROS** Confirm the run, or go through the uncertain point first (Recommended)?

> **You** Go through it. Write "Teacher to be confirmed" instead

**KAIROS** Changed, tested and reviewed again. Confirm the run?

> **You** Confirm

</div>

**You end up with** the change, and one assumption corrected before anyone saw it. See [Autopilot](/autopilot) for what still stops it.

## Code somebody else wrote

<div class="k-issue">

**#80 Cancel a booking from the email link**

A colleague has written the code, on a branch. You want a second opinion before the merge.

</div>

You switch to the branch and type `wrap up #80`. KAIROS reads the difference from the default branch and proposes a review only.

<div class="k-talk">

**KAIROS** 5 files changed, 1 of them a test. The code review will run. Start?

> **You** add security-reviewer-agent

**KAIROS** Added. Start?

> **You** Start

**KAIROS** High: the link holds only the booking number. Anyone who changes the number in the address cancels somebody else's booking. Proposed fix: a signed link that expires.

</div>

**You end up with** findings that name the file, the line and the way to exploit them, to take back to your colleague. This run writes no code.

## Things you start yourself

KAIROS never starts what follows on its own. The complete list is in [What you start yourself](/on-demand).

### A project KAIROS has never seen

`context-extractor-agent` reads the whole project once and writes down its stack, patterns and conventions, so the other agents do not each have to find them.

```bash
claude --agent kairos:context-extractor-agent
```

```
Scan this project for issue #42: <paste the issue>
```

Then start the orchestrator on the same issue: it finds the file and uses it. It pays off on a large or unusual project, not on every issue.

### A release with a migration

Ask for a release plan when someone must carry out steps by hand, or when a migration needs a way back.

```
#42 move orders to the new table, add release-planner-agent
```

Or put `Add: release-planner-agent` in the issue. If you forget, the review gate points out the file that suggests a plan and the line to add.

**You end up with** the steps, the rollback and what to watch after the release. KAIROS does not run them.

### A changelog entry, without a run

Inside a run the entry is written with the code. For a change you made yourself, in any Claude Code session:

```
/kairos:changelog
```

It reads your diff, follows the format of your file and shows you the entry.

### A second look at your own work

Some of the checklists the agents use work on their own, in any Claude Code session:

```
/kairos:migration-safety look at the migration in this branch
/kairos:threat-model check the design in docs/sharing.md
```

You get advice, with no gates and no files. See [the ones worth calling by hand](/on-demand#checklists-you-can-call-by-hand).

### Learn from finished features

<Flow label="From finished work to improvements" :steps="[
  'you | After a feature | Run retrospective-agent: 3 to 8 lessons.',
  'you | Every few features | Run improvement-advisor-agent: what keeps coming back.',
  'you | Choose | It only proposes. Nothing changes by itself.'
]" />

```bash
claude --agent kairos:retrospective-agent
claude --agent kairos:improvement-advisor-agent
```

Run the retrospective before you delete the reports of the feature: it reads them.

### Check dependencies every few months

```bash
claude --agent kairos:dependency-audit-agent
```

It lists known vulnerabilities, old versions, licence conflicts, unused packages and the areas with the most debt, by priority, in `.kairos/_tech-debt.md`. It upgrades nothing. Each row can become an issue for a normal run.

### See status and token use

| You want | Type |
|---|---|
| every issue on one page: status, tokens, open points | `/kairos:dashboard` |
| the model and tokens of each agent in a run | `/kairos:usage --feature <folder>` |
| one report as a readable page | `/kairos:view 04-review.md` |
| fewer tokens from now on | `/kairos:setup`, then **Economy** |
