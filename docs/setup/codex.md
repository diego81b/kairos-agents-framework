# OpenAI Codex CLI

Codex reads agents in TOML format, so the files must be converted. You need the Codex CLI and a copy of the [KAIROS repository](https://github.com/diego81b/kairos-agents-framework).

```bash
npm install -g @openai/codex
```

::: warning Not run by us
We have not run a full KAIROS pipeline in Codex. The steps below follow its documentation.
:::

## 1. Copy the skills

From your project folder:

```bash
mkdir -p .codex/agents .codex/skills
cp -r path/to/kairos/skills/* .codex/skills/
```

## 2. Convert the agents

For each of the 17 files in `agents/` (not `agents/team/`), create a `.toml` file in `.codex/agents/`. For example, `.codex/agents/pm_agent.toml`:

```toml
name = "pm_agent"
description = "Analyzes feature requirements and elicits constraints."
developer_instructions = """
[the text of agents/pm-agent.md, without the part between the --- lines]
"""
model = "<a model of your account>"
sandbox_mode = "workspace-write"
```

| In the Markdown file | In the TOML file |
|---|---|
| `name:` | `name`, with underscores |
| `description:` | `description` |
| the text | `developer_instructions` |
| `model:` | `model` |
| `tools:` | no equivalent. `sandbox_mode` is the closest |

For `impact_assessment_agent` and `security_reviewer_agent`, use `sandbox_mode = "read-only"`. Convert again when you update KAIROS.

## 3. Add `AGENTS.md`

Codex reads this file at every start. Put it in your project folder:

```markdown
# KAIROS

Start every feature through `orchestrator_agent`. It measures the change, decides which agents run, shows a Start Gate and starts the others. Do not choose agents yourself and do not run them in a fixed order.

Agent names are written with hyphens in the instructions (`pm-agent`) and with underscores here (`pm_agent`).

Shared skills are in `.codex/skills/<name>/SKILL.md`. A link to `../skills/<name>/SKILL.md` means that folder.

At a gate, wait for the reply: Approve, Request changes, Skip next or Stop pipeline.
```

## 4. Start a run

```bash
codex
```

```
Add Stripe payments to the checkout, issue #42. Run orchestrator_agent.
```

Codex starts other agents only when asked. If the orchestrator cannot start one, ask Codex to run the agent it names.

Answer the gates by typing `Approve`, `Request changes` with what to fix, `Skip next` or `Stop pipeline`.

## Settings

The `model.` and `effort.` lines of `.kairos-cfg/config` do not work here. The other [settings](/customizing) do.

## Troubleshooting

| Problem | Solution |
|---|---|
| Agent not found | check that the `.toml` files hold `name`, `description` and `developer_instructions` |
| An agent cannot find `../skills/...` | check step 1, and the line about skills in `AGENTS.md` |
| It does not wait at a gate | check the last line of `AGENTS.md` |
| `AGENTS.md` seems ignored | ask Codex to summarise its current instructions |

[Layered Mode](/layered-mode) is not available in Codex.
