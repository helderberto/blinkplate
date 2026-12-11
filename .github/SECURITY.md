# Security policy

blinkplate runs in CI with a token that can comment on pull requests, and `blinkplate open` serves a local page that can commit approvals. A way to misuse either is a security problem.

## Supported versions

Only the latest release gets security fixes. blinkplate is before 1.0.0, and each push to main cuts a release, so a fix ships as soon as it merges.

## Report a vulnerability

Don't open a public issue. [Report it privately](https://github.com/helderberto/blinkplate/security/advisories/new) through GitHub instead.

Say what you found, how to reproduce it, and what it lets an attacker do. I'll reply as soon as I can, and we'll agree on when to disclose it once a fix is out.

## What counts

These are in scope:

- The `blinkplate open` server reachable from outside your machine, or approving changes without the token it injects into the report.
- A token leaking into logs, `report.md`, the HTML report or the pull request comment.
- Page content (a page name, a console message, an error) running as script in the HTML report.
- An approval counted from someone who can't approve: a manual approval passing under `--no-manual`, or a broken page passing at all.

These are known limits, not vulnerabilities:

- blinkplate runs the `setup`, `build` and `start` commands from your config, on the base and on the pull request. CI runs the pull request's code, as it does for your tests.
- Screenshots show whatever your pages render. Don't publish a report of pages that display secrets.
- Anyone who can push a commit can write an approval trailer. Use `--no-manual` where an agent pushes.
