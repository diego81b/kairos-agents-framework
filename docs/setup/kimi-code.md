# Kimi Code

[Kimi Code](https://www.kimi.com/code/docs/en/) is the closest to Claude Code: same agent format, same tool names, and question windows at the gates. KAIROS ships a pack of 17 agents already converted for it. You need Kimi Code [installed and signed in](https://www.kimi.com/code/docs/en/kimi-code-cli/guides/getting-started.html), and a copy of the [KAIROS repository](https://github.com/diego81b/kairos-agents-framework).

## 1. Copy agents and skills

From your project folder:

```bash
mkdir -p .kimi-code/agents .kimi-code/skills
cp path/to/kairos/.kimi-code/agents/*.md .kimi-code/agents/
cp -r path/to/kairos/skills/* .kimi-code/skills/
```

Take the agents from `.kimi-code/agents/` of the repository, not from `agents/`. To have them in every project, copy to `~/.kimi-code/` instead. Repeat the copy when you update KAIROS.

## 2. Add `AGENTS.md`

Kimi Code reads this file at every start. Put it in your project folder:

```markdown
# KAIROS

Start every feature through `orchestrator-agent`, with the request and no list of agents.
It decides which agents run and asks at its Start Gate. Never run them by hand in a fixed order.

At a gate, wait for the reply: Approve, Request changes, Skip next or Stop pipeline.
```

## 3. Start a run

```bash
kimi --agent orchestrator-agent
```

```
Add Stripe payments to the checkout, issue #42
```

To continue a session later, use `kimi --continue`. The orchestrator is restored, so do not repeat the option.

Use an interactive session, not a background or scheduled one: the gates need you.

## Choose the models

Kimi Code knows two levels, and you decide which model each one is. In `~/.kimi-code/config.toml`:

```toml
default_model = "kimi-code/k3"        # coordination, analysis, security

[secondary_model]
model = "kimi-code/kimi-k2.5"         # code, reviews, documents
```

The second level is experimental and must be turned on:

```bash
export KIMI_CODE_EXPERIMENTAL_SECONDARY_MODEL=1
```

Without it, every agent uses the main model. KAIROS works the same. You can also choose the second model from inside Kimi Code, with `/secondary_model`.

## What is different here

- **Model settings:** the `model.` and `effort.` lines of `.kairos-cfg/config` do not work. The other [settings](/customizing) do.
- **Secrets:** the agents follow the written rule, and no guard enforces it. See [Secrets](/secrets-guard).
- **Browser checks and Outline:** set up the servers in Kimi Code, with the names `playwright`, `chrome-devtools` and `outline` ([guide](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/mcp.html)).
- **Layered Mode** is not available.

## Troubleshooting

| Problem | Solution |
|---|---|
| Agent not found | check that `.kimi-code/agents/` holds the files. `kimi --agent x` prints the names it knows |
| The wrong agent answers | start with `kimi --agent orchestrator-agent` |
| An agent cannot find `../skills/...` | copy `skills/` into `.kimi-code/skills/` |
| Every agent uses the same model | see [Choose the models](#choose-the-models) |
| Questions appear as text instead of windows | check that `AskUserQuestion` is still in the agent's `tools:` line |
| Too many permission requests | check the rules in `config.toml`, or your `/permission` mode |

## For maintainers: how the pack is made

`agents/` is the source. `.kimi-code/agents/` is a copy kept by hand: every change to a core agent is repeated there, with an identical body. Only the header differs, and only a little.

| KAIROS field | Kimi Code field | Notes |
|---|---|---|
| `name:`, `description:` | same | direct copy |
| `tools:` | same | direct copy, without `ToolSearch`, `Skill` and `Artifact`, which exist only in Claude Code. Only the orchestrator lists `Agent` |
| `mcp__<server>__*` | same | direct copy. Keep the final `__*`: without it nothing matches |
| `model: opus` | `model_preference: primary` | the main model of the session |
| `model: sonnet` or `haiku` | `model_preference: secondary` | the second model. There are only two levels |
| `effort:` | *(none)* | Claude Code only, left out |

The pack never names a concrete model.

An example, the header of `pm-agent.md`:

```yaml
---
name: pm-agent
description: "Analyzes feature requirements and elicits constraints. Use when you have a vague feature request that needs structured analysis."
tools: Read, Write, Edit, Bash, Grep, Glob, AskUserQuestion
model_preference: primary
---
```

Kimi Code replaces `${name}` in the text of an agent only when it knows the name, so the command examples in the bodies pass through unchanged.

::: warning No Layered Mode mirror
The five files of `agents/team/` are not copied here. Nothing technical prevents it any more, since the orchestrator runs the mode with ordinary agent calls, but nobody has run it on Kimi Code. Adding them is a separate decision, and needs a run that shows the parallel stage works with `Agent` or `AgentSwarm`.
:::
