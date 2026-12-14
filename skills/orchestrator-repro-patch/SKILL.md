---
name: orchestrator-repro-patch
description: "Triage test patch for orchestrator-agent: what the orchestrator does when bug-triage-agent returns with repro_patch pending (the Keep or Discard question, the revert, what the later agents are told, the Writer check and Start Gate exceptions). Read when 00c-bug-triage.md has repro_patch: pending."
---

# Orchestrator: bug triage test patch

Text moved out of `orchestrator-agent`, which names the point where it applies. Terms such as `run.md`, `gate_pending` and the Writer check keep the meaning they have there. `bug-triage-agent` may reproduce a defect by adding or editing test files (never source, configuration or build files) when the project is a git repository with a suite and the defect can be written as a test. It leaves the change in the working tree, records it and returns; this skill is what the orchestrator does next. `repro_patch` in `00c-bug-triage.md` is `none` (nothing was written; this skill does not apply), `pending`, `kept` or `discarded`.

## 1. Files

- `.kairos/$feature_folder/00c-repro.patch`: the raw diff, one `git diff` per edited file and `git diff --no-index -- /dev/null <file>` per new one. It reverts with `git apply -R` and re-applies with `git apply`.
- `00c-bug-triage.md`: `## Repro Patch` (a `Path | Kind (new or edited)` table, the command run, the verbatim red output) and `## Verification Handoff` (what to verify, where the test goes, data and setup, the assertion and the failure it must show, how to confirm: red on unchanged source, green after the fix). The handoff is written whenever a patch exists, so a discard loses no guidance.

## 2. At the triage gate

Before presenting the gate, run `git apply -R --check .kairos/$feature_folder/00c-repro.patch`. If it fails, print `⚠️ The triage patch cannot be reverted automatically: <git's first line>` above the Summary. The gate goes on as usual.

`repro_patch: pending` is a stop signal of step 2b: the bug triage gate never continues on its own while it holds, because the working tree holds a change nobody has answered for. This holds at every autonomy value, since it is a write outside `.kairos/` (floor item of `orchestrator-autonomy` section 2).

The **Writer check** treats the paths in `## Repro Patch` as expected. Any other path the call changed is flagged as usual.

## 3. The question

Asked once the artifact gate resolves with **Approve** or **Skip next**, before Impact Grounding. Read the branch with `git branch --show-current` and the default branch with `git symbolic-ref --short refs/remotes/origin/HEAD` (strip `origin/`; unreadable means no warning). If `AskUserQuestion` is available, call it; otherwise print the same options as a menu.

- `question`: `"The triage left <n> test file(s) changed in the working tree, red for the reported reason, on branch <branch>. Keep them for the implementer?"`, plus ` <branch> is the default branch: the change stays uncommitted there.` when it is.
- `header`: `"Triage patch"`
- `options` (exactly these 2; `(Recommended)` goes on **Keep** unless the branch is the default branch, then on **Discard**, and moves first per the Recommendation rule; each description opens `Why this one:` with a fact of this run):
  - **Keep the patch** — the files stay in the working tree and the implementer starts from this red test instead of writing its own. Fact to cite: the test name and the failure it shows. KAIROS creates no branch and no commit; where the change is committed is the project's own flow.
  - **Discard and hand over the note** — the revert runs now; the implementer gets `## Verification Handoff` and can re-apply `00c-repro.patch`. Fact to cite: the branch, or that the person wants a clean tree before development.

The question is never decided by the autonomy dial.

## 4. Outcomes

- **Keep** → set `repro_patch: kept` in the frontmatter of `00c-bug-triage.md`, print `📎 Triage patch kept: <paths>, uncommitted`, log it in `_tracking.md`.
- **Discard**, **Stop pipeline** at the triage gate, `recommended_entry: not-a-defect`, or a run abandoned at this gate → run `git apply -R .kairos/$feature_folder/00c-repro.patch`. This is the one change you make outside `.kairos/`, by this command only: never `checkout`, `reset`, `stash`, `clean` or `--force`. On success set `repro_patch: discarded` and print `📎 Triage patch discarded; the handoff note stays in 00c-bug-triage.md`. On failure print git's message verbatim and the paths still changed, leave `repro_patch: pending` and say the person must revert them by hand; do not retry.
- **Request changes** → the patch stays. Re-dispatch the triage; it treats the paths in its own `## Repro Patch` as its files, regenerates the patch against `HEAD` and rewrites both sections.
- **Resume**: `repro_patch: pending` on disk with `gate_pending` on the triage means the question was not answered; ask it again.

## 5. What later agents are told

Step 0a attaches `## Repro Patch` and `## Verification Handoff` with the other triage sections, plus one line in every implementer, test-verifier and layer-agent prompt:

- `kept`: `Repro patch: kept. Its tests are in the working tree and red; start from them (00c-repro.patch, Verification Handoff).`
- `discarded`: `Repro patch: discarded. Follow Verification Handoff; 00c-repro.patch re-applies with git apply.`
- `none` or an old triage without the field: no line, no change in behaviour.

The Start Gate's uncommitted-changes warning ignores the paths of a `kept` patch: the review diff includes them on purpose. Other paths still warn.
