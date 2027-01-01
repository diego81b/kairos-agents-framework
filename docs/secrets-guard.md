# Secrets

What an agent reads is sent to the model provider. So KAIROS agents never read passwords, keys or environment values.

Two things enforce it:

| | What it is | Where it works |
|---|---|---|
| **The rule** | written in every agent | every tool |
| **The guard** | checks each command before it runs, and refuses it | Claude Code, with the plugin |

## What the guard blocks

- Files that usually hold secrets: `.env`, `appsettings.json`, `Web.config`, `.npmrc`, `*.pem`, `id_rsa`, `.aws/credentials` and others
- Commands that print environment variables
- Commands that read a variable with a name that sounds like a secret

The full list is in the [`secrets-access` skill](/skills/secrets-access/SKILL).

**Example files are fine**: names such as `.env.example` or `appsettings.example.json` can be read.

## If it blocks something

You see a message that starts with `KAIROS secrets guard blocked this`. The agent looks for another way, for example checking only that the file exists. If it needs a value, it asks you for the part that is not secret.

The guard can also stop a harmless command, typically one with a wildcard that could match a secret file, such as `cat *.json`. Naming the files one by one solves it.

::: warning It applies to all your Claude Code sessions in the project
While the plugin is enabled, the guard is active in every session, not only in KAIROS runs.
:::

## What it cannot do

The guard is an extra protection, not a wall. It can miss:

- a secret written inside ordinary source code
- a file copied under another name, or a name built in pieces
- files read through an MCP server
- old versions of a secret file in the git history

If Node.js is missing or the guard fails, commands go through. The complete list of limits is in its [reference](/skills/secrets-access/hook).

With a manual install, or in another tool, only the written rule applies.

## If a secret was exposed

Change it. Nothing can take it back from the provider or from a conversation. If it was in the repository, remove it from the files and from the git history too.
