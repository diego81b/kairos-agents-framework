# Setup by tool

KAIROS is a set of Markdown files that your AI tool loads as agents. The agents and the steps are the same everywhere. What changes is how the tool asks you questions, and a few extras.

| Tool | Questions | Install | Good to know |
|---|---|---|---|
| [Claude Code](./claude-code) | windows | one plugin | the full experience, recommended |
| [Kimi Code](./kimi-code) | windows | copy a ready pack | closest to Claude Code |
| [OpenCode](./opencode) | text menu | copy a ready pack | any model provider |
| [Cursor](./cursor) | text menu | copy the files | also reads a Claude Code setup |
| [VS Code](./vscode) | text menu | copy the files | needs GitHub Copilot |
| [JetBrains](./jetbrains) | text menu | copy the files | needs GitHub Copilot, in preview |
| [Codex CLI](./codex) | text menu | convert the files | agents are in TOML format |

With a **text menu** you answer by typing, for example `Approve`. Nothing else changes.

## Only in Claude Code

- Commands such as `/kairos:setup` and `/kairos:dashboard`
- Model and effort settings in `.kairos-cfg/config`
- The [secrets guard](/secrets-guard). Elsewhere only the written rule applies
- Token reports
- [Layered Mode](/layered-mode)

Everything else works in every tool: the gates, the autonomy dial, autopilot, profiles, QA plans, and the other [settings](/customizing).

## Three rules, in every tool

1. **Start the orchestrator as the main agent**, not from inside another chat, and not in the background. It needs you at the gates.
2. **Say what you want, not which agents to use.** It decides, and you correct it at the Start Gate.
3. **Copy `skills/` together with the agents.** The agents need both. The Claude Code plugin does it for you.

## Your editor

When you ask to open a report, KAIROS uses `code`. To use another editor, set the `KAIROS_EDITOR` variable, for example to `cursor` or `subl`.
