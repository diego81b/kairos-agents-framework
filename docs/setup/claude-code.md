# Claude Code

The recommended tool for KAIROS. Only here you get question windows, commands, the [secrets guard](/secrets-guard), token reports and [Layered Mode](/layered-mode).

You need [Claude Code](https://claude.com/claude-code) and a project. For Jira, GitLab or Bitbucket, see [Issue trackers](#issue-trackers).

## Install

```bash
claude plugin marketplace add diego81b/kairos-agents-framework
claude plugin install kairos@kairos-agents-framework
claude plugin enable kairos
```

The last command is needed: the plugin is installed turned off. Check with `claude plugin list`.

To update:

```bash
claude plugin update kairos
```

## Start a session

```bash
claude --agent kairos:orchestrator-agent
```

Then type your request. The [Quick start](/quick-start) shows what happens next.

::: warning Do not call it from an open chat
`@kairos:orchestrator-agent` inside a chat starts it as a helper. It loses the question windows, and it stops when the chat does. The same is true for the other agents you start by hand: use `claude --agent kairos:<name>`.
:::

**One issue, one session.** Close the session when the run is over. A long session costs more at every turn, and the orchestrator follows its rules less closely.

**To make it the default in a project**, for you only, add this to `.claude/settings.local.json`:

```json
{
  "agent": "kairos:orchestrator-agent"
}
```

## Settings worth a look

Everything works without them.

| To | Do |
|---|---|
| choose models and effort | `/kairos:setup`, then **Models** |
| skip or add the same agents every time | `/kairos:setup`, then **Pipeline profile and close-out answers** |
| have browser checks | [install a browser tool](/skills-mcp#browser-tools) |
| let agents read your documentation in Outline | [connect it](/skills-mcp#project-documentation-outline) |

All the settings are in [Settings](/customizing).

## Commands

| Command | What it does |
|---|---|
| `/kairos:setup` | models, effort and a standing pipeline |
| `/kairos:dashboard` | every issue on one page |
| `/kairos:usage` | model and tokens of each agent |
| `/kairos:view <file>` | one report as a web page |

Examples, and what else you can start yourself, are in [What you start yourself](/on-demand).

`/kairos:view` and publishing the dashboard need Claude Code's Artifacts turned on.

## Issue trackers

KAIROS reads the issue when you name it, such as `#42` or `PROJ-42`. It uses the tracker's own command line tool, already signed in:

| Tracker | Tool | Sign in with |
|---|---|---|
| GitLab | [`glab`](https://gitlab.com/gitlab-org/cli) | `glab auth login` |
| Jira | [`jira`](https://github.com/ankitpokhrel/jira-cli) | `jira init` |
| Bitbucket | `curl` and `jq` | an app password, in the `BITBUCKET_USER` and `BITBUCKET_TOKEN` variables |

Without one of these, paste the text of the issue in your request.

## Changing models

Use [`model.` and `effort.` lines](/customizing#models-and-effort). They need no copy of the agents and survive updates.

::: details Other ways, for special cases
**A full model name, or the model of your session.** The settings take only `opus`, `sonnet`, `haiku` and `fable`. For a name such as `claude-opus-5-6`, or `inherit`, you need your own copy of the agents: `/kairos:setup`, **Advanced**, creates it. Updates no longer reach those copies.

**One model for all the agents.** In `settings.json`:

```json
{
  "env": {
    "CLAUDE_CODE_SUBAGENT_MODEL": "sonnet",
    "CLAUDE_CODE_SUBAGENT_MODEL_FORCE": "1"
  }
}
```

It also covers design and security review, and turns off the lines in the settings file.

**The orchestrator** uses Opus. A `--model` option on the command that starts the session wins over it, even when a launcher or an IDE adds it. Check with `/status`.
:::

## Manual install

Choose this only to change the agents themselves. You will have to repeat the copy at every update.

```bash
# from your project folder
mkdir -p .claude/agents/team .claude/commands/kairos
cp path/to/kairos/agents/*.md .claude/agents/
cp path/to/kairos/agents/team/*.md .claude/agents/team/
cp -r path/to/kairos/skills .claude/skills
cp path/to/kairos/commands/*.md .claude/commands/kairos/
```

- Names lose the prefix: `claude --agent orchestrator-agent`.
- The secrets guard is not active. Only the written rule is.
- `/kairos:usage` and `/kairos:dashboard` do not work. Run `node path/to/kairos/scripts/usage.mjs` or `dashboard.mjs` instead.

## Troubleshooting

| Problem | Solution |
|---|---|
| Agents do not appear after the install | `claude plugin enable kairos`, then start a new session |
| Questions appear as plain text instead of windows | the orchestrator was called from a chat. Exit and start it with `claude --agent kairos:orchestrator-agent` |
| The orchestrator disappears halfway | same cause. Start it as above and name the same issue: the run resumes |
| An agent I expected did not run | the Start Gate shows the rule. Type `add <agent>` to force it. A pipeline saved in the issue wins over the rules |
| An agent uses the wrong model | see the models printed at the Start Gate, then [Troubleshooting](/customizing#troubleshooting) in Settings |
| The orchestrator does not use Opus | something adds `--model` when the session starts. Remove it, or use `--model opus` |
| No `.kairos/` folder | the session did not start with the orchestrator, or stopped before the run began |
| Commands are blocked by the secrets guard | see [If it blocks something](/secrets-guard#if-it-blocks-something) |
| Claude asks the same question twice | the plugin refuses a question whose recommended answer is not listed first, and Claude asks it again in order. Just answer |
