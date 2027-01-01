# Cursor

You need [Cursor](https://cursor.com) in Agent mode, and a copy of the [KAIROS repository](https://github.com/diego81b/kairos-agents-framework).

::: tip Already set up by hand for Claude Code?
Cursor also reads `.claude/agents/`. If you copied the agents there, skip to step 2.
:::

## 1. Copy agents and skills

From your project folder:

```bash
mkdir -p .cursor/agents .cursor/skills
cp path/to/kairos/agents/*.md .cursor/agents/
cp -r path/to/kairos/skills/* .cursor/skills/
```

Both folders are needed. Repeat the copy when you update KAIROS.

## 2. Start a run

In Agent mode, describe the change and name KAIROS:

```
Add Stripe payments to the checkout, issue #42, using the KAIROS framework
```

Cursor hands the request to the orchestrator, which shows you the pipeline before it starts.

To start one of the [agents you run by hand](/on-demand#agents-you-start-by-hand), type its name:

```
/context-extractor-agent scan this project for the issue below: ...
```

Do not start pipeline agents such as `/pm-agent` this way: they would run without the gates and the shared memory.

## 3. Answer the gates

Questions arrive as a text menu. Type your answer:

```
✅ Approve and continue to the next phase
✏️  Request changes (describe what to fix)
⏭️  Skip next (skip the next agent)
⛔  Stop pipeline
```

## Models

Cursor takes the model from the `model:` line of each agent file. It accepts `inherit`, `fast` or a model name.

| Agents | Suggested |
|---|---|
| orchestrator, requirements, design, impact assessment, bug triage, security review | your strongest model, never `fast` |
| implementers, code review, test review | a solid mid-range model |
| QA, documentation, release plan | `fast` is enough |

The `model.` and `effort.` lines of `.kairos-cfg/config` do not work here. The other [settings](/customizing) do.

## Troubleshooting

| Problem | Solution |
|---|---|
| Agents not found | check that `.cursor/agents/` holds the `.md` files |
| An agent cannot find `../skills/...` | copy `skills/` into `.cursor/skills/` |
| The wrong agent answers | say "use the orchestrator agent" |
| It does not wait for your answer | reply `every gate` |

[Layered Mode](/layered-mode) is not available in Cursor.
