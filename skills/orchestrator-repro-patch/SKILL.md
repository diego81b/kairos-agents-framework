---
name: orchestrator-repro-patch
description: "Triage test for orchestrator-agent: whether bug-triage-agent may write a test (the Repro test: write or propose line of its prompt) and what the orchestrator does when it returns with repro_patch pending or proposed (the Keep or Discard question, the revert, what the later agents are told, the Writer check and Start Gate exceptions). Read before dispatching the triage and when 00c-bug-triage.md has repro_patch: pending."
---

# Orchestrator: bug triage test patch

Text moved out of `orchestrator-agent`, which names the point where it applies. Terms such as `run.md`, `gate_pending` and the Writer check keep the meaning they have there. `bug-triage-agent` writes code only when a build is certain. In `write` mode it may reproduce a defect by adding or editing test files (never source, configuration or build files) when the project is a git repository with a suite and the defect can be written as a test; it leaves the change in the working tree, records it and returns, and the rest of this skill is what the orchestrator does next. In `propose` mode it writes no file outside `.kairos/`. `repro_patch` in `00c-bug-triage.md` is `none` (nothing written, no test applies; sections 1 to 4 do not apply), `proposed` (nothing written, the test is in `## Verification Handoff`; sections 1 to 4 do not apply, section 5 does), `pending`, `kept` or `discarded`.

## 0. The mode, before the dispatch

Every triage dispatch (the first and a Request changes re-dispatch) carries one line, `Repro test: write` or `Repro test: propose`. It is `write` only when `development` is already in the run at the moment of the dispatch, by one of these routes and no other:

- the issue's `Areas:` line (or an inline section's) holds `development` or `all`;
- a checklist ticks an implementer;
- the launch prompt holds a Run Intent phrase whose areas include `development` (`implementiamo`, `implementa`, `sviluppiamo`, `implement`, `fix rapido`, `fix veloce`, `esegui un fix rapido`, `quick fix`);
- a resumed run whose `run.md` holds `areas` with `development`.

It is `propose` in every other case: a Run Intent phrase without `development` (`analizziamo`, `dev ready`, `scrivi le issue`, `finalizziamo`), no phrase and no `Areas:` line yet (the Area Selection question, the profile's `areas` and the quick-fix default all come after the triage gate), or a triage the person ran on its own. Print `📎 Triage mode: <write|propose> (<the route, or "no build certain yet">)` once, before the dispatch. When a `propose` dispatch still returns `repro_patch: pending` (a patch the agent was not asked for), print `⚠️ The triage wrote a patch in propose mode` above the Summary and go on with sections 2 to 4 as for any patch.

In `propose` mode a bug that only a new test could observe comes back `reproduced: no`; that is the expected cost of writing no code, and the gate treats it as any unreproduced triage.

## 1. Files

- `.kairos/$feature_folder/00c-repro.patch`: the raw diff, one `git diff` per edited file and `git diff --no-index -- /dev/null <file>` per new one. It reverts with `git apply -R` and re-applies with `git apply`.
- `00c-bug-triage.md`: `## Repro Patch` (a `Path | Kind (new or edited)` table, the command run, the verbatim red output) and `## Verification Handoff` (what to verify, where the test goes, data and setup, the assertion and the failure it must show, how to confirm: red on unchanged source, green after the fix). The handoff is written whenever a patch exists, so a discard loses no guidance.

## 2. At the triage gate

Before presenting the gate, and again immediately before every `git apply` in either direction (the revert in section 4, and the dispatch of an implementer told `Repro patch: discarded`), validate the patch. The artifact is written by the agent being checked, so nothing in it is taken on trust.

**Pre-triage snapshot.** Before the first triage dispatch of a run (a Request changes re-dispatch keeps it) take `git rev-parse HEAD` and `git status --porcelain -uall` outside `.kairos/`, hold both in context and write them to `run.md` as `triage_snapshot` (`head` plus `dirty` paths). The `run.md` copy serves a resume only; while the in-context copy exists every comparison uses it. A resume with no readable `triage_snapshot` fails check 3 and is a stop signal. After every triage call and before every `git apply` of the patch, in either direction and whichever checks run, `git rev-parse HEAD` must equal the snapshot's `head`; otherwise stop signal. `base_commit` does not exist yet at Step 0e and is not used here.

1. `git apply --numstat .kairos/$feature_folder/00c-repro.patch` names exactly the paths of the `## Repro Patch` table, each once, and `git apply --summary` reports no rename, mode change, deletion or binary file.
2. Each path matches `^[A-Za-z0-9._/@+-]+$` and is a test path: under a folder named `test`, `tests`, `__tests__`, `spec` or `e2e`, or a file name matching `*.test.*`, `*.spec.*`, `*_test.*`, `test_*` or `*Tests.*`. A path outside that character set fails this check; the rule for paths in commands is in the Writer check of `orchestrator-agent`.
3. The paths `git status --porcelain -uall` lists outside `.kairos/`, relative to the snapshot's `head` and minus the `dirty` paths of the snapshot, equal the table: none missing, none extra. A dirty tree at the Start Gate therefore does not stop the check. Each row is also bound to the state before the first triage dispatch of this run (a Request changes re-dispatch keeps that snapshot): an `edited` path was clean then and is modified now, a `new` path was absent then and is untracked now, and `git diff --cached --quiet -- '<listed paths>'` exits 0. Any staged entry for a listed path fails this check.
4. The orchestrator regenerates the diff itself, a diff from `HEAD`, in table order (`git diff HEAD -- '<path>'` per edited path, `git diff --no-index -- /dev/null '<path>'` per new one), and it is byte-identical to `00c-repro.patch`. On success record `repro_patch_hash: <git hash-object of 00c-repro.patch>` in `run.md`. This needs the change in the working tree; when it is not there (the forward re-apply for an implementer told `Repro patch: discarded`), only checks 1 and 2 run, plus the comparison of the file's hash with `repro_patch_hash`, which must be equal; checks 3 and 4 do not run (the HEAD comparison above still does).
5. `git apply -R --check` succeeds, when the change is in the working tree. If it fails, print `⚠️ The triage patch cannot be reverted automatically: <git's first line>` above the Summary and go on as usual.

A failure of 1 to 4 is a stop signal at every autonomy value. Add a row to `## Findings` of `00c-bug-triage.md` (`Impact: high`, `Mitigation: inspect the patch and the listed paths by hand`, `Disposition` empty; recompute the tally as step 1b does), run no `git apply` of the patch file, leave `repro_patch: pending`, and do not ask the Keep or Discard question: the gate names the mismatching paths and the person decides. Nothing is reverted silently.

`repro_patch: pending` is a stop signal of step 2b: the bug triage gate never continues on its own while it holds, because the working tree holds a change nobody has answered for. This holds at every autonomy value, since it is a write outside `.kairos/` (floor item of `orchestrator-autonomy` section 2).

The **Writer check** treats the paths in `## Repro Patch` as expected only after validation 1 and 2 passed. It compares content hashes (`git hash-object`) as well as status letters, so any path the call changed that is not listed is flagged as usual; the character-set and quoting rule is in the Writer check of `orchestrator-agent`. A hash cannot tell the patch from an edit beyond it inside a listed file; check 4 does, by comparing bytes with a diff the orchestrator generated.

## 3. The question

Asked once the artifact gate resolves with **Approve** or **Skip next** and Area Selection has settled `areas` (a Run Intent phrase, a typed list, the quick-fix default, the profile, a saved pipeline, the question), before Impact Grounding, and only when `development` is in `areas`: an implementer can follow. The question never comes first. When `areas` hold no `development` by any route (a phrase such as `dev ready`, `analyze` or `finalize`, a typed list, a resumed run, the pipeline the orchestrator read from the person's words even when the table does not hold them), nothing will build on the red test and a kept file would stay in the working tree with no owner: do not ask. Take the **Discard** path of section 4 at once and print `📎 Triage patch discarded: this run does not build (<the phrase or source>); the test's specification travels in the issue text (_issues.md, Reproduction test) and the handoff note stays in 00c-bug-triage.md`. Without an `_issues.md` (no analysis agent in the run) the handoff note and `00c-repro.patch` stay in the folder. Read the branch with `git branch --show-current`. It counts as a shared branch when it equals the default branch (`git symbolic-ref --short refs/remotes/origin/HEAD`, strip `origin/`; unreadable adds nothing) or is named `main`, `master`, `develop`, `development` or `trunk`: a gitflow project's `origin/HEAD` is usually `main` while the person works on `develop`. If `AskUserQuestion` is available, call it; otherwise print the same options as a menu.

- `question`: `"The triage left <n> test file(s) changed in the working tree, red for the reported reason, on branch <branch>. Keep them for the implementer?"`, plus ` <branch> is a shared branch: a red test must not be committed there, so create a fix branch first (the uncommitted change follows you).` when it is.
- `header`: `"Triage patch"`
- `options` (exactly these 2; `(Recommended)` goes on **Keep** unless the branch is a shared branch, then on **Discard**, and moves first per the Recommendation rule; each description opens `Why this one:` with a fact of this run):
  - **Keep the patch** — the files stay in the working tree and the implementer starts from this red test instead of writing its own. Fact to cite: the test name and the failure it shows. KAIROS creates no branch and no commit; where the change is committed is the project's own flow.
  - **Discard and hand over the note** — the revert runs now; the implementer gets `## Verification Handoff` and can re-apply `00c-repro.patch`. Fact to cite: the branch, or that the person wants a clean tree before development.

The question is never decided by the autonomy dial.

## 4. Outcomes

- **Keep** → set `repro_patch: kept` in the frontmatter of `00c-bug-triage.md`, print `📎 Triage patch kept: <paths>, uncommitted`, log it in `_tracking.md`.
- **Discard**, **Stop pipeline** at the triage gate, `recommended_entry: not-a-defect`, or a run abandoned at this gate → validate the patch as in section 2, then write the diff regenerated in check 4 to `.kairos/$feature_folder/00c-repro.verified.patch` and run `git apply -R` on that file, never on `00c-repro.patch`. This is the one change you make outside `.kairos/`, by this command only: never `checkout`, `reset`, `stash`, `clean` or `--force`. On success set `repro_patch: discarded` and print `📎 Triage patch discarded; the handoff note stays in 00c-bug-triage.md`. On failure print git's message verbatim and the paths still changed, leave `repro_patch: pending` and say the person must revert them by hand; do not retry.
- **Areas settle without `development` while `repro_patch` is `kept`, by any route** (the Area Selection answer, **Decide each step**, a Start Gate correction that drops `development`, areas the orchestrator derived from the person's words, an `areas` line written to `run.md` at Step 0f) → the **Keep** answer assumed an implementer that will not run: take the Discard path now, before the run goes on, and print the same line as in section 3. A later run that adds `development` (**Run the remaining areas**) reads `repro_patch: discarded` and section 5 tells the implementer to re-apply the patch.
- **Completion with `repro_patch: kept` and no implementer returned in this run** (Step 10a, before `## Files Changed` is written; the net under the two rules above) → take the Discard path, print the same line and write `## Files Changed` after it. A tree that still holds the patch at the end of a run that never built is a defect of this skill, not a choice of the person.
- **Request changes** → the patch stays. Re-dispatch the triage; it treats the paths in its own `## Repro Patch` as its files, regenerates the patch against `HEAD` and rewrites both sections.
- **Resume**: `repro_patch: pending` on disk with `gate_pending` on the triage means the question was not answered; ask it again.

## 5. What later agents are told

Step 0a attaches `## Repro Patch` and `## Verification Handoff` with the other triage sections, plus one line in every implementer, test-verifier and layer-agent prompt:

- `kept`: `Repro patch: kept. Its tests are in the working tree and red; start from them (00c-repro.patch, Verification Handoff).`
- `discarded`: `Repro patch: discarded. Follow Verification Handoff; 00c-repro.patch re-applies with git apply.`
- `proposed`: `Repro patch: proposed. No test was written; Verification Handoff specifies it. Write it first, run it and see it fail for the reported reason before changing any source.`
- `none` or an old triage without the field: no line, no change in behaviour.

The Start Gate's uncommitted-changes warning ignores the paths of a `kept` patch: the review diff includes them on purpose. Other paths still warn.
