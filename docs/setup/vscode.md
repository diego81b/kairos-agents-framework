# VS Code

You need [VS Code](https://code.visualstudio.com) with [GitHub Copilot](https://marketplace.visualstudio.com/items?itemName=GitHub.copilot), and a copy of the [KAIROS repository](https://github.com/diego81b/kairos-agents-framework).

::: tip Already set up by hand for Claude Code?
VS Code also reads `.claude/agents/`. If you copied the agents there, skip to step 2.
:::

## 1. Copy agents and skills

From your project folder:

```bash
mkdir -p .github/agents .github/skills
cp path/to/kairos/agents/*.md .github/agents/
cp -r path/to/kairos/skills/* .github/skills/
```

Both folders are needed. Repeat the copy when you update KAIROS. The same files work in [JetBrains](./jetbrains).

## 2. Start a run

Open a new Copilot Chat, choose the **orchestrator** agent from the list, and write the request:

```
Add Stripe payments to the checkout, issue #42
```

Use a new chat, and do not call the orchestrator from a conversation already open.

## 3. Answer the gates

Questions arrive as a text menu. Type your answer: `Approve`, `Request changes` with what to fix, `Skip next` or `Stop pipeline`.

## Models

VS Code takes the model from the `model:` line of each agent file, with the names of the Copilot model list.

| Agents | Suggested |
|---|---|
| orchestrator, requirements, design, impact assessment, bug triage, security review | your strongest model |
| implementers, code review, test review | a solid mid-range model |
| QA, documentation, release plan | a small, fast model |

The `model.` and `effort.` lines of `.kairos-cfg/config` do not work here. The other [settings](/customizing) do.

## Troubleshooting

| Problem | Solution |
|---|---|
| Agents not in the list | check that `.github/agents/` holds the files. Renaming them to `.agent.md` is the native format |
| An agent cannot find `../skills/...` | copy `skills/` into `.github/skills/` |
| Nothing is written in `.kairos/` | check that the agent's `tools:` line still holds `Write` and `Edit` |

::: details Handoff buttons
VS Code can show a button that passes from one agent to another. Use it only after an agent you start by hand, for example to go from `context-extractor-agent` to the orchestrator. Do not chain the pipeline agents: the orchestrator decides which ones run.

```yaml
handoffs:
  - label: "Start the run with this context"
    agent: orchestrator-agent
    prompt: "Run the pipeline for the issue above. Reuse 00-context.md."
    send: false
```
:::

[Layered Mode](/layered-mode) is not available in VS Code.
