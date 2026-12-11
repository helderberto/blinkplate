# Approvals

Each page at each viewport gets one result:

| Result | When | Fails the check |
|---|---|---|
| broken | The new version has a problem: an HTTP status of 400 or more, an uncaught page error, a console error, a blank page, or a page that didn't load | yes, always |
| changed | Its pixels differ from the baseline and nothing approves it | yes |
| approved | Its pixels differ, and a rule or a person approves it | no |
| unchanged | Its pixels match the baseline | no |

A page the baseline couldn't render, such as a new route, counts as fully changed.

## Approval by rule

Set rules in `approve` in [the config](./configuration.md):

- `maxDiffRatio` approves a page whose share of changed pixels is at most this value. `0.001` lets one pixel in a thousand change, enough for sub-pixel noise.
- `pages` always approves changes to the listed pages, such as a changelog or a legal page that changes often.

Anti-aliasing differences are ignored before any rule applies.

## Approval by hand

Two ways approve every change on the branch:

- **A commit trailer.** Any commit between the baseline and `HEAD` that ends with the trailer:

  ```
  Restyle the pricing cards

  Blinkplate-Approved: yes
  ```

- **An environment variable.** `BLINKPLATE_APPROVED=1`. In GitHub Actions, set it from a pull request label: see [CI](./ci.md).

Look at the report before approving: the approval covers every changed page, not one.

`--no-manual` turns both off. Use it where the author of the commits mustn't approve them, such as a [coding agent](./ai-factories.md).

## Broken pages

No rule or person approves a broken page: fix the page, or the check stays red. A console error that isn't yours, such as a browser extension notice, can be ignored with `ignoreConsole`.
