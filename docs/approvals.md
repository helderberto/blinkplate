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

## Review from the CI artifact

When the report is not hosted, run `blinkplate review` on the pull request URL. It uses the `gh` CLI to download the newest `blinkplate-report` artifact for the head commit, serves it and opens your browser.

```bash
npx blinkplate review https://github.com/acme/web/pull/12
```

With a report made by `run --status --comment`, Approve and Reject tick the comment and set the `blinkplate` check, using your `GITHUB_TOKEN`, `GH_TOKEN` or `gh auth token`. Without it, approvals commit a trailer to the current branch.

`review` also takes a folder, such as an unzipped artifact: `npx blinkplate review ./blinkplate-report`. Add `--no-browser` to print the URL only, `--port` to change it, and `--artifact` for another artifact name. `gh` must be installed and logged in for a URL.

## Approving in the pull request

With `run --status`, your decision is what blocks or unblocks the merge. blinkplate posts a `blinkplate` commit status on the pull request, and branch protection requires it.

Approve a change and the check turns green; reject it and the check turns red. No capture re-runs and no commit is needed. The setup is in [GitHub Actions](./ci/github-actions.md#approve-in-the-pull-request).

### What each decision does to the merge

| You do | The `blinkplate` check | The merge |
|---|---|---|
| Nothing yet, with changes to review | pending: "2 changes await review" | blocked until every change is decided |
| Approve every changed page | success: "All changes approved" | unblocked |
| Reject any page | failure: "Rejected: pricing" | blocked until a new push fixes it |
| Tick both boxes of one page | failure: Reject wins | blocked |
| Anything, while a page is broken | failure: "Broken: checkout" | blocked until the page is fixed |

The check only blocks the merge when branch protection on `main` requires the `blinkplate` status context. Without that rule, the status is a signal, not a gate.

### An example

1. A pull request changes the home and pricing pages. `run --status --comment` posts the report comment with an Approve and a Reject box per page, and the check shows pending. The Merge button stays disabled.
2. You open the report, tick **Approve home** and **Approve pricing** in the comment. Within seconds the check turns green and the pull request can merge.
3. You change your mind about pricing and tick **Reject pricing**. The check turns red: "Rejected: pricing". The merge is blocked again.
4. The author fixes pricing and pushes. A new run posts fresh, unticked boxes for the new commit, and the check is pending again.

```mermaid
flowchart LR
  run["run --status --comment"] --> pending["pending: merge blocked"]
  pending -->|approve every page| success["success: merge unblocked"]
  pending -->|reject a page| failure["failure: merge blocked"]
  success -->|reject a page| failure
  failure -->|new push| pending
```

### Where you decide

- **In the pull request comment.** Tick the boxes. The `blinkplate decide` workflow sees the edit and sets the check.
- **In `blinkplate open` or `blinkplate review`.** Approve and Reject in the bottom panel tick the same boxes and set the check for you. It reads the token from `GITHUB_TOKEN`, `GH_TOKEN` or `gh auth token`.

A static report, such as a CI artifact, links to the pull request comment instead of offering buttons. A report made without `--status`, or without a posted comment, keeps the commit trailer flow above.

### Who counts

- Only people with admin, maintain or write access change the check. Ticks from anyone else are ignored.
- Only blinkplate's own comment counts: one written by a bot, or by someone with write access. A look-alike comment from anyone else is ignored.
- Ticks on a comment from an older commit are ignored.

## Broken pages

No rule or person approves a broken page: fix the page, or the check stays red. A console error that isn't yours, such as a browser extension notice, can be ignored with `ignoreConsole`.
