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

## Approving in the pull request

With `run --status`, blinkplate sets a `blinkplate` commit status instead of failing the job on a change. Approving or rejecting a page turns the status green or red within seconds, with no new capture and no commit. The setup is in [CI](./ci/github-actions.md#approve-in-the-pull-request).

```mermaid
flowchart LR
  run["run --status --comment"] --> pending["status: pending"]
  pending --> pick{"Who decides"}
  pick -->|ticks a box in the comment| decide["blinkplate decide"]
  pick -->|clicks in blinkplate open| open["open server"]
  decide --> out["status: success or failure"]
  open --> out
```

The comment lists `Approve <page>` and `Reject <page>` boxes for each changed page. The status becomes:

| State | When |
|---|---|
| `failure` | A page is broken, or any Reject box is ticked. Reject wins when both boxes of a page are ticked. |
| `pending` | A changed page has no decision, such as "2 changes await review". |
| `success` | Every changed page is approved, or nothing changed. |

Only people with admin, maintain or write access count. A new push creates a new run and resets the boxes, and ticks on a comment from an older commit are ignored. A broken page keeps the status red however the boxes are ticked.

In `blinkplate open`, Approve and Reject in the bottom panel tick the boxes in the comment and set the status for you. It reads the token from `GITHUB_TOKEN`, `GH_TOKEN` or `gh auth token`. A report made without `--status`, or without a posted comment, keeps the commit trailer flow above. A static report, such as a CI artifact, links to the pull request comment instead of offering buttons.

## Broken pages

No rule or person approves a broken page: fix the page, or the check stays red. A console error that isn't yours, such as a browser extension notice, can be ignored with `ignoreConsole`.
