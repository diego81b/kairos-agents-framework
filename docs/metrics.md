# Quality

KAIROS is built for quality, not for speed. It gives you fewer unreviewed decisions, not fewer hours.

You will find no "40% faster" here. Speed depends on your code, your team and the change, so a general number would be marketing. This page says what KAIROS enforces, and how to measure it on your own work.

## What it enforces

| Guarantee | How |
|---|---|
| Nothing important passes unseen | a gate after every step. The ones that continue on their own do so only when clean, and say it |
| Every risk gets its own answer | risks and findings are settled one by one, then logged |
| Requirements are not lost | each criterion has a number, which the code, the tests and the reviews refer to |
| The author does not judge the work | separate agents review the code, with a clean context |
| Tests mean something | a reviewer checks that they would fail if the behaviour broke |
| Findings have evidence | file and line, never a bare opinion |
| Security is tested as an attacker would | with a concrete attack for each weakness |
| What tests cannot see is planned | a short list of checks for a person, where people test by hand |
| Nothing disappears at the end | open questions and constraints are shown before the run closes |
| You can look back | every decision is in a file |

## What it does not promise

- **To save time.** Gates take your attention on purpose.
- **To be right without you.** The result is a strong draft with a record of what was checked.
- **A number.** Measure it on your own work.

## Measure it yourself

Compare similar changes, with and without KAIROS, for four to six weeks.

| What | Where to find it |
|---|---|
| Review rounds before the merge | your repository |
| Bugs found after the merge | your tracker |
| Commits made only to answer a review | your repository |
| Criteria with a test | `_tracking.md` |
| Questions still open at the release | `_tracking.md` |
| Tokens by size | the [dashboard](/dashboard) |
