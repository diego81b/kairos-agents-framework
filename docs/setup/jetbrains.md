# JetBrains

For IntelliJ IDEA, PyCharm, WebStorm and the others. You need the [GitHub Copilot plugin](https://plugins.jetbrains.com/plugin/17718-github-copilot), a Copilot subscription, and a copy of the [KAIROS repository](https://github.com/diego81b/kairos-agents-framework).

::: warning Preview
Custom agents in JetBrains are in public preview and may change. We have not run KAIROS in this plugin: if something does not work, try [VS Code](./vscode) with the same files.
:::

## 1. Copy agents and skills

From your project folder:

```bash
mkdir -p .github/agents .github/skills
cp path/to/kairos/agents/*.md .github/agents/
cp -r path/to/kairos/skills/* .github/skills/
```

Both folders are needed. Repeat the copy when you update KAIROS. If you did this for VS Code, you are done.

## 2. Start a run

Open **View → Tool Windows → GitHub Copilot Chat**, choose the **orchestrator** agent, and write the request:

```
Add Stripe payments to the checkout, issue #42
```

If the plugin does not let it start the other agents, ask Copilot to run each agent the orchestrator names.

## 3. Answer the gates

Questions arrive as a text menu. Type your answer: `Approve`, `Request changes` with what to fix, `Skip next` or `Stop pipeline`.

## Settings

The `model.` and `effort.` lines of `.kairos-cfg/config` do not work here. The other [settings](/customizing) do.

## Troubleshooting

| Problem | Solution |
|---|---|
| Agents not in the list | check the version of the plugin and your Copilot plan. In the agent files, `target:` must be missing or `github-copilot` |
| An agent cannot find `../skills/...` | copy `skills/` into `.github/skills/` |
| Nothing is written in `.kairos/` | your version may not let agents write files. Without them a run cannot resume: use VS Code |

[Layered Mode](/layered-mode) is not available in JetBrains.
