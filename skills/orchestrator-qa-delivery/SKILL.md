---
description: "QA delivery for orchestrator-agent's Phase 5b: after the QA plan gate resolves, how the tester's plan reaches the tester (comment, file attached to the issue, or file in the repository), including the epic case and the tracker commands. Read when the QA plan gate resolves to Approve or Skip next."
---

# Orchestrator: QA delivery

Text moved unchanged out of `orchestrator-agent`, which names the point where it applies. Terms such as `epic_ref`, `feature_folder`, `qa_delivered` and `run.md` keep the meaning they have there.

**QA Delivery** — when the QA plan gate resolves to Approve or Skip next, before 4.5's fix pass and before Phase 6; never on Request changes or Stop pipeline, so nothing reaches the repository or the tracker before the human approved the plan. The agent left its deliverables in the feature folder: `_qa-file.md`, the tester's part in full, and `_qa-comment.md`, the heading, the framing line, the Core and a `{qa_pointer}` line. A plan written before v9.2.0 differs: with `delivery: comment` it has only `_qa-comment.md`, which already holds the whole extract, so post it as it is and ask nothing; with `delivery: file` its `_qa-comment.md` ends in a `Full plan (in the repository once the merge request merges): {qa_file}` line, and that whole line is the pointer line. A plan whose frontmatter says `delivery: none` has nothing for a tester, because its tester's part is empty: skip delivery without asking, post no comment, write no file, and print `📋 QA plan: nothing to verify by hand (<the clause after "nothing to verify by hand:" in the Summary's What line>).` The gate before it is unchanged, since a `## Risks` row may still need a decision there. A plan with neither file and no `delivery: none`: skip delivery and say so in one line. If a session ends between the gate and the delivery, `_tracking.md` has no delivery line for it, and Step 0b's resume shows the QA gate again before Phase 6 instead of posting text nobody approved.
0. **Choose.** Ask only when `_qa-file.md` exists, an issue reference was given and `epic_ref` is not set. Where a QA person looks for the plan differs between projects, so this is the human's decision each time and never a stored setting. If `AskUserQuestion` is available (Claude Code), call it: `question` `"How should the QA plan reach the tester?"`, `header` `"QA delivery"`, and these options, each shown only when it applies:
   - **Comment on the issue** — the whole plan as one comment; nothing is uploaded or written to the repository. `(Recommended)` when `05b-qa-plan.md`'s `delivery` is `comment`.
   - **File attached to the issue** — only when the issue is on GitLab and `glab` is installed: the plan is uploaded to the project and the comment carries the Core and the link; nothing is written to the repository. `(Recommended)` when `delivery` is `file`.
   - **File in the repository** — written under the QA directory by `documentation-agent`, the comment carries the Core and the path, and the file reaches the default branch with the merge request. `(Recommended)` when `delivery` is `file` and the attached option is not offered.

   Without `AskUserQuestion`, print the same options as a menu and wait for a typed reply. The question is skipped when there is nothing to choose: an epic run delivers its cumulative file to the repository, because neither a comment nor an attachment can gather the plans of several issues; a run with no issue reference writes the repository file when `delivery` is `file` and has nothing to post otherwise.
1. **File in the repository** (chosen, or an epic run, or no issue reference with `delivery: file`). Resolve the QA directory if the epic case did not already. The target is `qa_file` on an epic run, else `<qa-dir>/<feature_folder>.md`. Invoke @kairos:documentation-agent in **Verbatim passthrough** mode with `gate: resolved` on its own line, the content of `_qa-file.md` and that exact path, plus a `Target root:` line with the checkout's path when the change was written outside the project root (an epic worktree). On return print `📄 QA plan written to <path> — not committed.` If the agent refuses the path or fails, print where `_qa-file.md` is and the intended target, and continue. The pointer line becomes `Full plan (in the repository once the merge request merges): <path>`, with the intended target when the write failed.
1b. **File attached to the issue** (chosen; GitLab with `glab` only). Upload a copy named after the issue, so the attachment carries a name a tester recognises, and read the link out of the response:
   ```bash
   d="$(mktemp -d)" && cp ".kairos/$feature_folder/_qa-file.md" "$d/qa-plan-<issue id>.md"
   glab api --method POST "projects/:fullpath/uploads" --form "file=@$d/qa-plan-<issue id>.md"; rm -rf "$d"
   ```
   The response is JSON with `markdown`, `url` and `full_path`: use `markdown` as the link, or `[qa-plan-<issue id>.md](<url>)` when it is absent. GitLab has no separate attachment object, so the file exists for the tester only through that link, and it has to go into the comment. The pointer line becomes `Full plan (attached): <link>`. If the upload fails or the response holds no link, do not post a comment that points nowhere: print `📎 Attach <path of _qa-file.md> to <issue> by hand`, then the paste-ready comment with the pointer line `Full plan: attached to this issue as qa-plan-<issue id>.md`, and continue. The option is offered on GitLab only: no Jira CLI uploads files, and uploading to Bitbucket Issues is not supported here. Untested against a real instance: the `glab api --form` call and the relative link inside a note are read from GitLab's documentation, not run.
2. **Comment.** The body is, for **Comment on the issue**, `_qa-file.md` with its first line replaced by `## QA Test Plan`, and for every other case `_qa-comment.md` with its pointer line (`{qa_pointer}`, or the whole `…{qa_file}` line of an older plan) replaced as in step 1 or 1b. The target is the epic when `epic_ref` is set, else the issue; with no issue reference, skip this step. After `command -v` confirms the tool exists:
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
3. Set `qa_delivered: yes` in `run.md` and log the delivery in `_tracking.md`'s `## Log`: the way the human chose, the path or link, and where the comment went or that it was printed for pasting.
