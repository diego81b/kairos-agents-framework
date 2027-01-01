# Keeping token use down

Start with the first three. They cost nothing and change nothing in the result.

1. **One issue, one session.** Every turn rereads the whole conversation, so a long session pays for its past again and again.
2. **A short `CLAUDE.md`.** Every agent loads it. Move history and reference text into files that are read only when needed. This is usually the largest saving you control.
3. **Only the plugins and MCP servers the project uses.** Each one adds text to every turn.
4. **The Economy preset.** Run `/kairos:setup` and choose **Economy** for lighter models. Quality may drop, so compare a run or two.
5. **Fewer agents.** If you never need some of them, skip them in a [profile](/customizing#profiles-a-standing-pipeline-shape).

[Layered Mode](/layered-mode) does not save tokens.

## See what a run used

| To see | Type |
|---|---|
| each agent's model, tokens and largest context | `/kairos:usage --feature <folder>` |
| all your issues together | `/kairos:dashboard` |
| what your session carries before any work | `/context`, in a new session |

The same table is in `_usage.md`, in the folder of each run.

## What a session carries before any work

Measured on real runs:

| Item | Size | What lowers it |
|---|---|---|
| The orchestrator's own instructions | about 70K tokens | nothing on your side |
| Your `CLAUDE.md` files | 4K to 36K, for every agent | shorter files |
| The list of skills | about 10K | fewer plugins |
| MCP server instructions | 4K to 5K, for every agent | fewer servers |

## Compacting earlier

Claude Code summarises a long conversation when it reaches a limit, about 367K tokens by default. You can lower it:

```
/autocompact 300k
```

`/autocompact auto` restores the default. See [Claude Code's model configuration](https://code.claude.com/docs/en/model-config) for the other ways to set it.

We simulated it on 19 real sessions:

| Limit | Orchestrator tokens | All tokens, if the other agents compact too |
|---|---|---|
| 300K | 38% fewer | 20% fewer |
| 250K | 42% fewer | 27% fewer |
| 200K | 47% fewer | 32% fewer |

::: warning Do not go as low as 250K for a KAIROS run
In one real large run the orchestrator started at 174K, compacted at about 217K, and did so 31 times. The limit helps only when it sits well above what the session carries from the start.
:::

A summary can lose a detail. After changing the limit, compare two runs with `/kairos:usage`: tokens should drop, and the number of fixes should not grow.
