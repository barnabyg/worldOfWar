# GitHub Issues

Publish tickets and specs as [GitHub issues](https://github.com/barnabyg/worldOfWar/issues).
Prefer the connected GitHub app. Use `gh` from the repository root for unsupported operations.
Before filing the first issue in a session, verify that `gh repo view --json nameWithOwner`
returns `barnabyg/worldOfWar`. If the target differs, confirm it with the user before filing.

## Issue workflow

- Create an issue with `gh issue create --title "..." --body "..."`. For longer descriptions, use `--body-file <path>`.
- Read a ticket with `gh issue view <number> --json number,title,body,labels,comments`.
- Find open work with `gh issue list --state open`. Filter by `--label` as needed.
- Apply or remove [triage labels](triage-labels.md) with `gh issue edit <number> --add-label <label>` or `--remove-label <label>`.
- Explain the outcome with `gh issue comment <number> --body "..."` before running `gh issue close <number>`.

## Related work

Use native GitHub sub-issues and dependencies. With gh 2.94 or later, use
`gh issue edit <parent> --add-sub-issue <child>` for parentage and
`gh issue edit <child> --add-blocked-by <blocker>` for dependencies.
If those features are unavailable, put `Part of #<parent>` or `Blocked by: #<number>`
at the top of the child issue. Work is unblocked when all blockers are closed.

## Pull requests

**PRs as a request surface: no.**

Keep external pull requests out of the issue triage queue.
