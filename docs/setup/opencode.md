# OpenCode

[OpenCode](https://opencode.ai) works with any model provider. KAIROS ships a pack of 17 agents already converted for it. You need OpenCode with a provider set up, and a copy of the [KAIROS repository](https://github.com/diego81b/kairos-agents-framework).

## 1. Copy agents and skills

From your project folder:

```bash
mkdir -p .opencode/agents .opencode/skills
cp path/to/kairos/.opencode/agents/*.md .opencode/agents/
cp -r path/to/kairos/skills/* .opencode/skills/
```

Take the agents from `.opencode/agents/` of the repository, not from `agents/`. To have them in every project, copy to `~/.config/opencode/` instead. Repeat the copy when you update KAIROS.

## 2. Add `AGENTS.md`

OpenCode reads this file at every start. Put it in your project folder:

```markdown
# KAIROS

Start every feature through `orchestrator-agent`, with the request and no list of agents.
It decides which agents run and asks at its Start Gate. Never run them by hand in a fixed order.

At a gate, wait for the reply: Approve, Request changes, Skip next or Stop pipeline.
```

## 3. Start a run

```bash
opencode
```

Select `orchestrator-agent` as the main agent and write the request:

```
Add Stripe payments to the checkout, issue #42
```

Use `@name` only for the [agents you start by hand](/on-demand#agents-you-start-by-hand), such as `@context-extractor-agent`.

## 4. Answer the gates

Questions arrive as a text menu. Type your answer: `Approve`, `Request changes` with what to fix, `Skip next` or `Stop pipeline`.

OpenCode also asks before each command an agent runs. If it asks too often, change `bash: ask` to `bash: allow` in the agents you trust.

## Choose the models

The pack names Anthropic models. To use others, do not edit the files: name them in `opencode.json`, so you can copy a new version of the pack without losing your choices.

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agent": {
    // Strong model: coordination, analysis, security
    "orchestrator-agent":        { "model": "{env:KAIROS_STRONG_MODEL}" },
    "architect-agent":           { "model": "{env:KAIROS_STRONG_MODEL}" },
    "bug-triage-agent":          { "model": "{env:KAIROS_STRONG_MODEL}" },
    "context-extractor-agent":   { "model": "{env:KAIROS_STRONG_MODEL}" },
    "impact-assessment-agent":   { "model": "{env:KAIROS_STRONG_MODEL}" },
    "security-reviewer-agent":   { "model": "{env:KAIROS_STRONG_MODEL}" },
    "improvement-advisor-agent": { "model": "{env:KAIROS_STRONG_MODEL}" },
    "pm-agent":                  { "model": "{env:KAIROS_STRONG_MODEL}" },
    // Lighter model: code, reviews, documents
    "implementer-tdd-agent":     { "model": "{env:KAIROS_FAST_MODEL}" },
    "implementer-coder-agent":   { "model": "{env:KAIROS_FAST_MODEL}" },
    "code-reviewer-agent":       { "model": "{env:KAIROS_FAST_MODEL}" },
    "test-verifier-agent":       { "model": "{env:KAIROS_FAST_MODEL}" },
    "qa-agent":                  { "model": "{env:KAIROS_FAST_MODEL}" },
    "release-planner-agent":     { "model": "{env:KAIROS_FAST_MODEL}" },
    "documentation-agent":       { "model": "{env:KAIROS_FAST_MODEL}" },
    "retrospective-agent":       { "model": "{env:KAIROS_FAST_MODEL}" },
    "dependency-audit-agent":    { "model": "{env:KAIROS_FAST_MODEL}" }
  }
}
```

```bash
export KAIROS_STRONG_MODEL="anthropic/claude-opus-5"
export KAIROS_FAST_MODEL="openai/gpt-5-mini"
```

Both variables must be set. You can also write the model names directly in the file.

## What is different here

- **Model settings:** the `model.` and `effort.` lines of `.kairos-cfg/config` do not work. The other [settings](/customizing) do.
- **Secrets:** the agents follow the written rule, and no guard enforces it. See [Secrets](/secrets-guard).
- **Browser checks and Outline:** the agents may use the servers named `playwright`, `chrome-devtools` and `outline`. Set them up in the `mcp` block of `opencode.json`.
- **Layered Mode** is not available.

## Troubleshooting

| Problem | Solution |
|---|---|
| Agent not found | check that `.opencode/agents/` holds the files. The file name is the agent's name |
| An agent cannot find `../skills/...` | copy `skills/` into `.opencode/skills/` |
| Nothing is written in `.kairos/` | check that `edit` is `allow` in the agent's `permission:` block |
| `AGENTS.md` seems ignored | it must be in the project folder or in one above it |

## For maintainers: how the pack is made

`agents/` is the source. `.opencode/agents/` is a copy kept by hand: every change to a core agent is repeated there, with an identical body. Only the header differs.

| KAIROS field | OpenCode field | Notes |
|---|---|---|
| `name:` | *(none)* | the file name is the agent's name, so file names stay identical |
| `description:` | `description:` | direct copy |
| `tools:` with `Write`, `Edit` and `Bash` | `permission: { edit: allow, bash: ask }` | `edit` covers all of OpenCode's writing tools |
| `tools:` with `Write` and no `Bash` | `permission: { edit: allow, bash: deny }` | `context-extractor-agent`, `documentation-agent` |
| `tools:` with neither | `permission: { edit: deny, bash: deny }` | `impact-assessment-agent`, `security-reviewer-agent`. The orchestrator writes their reports |
| `Read`, `Grep`, `Glob` | *(none)* | allowed by default |
| `model:` | `model: provider/model-id` | `opus` is `anthropic/claude-opus-5`, `sonnet` is `anthropic/claude-sonnet-5`, `haiku` is `anthropic/claude-haiku-5-5` |
| `mcp__<server>__*` | `"<server>_*": allow` | `qa-agent` and `test-verifier-agent`. Taken from OpenCode's documentation, not tested. Names starting with `mcp__plugin_` have no counterpart |
| `mcp__outline__fetch`, `mcp__outline__list_documents` | `outline_fetch: allow`, `outline_list_documents: allow` | `impact-assessment-agent`, `bug-triage-agent`, `context-extractor-agent`. Names starting with `mcp__claude_ai_` have no counterpart |
| `effort:`, `ToolSearch`, `Skill`, `Artifact` | *(none)* | Claude Code only, left out |
| `Agent` | *(none)* | a `primary` agent can already start the others |
| *(none)* | `mode:` | `primary` for `orchestrator-agent`, `subagent` for the rest |

`AskUserQuestion` has no equivalent. The body needs no change: each agent falls back to its text menu.

An example, the header of `pm-agent.md`:

```yaml
---
description: "Analyzes feature requirements and elicits constraints. Use when you have a vague feature request that needs structured analysis."
mode: subagent
model: anthropic/claude-opus-5
permission:
  edit: allow
  bash: ask
---
```

::: warning No Layered Mode mirror
The five files of `agents/team/` are not copied here. Nothing technical prevents it any more, since the orchestrator runs the mode with ordinary agent calls, but nobody has run it on OpenCode. Adding them is a separate decision, and needs a run that shows the parallel stage works with OpenCode's `task` tool.
:::
