---
description: "QA delivery for orchestrator-agent's Phase 5b: after the QA plan gate resolves, how the developer's preparation is published (section of the issue or linked task) and how the tester's plan reaches the tester (comment, file attached to the issue, or file in the repository), including the epic case and the tracker commands. Read before the QA plan gate is presented, when it resolves to Approve or Skip next, and at Step 10 when `qa_delivered` is `waiting`."
---

# Orchestrator: QA delivery

`orchestrator-agent` names the point where this applies. Terms such as `epic_ref`, `feature_folder`, `qa_delivered` and `run.md` keep the meaning they have there.

**Before the gate** — nothing reaches the tracker or the repository without a yes, and the place is asked only when the project has not named it.

G1. Read `qa-prep` (when `_qa-prep.md` exists) and `qa-delivery`, each from the project `.kairos-cfg/config`, then from its `.kairos/` file (**Settings files**). `ask`, allowed in `config` only, counts as not named. `qa-delivery` is `comment`, `attachment` or `repository`. An epic run is always `repository`. With `delivery: none` or no issue reference there is nothing to name for the tracker.
G1b. **One file for both.** When `_qa-full.md` exists and the plan goes into the repository (`qa-delivery: repository`, or no issue reference with `delivery: file`), the preparation travels inside the plan, unless `qa-prep` names a place and there is an issue to publish it on. Then skip P1 to P5: publish nothing apart, hold nothing, and say in **Approve** `Writes the plan, with the developer's preparation in it, to <path>.`
G2. Print `_qa-prep.md` in full above the gate when it exists. If it holds a password, key, token or connection string, stop, say so without repeating it, and have the agent rewrite that task.
G3. The description of **Approve** (and of **Skip next**) ends with what it will write and where: `Writes the QA preparation as a section of #42, then, once it is ready, posts the plan there as a comment.` For a place no setting names it says `asks you where first`. That yes is the confirmation: a named place is not asked again. `approve, write nothing`, typed, approves the plan and skips both writes; the texts stay in `.kairos/`, and the log says so.
G4. A named place this run cannot use (`attachment` without GitLab or `glab`) is reported in one line and counts as not named.

**QA preparation** — before the plan travels, and only when the agent left `_qa-prep.md`: what a developer must do (SQL, a script, a configuration, a deploy) before the tester can start. It never reaches the tester, except inside a plan that goes into the repository (G1b). Its place is the tracker, where whoever does it will see it. When no setting names the plan's place, ask step 0 before P1: **File in the repository** with `_qa-full.md` there and no place named by `qa-prep` is the G1b case. Never on Request changes or Stop pipeline.

P1. **The place** is the one G1 found: go to P3. With no issue reference, publish nothing: the text just printed is the delivery; go to P4.

P2. **Ask where**, only when no setting names it. `question` `"<n> things must be prepared before QA can start. Where should they go?"` (add `The answer is kept for this project.` unless `config` says `ask`), `header` `"QA setup"`, options:
   - **Section in the issue** — a "QA preparation" checklist inside the issue; fits when the developer of the change prepares it. On Jira the description says it goes in as a comment, because the Jira CLI returns the description rendered and writing it back would reformat it.
   - **Linked task** — a separate issue linked to this one, with its own assignee and state; fits when someone else prepares it, or when this issue closes at merge.
   - **Do not publish** — the text stays in `.kairos/` and you pass it on yourself.

   `(Recommended)`, first: **Section in the issue**, or **Linked task** when a task's **How** names a deploy or a database outside the developer's machine. Unless `config` says `ask`, write `section` or `task` into `.kairos/.qa-prep` after the answer; **Do not publish** is never stored.

P3. **Publish**, after `command -v` confirms the tool. Both texts are in the issue's language and built from `_qa-prep.md` as it stands, each `### P1. <title>` line turned into `- [ ] **P1. <title>**` and its bullets indented by two spaces under it.
   - **Section.** The block is `<!-- kairos:qa-prep -->`, `## QA preparation` (`## Preparazione per il QA`), the checklist, `<!-- /kairos:qa-prep -->`. Read the description again now (Step 0d's read, `--jq .description` on GitLab), replace the block between those two comments or append it after a blank line, touch nothing else, and keep the tick of a line that has not changed. Write it to `.kairos/$feature_folder/_issue-description.md`, send it with the Issue Write-back's commands ([`orchestrator-writeback`](../orchestrator-writeback/SKILL.md), **On Add to the issue**, step 3), then delete that file. Never send a description that was not read back successfully. Jira: post the block as a comment instead, as in step 2 below.
   - **Task.** Title `QA preparation: <issue title>` in the issue's language; the body opens with `For <issue ref>. Do this before QA starts.`, then the checklist. Write it to `.kairos/$feature_folder/_qa-task.md` and create it once:
     ```bash
     # GitLab: --linked-issues takes the issue's number
     glab issue create --title "<title>" --description-file ".kairos/$feature_folder/_qa-task.md" --linked-issues <id> --yes

     # Jira: create, read the key it prints, then link
     jira issue create -tTask -s "<title>" -b "$(cat ".kairos/$feature_folder/_qa-task.md")" --no-input
     jira issue link <new key> PROJ-42 Relates

     # Bitbucket has no links: the reference in the body is the link
     jq -Rs --arg t "<title>" '{title:$t,kind:"task",content:{raw:.}}' ".kairos/$feature_folder/_qa-task.md" | \
       curl -X POST "https://api.bitbucket.org/2.0/repositories/{workspace}/{repo}/issues" \
         -u "${BITBUCKET_USER}:${BITBUCKET_TOKEN}" -H "Content-Type: application/json" -d @-
     ```
     This is the only issue KAIROS ever creates, and only after the gate or P2 named it. A task already logged for this run is updated by hand, never created twice. When the link fails and the task exists, say so and go on.
   - **Any failure** or a missing CLI: print the text with `Paste this into <issue>:` or `Create a task linked to <issue> with this text:`, and continue. Log `<date> | qa preparation | <section, task <ref>, comment, printed>` in `_tracking.md`'s `## Log`. The Jira and Bitbucket commands are read from documentation, not run.

P4. **Is it ready?** Ask once: `question` `"Is the QA preparation done? <the P titles, in a few words>"`, `header` `"QA ready"`:
   - **Not yet** `(Recommended)` when it was published just now — the run goes on and asks again before it ends; the plan is not sent.
   - **Ready, send the plan** — when a task has a **Tell the tester** value, ask for those values in the next message, one free answer per value.

   **Ready:** replace each `{P1a}` token in `_qa-file.md` and `_qa-comment.md` with the value the person gave, then go to step 0. A value that looks like a password goes in no file: write `(ask <who prepared it>)` in the plan's language. **Not yet:** set `qa_delivered: waiting` in `run.md`, log it, and skip the delivery.

P5. **The second time**, from Step 10 when `run.md` says `qa_delivered: waiting`, or whenever the person says it is ready. The same question with a third option, now the recommended one: **Send it, telling the tester to wait** — each token becomes `(see <the task or the issue>)`, and the first line under "Before you start" is `Wait: start when <the task is closed | the QA preparation boxes in the issue are ticked>.`, in the plan's language. It is not offered when nothing was published. **Not yet** then keeps `waiting`, completes the run and prints `📋 QA plan not sent: .kairos/<feature_folder>/_qa-file.md. Say "send the QA plan" when the preparation is done.` That sentence, in a later session too, reopens P4 for this folder and starts no new run.

**QA Delivery** — once the preparation is settled (no `_qa-prep.md`, the G1b case, or P4 or P5 said to send). When the QA plan gate resolves to Approve or Skip next, before 4.5's fix pass and before Phase 6; never on Request changes or Stop pipeline, so nothing reaches the repository or the tracker before the human approved the plan. The agent left its deliverables in the feature folder: `_qa-file.md`, the tester's plan in full, and `_qa-comment.md`, its title, what changed and a `{qa_pointer}` line. No `{P1a}` token may be left in either when it travels. A plan whose frontmatter says `delivery: none` has nothing for a tester, because its tester's part is empty: skip delivery without asking, post no comment, write no file, and print `📋 QA plan: nothing to verify by hand (<the clause after "nothing to verify by hand:" in the Summary's What line>).` The gate before it is unchanged, since a `## Risks` row may still need a decision there. A plan with neither file and no `delivery: none`: skip delivery and say so in one line. If a session ends between the gate and the delivery, `_tracking.md` has no delivery line for it, and Step 0b's resume shows the QA gate again before Phase 6 instead of posting text nobody approved.
0. **Choose.** Ask only when `_qa-file.md` exists, an issue reference was given and `epic_ref` is not set. Where a QA person looks for the plan differs between projects, so the project names it once: when `qa-delivery` is set, use that way and ask nothing. Otherwise ask, adding `The answer is kept for this project.` unless `config` says `ask`, and write `comment`, `attachment` or `repository` into `.kairos/.qa-delivery` after the answer. If `AskUserQuestion` is available (Claude Code), call it: `question` `"How should the QA plan reach the tester?"`, `header` `"QA delivery"`, and these options, each shown only when it applies:
   - **Comment on the issue** — the whole plan as one comment (when `delivery` is `file`, say how many checks it holds and that a file is easier to follow); nothing is uploaded or written to the repository. `(Recommended)` when `05b-qa-plan.md`'s `delivery` is `comment`.
   - **File attached to the issue** — only when the issue is on GitLab and `glab` is installed: the plan is uploaded to the project and the comment says what changed and carries the link; nothing is written to the repository. `(Recommended)` when `delivery` is `file`.
   - **File in the repository** — written under the QA directory by `documentation-agent`, the comment says what changed and carries the path, and the file reaches the default branch with the merge request. `(Recommended)` when `delivery` is `file` and the attached option is not offered.
   - **Do not send it** — nothing is written; the plan stays in `.kairos/` and you pass it on yourself. Never stored.

   Without `AskUserQuestion`, print the same options as a menu and wait for a typed reply. The question is skipped when there is nothing to choose: an epic run delivers its cumulative file to the repository, because neither a comment nor an attachment can gather the plans of several issues; a run with no issue reference writes the repository file when `delivery` is `file` and has nothing to post otherwise.
1. **File in the repository** (chosen, or an epic run, or no issue reference with `delivery: file`). Resolve the QA directory if the epic case did not already. The target is `qa_file` on an epic run, else `<qa-dir>/<feature_folder>.md`. Invoke @kairos:documentation-agent in **Verbatim passthrough** mode with `gate: resolved` on its own line, the content of `_qa-file.md` (of `_qa-full.md` in the G1b case) and that exact path, plus a `Target root:` line with the checkout's path when the change was written outside the project root (an epic worktree). On return print `📄 QA plan written to <path> — not committed.` If the agent refuses the path or fails, print where `_qa-file.md` is and the intended target, and continue. The pointer line becomes `Full plan (in the repository once the merge request merges): <path>`, with the intended target when the write failed.
1b. **File attached to the issue** (chosen; GitLab with `glab` only). Upload a copy named after the issue, so the attachment carries a name a tester recognises, and read the link out of the response:
   ```bash
   d="$(mktemp -d)" && cp ".kairos/$feature_folder/_qa-file.md" "$d/qa-plan-<issue id>.md"
   glab api --method POST "projects/:fullpath/uploads" --form "file=@$d/qa-plan-<issue id>.md"; rm -rf "$d"
   ```
   The response is JSON with `markdown`, `url` and `full_path`: use `markdown` as the link, or `[qa-plan-<issue id>.md](<url>)` when it is absent. GitLab has no separate attachment object, so the file exists for the tester only through that link, and it has to go into the comment. The pointer line becomes `Full plan (attached): <link>`. If the upload fails or the response holds no link, do not post a comment that points nowhere: print `📎 Attach <path of _qa-file.md> to <issue> by hand`, then the paste-ready comment with the pointer line `Full plan: attached to this issue as qa-plan-<issue id>.md`, and continue. The option is offered on GitLab only: no Jira CLI uploads files, and uploading to Bitbucket Issues is not supported here. Untested against a real instance: the `glab api --form` call and the relative link inside a note are read from GitLab's documentation, not run.
2. **Comment.** The body is, for **Comment on the issue**, `_qa-file.md` as it is, and for every other case `_qa-comment.md` with its `{qa_pointer}` line replaced as in step 1 or 1b. The target is the epic when `epic_ref` is set, else the issue; with no issue reference, skip this step. After `command -v` confirms the tool exists:
   ```bash
   # Jira, issue or epic
   jira issue comment add PROJ-42 "$(cat ".kairos/$feature_folder/_qa-comment.md")"

   # GitLab, issue
   glab issue note <id> --message "$(cat ".kairos/$feature_folder/_qa-comment.md")"

   # GitLab, epic — the notes endpoint takes the epic's `id`, not its `iid`
   glab api --method POST "groups/<group_id>/epics/<epic id>/notes" --field "body=@.kairos/$feature_folder/_qa-comment.md"

   # Bitbucket
   jq -Rs '{content:{raw:.}}' ".kairos/$feature_folder/_qa-comment.md" | \
     curl -X POST "https://api.bitbucket.org/2.0/repositories/{workspace}/{repo}/issues/<id>/comments" \
       -u "${BITBUCKET_USER}:${BITBUCKET_TOKEN}" -H "Content-Type: application/json" -d @-
   ```
   GitLab deprecated its epic notes API in favour of work items, so that call can fail on a newer instance; an `Epic:` line on GitLab carries no `id` or `group_id` at all. Any failure, a missing CLI or a missing `jq` prints the ready-to-paste block from the `issue-tracker-comment` skill's fallback, addressed to the epic or the issue, and the run continues. Delivery never blocks a run.
3. Set `qa_delivered: yes` in `run.md` and log the delivery in `_tracking.md`'s `## Log`: the way used, the path or link, and where the comment went or that it was printed for pasting.
