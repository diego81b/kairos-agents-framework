# Quick start

From nothing to a first run, in Claude Code. For another tool, start from its [setup page](/setup/).

## 1. Install

```bash
claude plugin marketplace add diego81b/kairos-agents-framework
claude plugin install kairos@kairos-agents-framework
claude plugin enable kairos
```

Check with `claude plugin list`: KAIROS must show as enabled.

## 2. Start the orchestrator

From your project folder:

```bash
claude --agent kairos:orchestrator-agent
```

::: warning Start it this way, not from an open chat
Typing `@kairos:orchestrator-agent` inside a chat runs it as a helper of that chat. It then loses the question windows, and it stops when the chat does. Close the chat and use the command above.
:::

## 3. Say what you want

Write the request, with the issue number if there is one. Do not list agents: KAIROS works out which ones are needed.

```
#42 add a "remember me" option to the login page
```

Choose something small for the first run.

## 4. Answer the questions

<Flow label="What happens in a first run" :steps="[
  'you | First questions | Ignore .kairos/ in git? Gates or autopilot? Which areas?',
  'run | Measure | An agent reads the code the change touches.',
  'you | Start Gate | The pipeline, and why. Start it or change it.',
  'auto | Build and review | Stops only for a decision.',
  'you | Close | Read the summary, review the diff.'
]" />

Each question marks one answer `(Recommended)`, listed first, with the reason. For a first run the recommended answers are fine.

You can also type instead of choosing: a question, a correction such as `skip documentation-agent`, or `open` to read the full report.

## 5. Look at the result

- **The code** is in your working tree, not committed. Review it and commit it yourself.
- **The story of the run** is in `.kairos/<issue>/_tracking.md`: what was done, what was decided and by whom.

## Good to know

- **One issue, one session.** Close the session at the end and open a new one for the next issue. It keeps the context small.
- **You can stop at any time.** Name the same issue in a new session and the run resumes.
- **You choose how much it asks.** See [the autonomy dial](/customizing#fewer-questions-the-autonomy-dial).

## Next

- [Use cases](/use-cases): made-up issues, and what could happen with each
- [How a run works](/how-it-works): steps and gates, in diagrams
- [What you start yourself](/on-demand): commands and agents that never run on their own
