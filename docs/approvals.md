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

Two ways approve changes on the branch, every page or only the ones you name:

- **A commit trailer.** Any commit between the baseline and `HEAD` that ends with the trailer:

  ```
  Restyle the pricing cards

  Blinkplate-Approved: pricing
  ```

- **An environment variable.** `BLINKPLATE_APPROVED=pricing`. Set it from a pull request label or another reviewer action: see [CI](./ci.md#approval-in-each-ci).

The value is `yes` or `all` (the variable also takes `1`) to approve every changed page, or a comma-separated list of page names, such as `home, pricing`, to approve those pages at every viewport. Several trailers, and the variable, add up.

Look at the report before approving. `Blinkplate-Approved: yes` covers every changed page, not one.

`--no-manual` turns both off. Use it where the author of the commits mustn't approve them, such as a [coding agent](./ai-factories.md).

## Approving from the report

Changed pages in the report have a checkbox. Tick the pages you accept, then:

- **In `blinkplate open`,** click **Approve selected**. blinkplate adds an empty commit to the current branch with message `chore: approve visual changes` and the trailer, for example `Blinkplate-Approved: home, pricing`. Push it to re-run CI. Only changed pages can be approved, and only from the page `open` served, not from another site.
- **In a static report,** such as a CI artifact, the page shows the `git commit` command for the ticked pages, with a **Copy command** button. Run it in your checkout.

## Broken pages

No rule or person approves a broken page: fix the page, or the check stays red. A console error that isn't yours, such as a browser extension notice, can be ignored with `ignoreConsole`.
