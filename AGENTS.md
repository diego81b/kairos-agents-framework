# KAIROS — Contributor Instructions

Guidance for AI coding agents working in this repository. Read this before making any change.

## Project Overview

KAIROS is an intelligent multi-agent SDLC orchestration framework, distributed as a
**documentation-only project**. There is no compiled code, no test suite, and no
runtime beyond the documentation site build. The deliverables are:

- **`agents/`** — the framework artifact itself: 17 core AI agent definition files
  (Markdown + YAML frontmatter) plus 5 optional Layered Mode agents in `agents/team/` (the folder name is the v9.4 one, kept on purpose).
- **`docs/`** — a VitePress site that documents the framework and exposes the agent
  files to users (published at https://kairos-agents.netlify.app).
- **`.opencode/agents/`** — a hand-maintained mirror of the 17 core agent files,
  translated to OpenCode's frontmatter schema (see "OpenCode Mirror Sync" below).
- **`.kimi-code/agents/`** — a hand-maintained mirror of the 17 core agent files,
  translated to Kimi Code's frontmatter schema (see "Kimi Code Mirror Sync" below).

KAIROS defines a 6-phase, human-gated (HITL) pipeline, plus an optional Phase 6b and two
standalone post-pipeline agents. Each phase is one agent file that produces one Markdown
artifact in the *target project's* `.kairos/<feature_folder>/` directory (never in this
repo):

| Phase | Agent file | Output artifact |
|-------|-----------|----------------|
| Pre-A | `context-extractor-agent.md` | `00-context.md` |
| Pre-B | `impact-assessment-agent.md` | `00b-impact.md` |
| 1 | `pm-agent.md` | `01-requirements.md` |
| 2 | `architect-agent.md` | `02-architecture.md` |
| 3 | `implementer-tdd-agent.md` or `implementer-coder-agent.md` | code + `03-implementation.md` |
| 4 | `code-reviewer-agent.md` | `04-review.md` |
| 4.5 | `security-reviewer-agent.md` *(optional)* | `04b-security-review.md` |
| 5 | `test-verifier-agent.md` | `05-test-verification.md` |
| 5b | `qa-agent.md` *(optional)* | `05b-qa-plan.md` |
| 6 | `release-planner-agent.md` *(optional, never derived: runs only when added)* | `06-deployment-plan.md` |
| 6b | `documentation-agent.md` *(optional)* | `06b-documentation.md` |

Pre-A, Pre-B, and Phase 6b are all orchestrator-callable but optional. Four further agents
sit entirely outside the orchestrated sequence, all invoked directly by the user and never
auto-invoked by the orchestrator. `bug-triage-agent.md` is the entry point for a
bug report: it reproduces, isolates, finds the root cause, and recommends where the fix
re-enters the pipeline (`00c-bug-triage.md`) — it never fixes anything.
`dependency-audit-agent.md` runs outside any feature, auditing the whole project's
dependencies and debt into the project-root `.kairos/_tech-debt.md` — it never applies an
upgrade. `retrospective-agent.md` appends to the project-root `.kairos/_lessons.md`;
`improvement-advisor-agent.md` reads it back every few features and proposes framework changes
as `.kairos/decisions/ADR-*.md` records, never editing `agents/*.md` itself. `qa-agent.md`
owns a fourth project-root file, `.kairos/_qa-regression.md`: the cumulative catalogue of manual
cases, which it appends to at each feature and selects from at the next one.

KAIROS deliberately stops at verification: deployment execution, post-deploy verification,
observability, incident response, load testing, and cost analysis are out of scope, because
they need credentials, deployed environments, and continuous presence a terminal session
does not have. `release-planner-agent` produces a plan and stops there by design.

The orchestrator (`orchestrator-agent.md`) routes between phases and enforces the HITL
gates. Layered Mode (`agents/team/`, called Team Mode until v9.5.0) replaces phase 3 with a
lead and up to 4 layer agents, which the orchestrator runs in stages as plain subagent calls;
it is Claude Code only, runs only when a person asks for it, and needs no flag (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` is no longer needed).

## Build and Development Commands

Node.js (22+) with npm. The only buildable artifact is the VitePress docs site.

```bash
npm install              # install VitePress + dependencies
npm run docs:dev         # local dev server with hot reload
npm run docs:build       # build static site → docs/.vitepress/dist/
npm run docs:preview     # preview production build locally
```

There is **no lint script, no test suite, and no compile step**. A `.markdownlint.json`
exists (disables MD024 and MD060) for editor integration, but nothing enforces it in CI.
The closest thing to a verification step is: `npm run docs:build` must succeed after
any change to `docs/`, `agents/`, or `skills/` (agent files are embedded in the site).

## Repository Layout

- `agents/` — 17 core pipeline agents (canonical source) + `team/` (5 Layered Mode agents, Claude Code only).
- `.opencode/agents/` — OpenCode mirror of the 17 core agents (derived, kept in sync by hand).
- `.kimi-code/agents/` — Kimi Code mirror of the 17 core agents (derived, kept in sync by hand).
- `docs/` — VitePress site. Config: `docs/.vitepress/config.js` (nav, sidebar, `srcDir: '..'`); theme additions
  (the `<Flow>` step diagram and the cards) in `docs/.vitepress/theme/`.
- `docs/setup/` — per-tool setup guides (Claude Code, Cursor, VS Code, JetBrains, Codex, OpenCode, Kimi Code, templates).
- `skills/` — shared reference skills published with the plugin: 16 read by the agents (`agent-contract`,
  `analysis-discipline`, `artifact-bookkeeping`, `artifact-template`, `changelog`, `code-simplification`,
  `coding-discipline`, `constraint-taxonomy`, `contract-checklist`, `issue-text`, `issue-tracker-comment`,
  `migration-safety`, `qa-browser-run`, `secrets-access`, `test-scope`, `threat-model`) and 13
  `orchestrator-*` read by the orchestrator alone. `docs/skills-mcp.md` says what each one does.
- `.claude-plugin/` — Claude Code plugin metadata (`plugin.json`, `marketplace.json`).
- `commands/` — Claude Code plugin slash commands: `/kairos:setup` (models, effort, profiles),
  `/kairos:view` (one `.kairos/` phase artifact as an HTML page), `/kairos:usage` (tokens per agent)
  and `/kairos:dashboard` (every issue on one page). Plugin root is the repo root, so these are
  auto-discovered.
- `hooks/` — `hooks.json`, the Claude Code plugin hook that runs `scripts/secrets-guard.mjs` (the secrets read block). Claude Code only, no counterpart for other tools.
- `.claude/CLAUDE.md`, `.github/copilot-instructions.md` — copies of the commit/versioning
  conventions; keep them consistent with this file when the conventions change.
- `internal/` — internal reference docs (cost analysis, routing logic, PROOF methodology).
  **Not published** to the site; do not link to it from `docs/`.
- `netlify.toml` — the deployment config (see Deployment below). There is no Vercel config: an orphaned `vercel.json` was deleted after it was confirmed that nothing referenced it.

## Conventions for Agent Files

Each agent file is a Markdown document with YAML frontmatter consumed by AI coding tools:

```yaml
---
name: orchestrator-agent
description: "..."
tools: Read, Write, Edit, Bash, Grep, Glob, AskUserQuestion
model: opus
---
```

Rules that apply when editing agent files:

- **Artifact format**: every phase output is a Markdown file with a small YAML frontmatter
  header followed by a plain-Markdown body. A field earns its place in the frontmatter only
  if the orchestrator branches on it — a verdict, a tally it thresholds, a loop signal.
  Anything a human merely reads belongs in the body, where the `## Summary` block already
  answers the gate. Never introduce JSON artifact formats — nothing parses these
  files programmatically; consumers are other agents (prompt text) or humans at HITL gates.
- **Risks/Issues/Findings tables** carry a `Disposition` column, resolved row-by-row by the
  orchestrator's Risk Disposition Loop before the whole-artifact gate — or by `pm-agent` and
  `impact-assessment-agent` themselves, which carry their own copy of that loop for the runs
  the orchestrator never sees.
- **HITL gates are mandatory**: agents must never skip a human gate, and the orchestrator
  must never run headless. Where `AskUserQuestion` is unavailable (non-Claude-Code hosts),
  agents fall back to a printed text menu.
- **Ledger model**: each feature folder in the target project has a `ledger/` subdirectory
  (`constraints.md`, `decisions.md`, `open-questions.md`) that agents read at phase start
  and update at phase end.

## OpenCode Mirror Sync

Every file in `agents/` (the 17 core pipeline agents, **not** `agents/team/`) has a
hand-maintained counterpart in `.opencode/agents/`. There is no conversion script — the
mirror is kept in sync by hand, on purpose.

**Rule: if a commit touches any `agents/*.md` file, it must also update the matching
`.opencode/agents/*.md` file in the same commit.**

- Body changes → copy the same body change into the mirror (bodies must stay
  byte-for-byte identical between the two).
- Frontmatter changes (`description:`, `tools:`, `model:`) → re-derive the mirror's
  `description:`/`permission:`/`model:` fields using the mapping table in
  `docs/setup/opencode.md` (`tools:` CSV → granular `permission:` object;
  `model: alias` → provider-prefixed model id; `name:` dropped; add
  `mode: primary|subagent` — only `orchestrator-agent` is `primary`).
- New core agent file → add both `agents/<name>.md` and `.opencode/agents/<name>.md`.
  Removed core agent file → remove both.
- Before committing, diff the two directories' bodies (strip frontmatter from each side
  and compare) to confirm nothing drifted.

**`agents/team/*.md` is explicitly out of scope for this mirror.** The Agent Teams
dependence that once justified this is gone since v9.5.0 (Layered Mode is plain subagent
calls coordinated by the orchestrator), but nobody has run Layered Mode on OpenCode, so
mirroring is a separate decision. The orchestrator offers the mode only on Claude Code.
See `docs/setup/opencode.md`'s "No Layered Mode mirror" note before changing this.

## Kimi Code Mirror Sync

Every file in `agents/` (the 17 core pipeline agents, **not** `agents/team/`) has a
hand-maintained counterpart in `.kimi-code/agents/`. Same discipline as the OpenCode
mirror: no conversion script, kept in sync by hand, on purpose.

**Rule: if a commit touches any `agents/*.md` file, it must also update the matching
`.kimi-code/agents/*.md` file in the same commit.**

- Body changes → copy the same body change into the mirror (bodies must stay
  byte-for-byte identical between the two).
- Frontmatter changes (`description:`, `tools:`, `model:`) → re-derive the mirror's
  fields using the mapping table in `docs/setup/kimi-code.md`. This mirror is much
  closer to the canonical format than OpenCode's: `name:`, `description:`, and the
  `tools:` CSV all copy over unchanged (Kimi Code accepts Claude-Code-style
  frontmatter and shares the same tool names, `AskUserQuestion` included). The only
  translation is `model: opus` → `model_preference: primary` and
  `model: sonnet` → `model_preference: secondary` — symbolic preferences that
  resolve to the user's configured Kimi models, never concrete Claude model ids.
- New core agent file → add both `agents/<name>.md` and `.kimi-code/agents/<name>.md`.
  Removed core agent file → remove both.
- Before committing, diff the two directories' bodies (strip frontmatter from each side
  and compare) to confirm nothing drifted.

**`agents/team/*.md` is explicitly out of scope for this mirror too** — same rationale
as the OpenCode exclusion: deferred, because nobody has run Layered Mode on Kimi Code. See
`docs/setup/kimi-code.md`'s "No Layered Mode mirror" note before changing this.

## Docs Site Conventions

- `docs/.vitepress/config.js` reads `version` from `package.json` and injects it
  site-wide. `srcDir` is `..` (repo root), so the site sources Markdown from the whole
  repo; `CHANGELOG.md` is rewritten to `/changelog`. `AGENTS.md`, `README.md`, and other
  root files are excluded via `srcExclude`.
- `docs/agent-files.md` and `docs/agent-files-team.md` embed the raw agent files at build
  time with VitePress `<<< @/path` imports — **no manual sync needed** for their content,
  but a new agent file must be added to these pages, and to the nav/sidebar in
  `docs/.vitepress/config.js`.

## Commit Convention

All commits to this repository must follow [Conventional Commits](https://www.conventionalcommits.org/).

**Format:**

```
<type>(<scope>): <short summary>

[body — 1–4 lines, only when the change is non-trivial]

[footer — BREAKING CHANGE: … / Closes #n]
```

**Rules:**
- Title is required; body and footer are optional.
- Title: imperative mood, max 72 chars, no period at the end.
- Body: 1–4 lines depending on the complexity and volume of changes. Omit for trivial commits.
- Common types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `perf`.

**Examples:**

Simple change (title only):
```
docs(setup): add JetBrains setup guide
```

Non-trivial change (title + body):
```
feat(orchestrator): add context-extractor pre-pipeline step

Agents now receive a pre-built 00-context.md produced by the
context-extractor-agent, reducing redundant codebase analysis.

Closes #38
```

After making changes to this repository, generate a commit message following the above
rules and present it in a fenced code block ready to copy and paste. Do not run
`git commit` unless explicitly asked.

## Versioning & Changelog

Every change must bump the version in `package.json` and add a matching entry to
`CHANGELOG.md`. **The `version` field in `.claude-plugin/plugin.json` must be bumped to
the same value** — the two files are released together.

**Rules:**

- Follow [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.
  - `fix`, `docs`, `chore`, `refactor`, `test`, `ci`, `perf` → bump PATCH.
  - `feat` → bump MINOR.
  - Breaking change (`BREAKING CHANGE:` footer or `!` after type) → bump MAJOR.
- Update `version` in [package.json](./package.json) to the new value.
- Prepend a new section to [CHANGELOG.md](./CHANGELOG.md)
  using the existing format:

  ```markdown
  ## vX.Y.Z — Month D, YYYY

  ### Added | Changed | Fixed | Removed

  - **`path/to/file`** — short description of the change.
  ```

- Group entries under `Added`, `Changed`, `Fixed`, or `Removed`
  (omit empty groups).
- Use the current date (today) for the entry header.
- Reference impacted files with backtick-wrapped paths
  and explain the user-visible effect, not the implementation detail.

After making changes, present both the bumped `package.json` version
and the new changelog block alongside the commit message.

## Deployment

- **Netlify** (the only live deploy path): `.github/workflows/deploy-docs.yml` triggers a
  Netlify deploy hook (via secret `NETLIFY_DEPLOY_HOOK`) on pushes of `v*` tags.
  `netlify.toml` holds the build command/output and pins Node 22. A push to `main` or
  `develop` deploys nothing — only a version tag does.
- A release therefore means: bump versions + changelog, commit, tag `vX.Y.Z`, push the tag.

## Security Considerations

- This repo ships prompt/instruction files, not executable code; the main integrity risk
  is content drift, addressed by the mirror-sync and changelog rules above.
- Never commit secrets. The only secret in use is `NETLIFY_DEPLOY_HOOK`, stored in
  GitHub Actions secrets.
- `internal/` contains unpublished internal material — do not reference or expose it
  from the public site (`docs/`).

## License

AGPL-3.0 — see `LICENSE`.
