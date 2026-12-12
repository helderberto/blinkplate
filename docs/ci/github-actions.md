# GitHub Actions

Run blinkplate on every pull request, approve changes with a label, and block the merge with a required check. [CI](../ci.md) lists what every CI needs.

## Workflow

Add `.github/workflows/blinkplate.yml`, or write it with `blinkplate init`:

```yaml
name: blinkplate

on:
  pull_request:
    types: [opened, synchronize, reopened, labeled, unlabeled]

permissions:
  contents: read
  pull-requests: write

jobs:
  blinkplate:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: pnpm/action-setup@ea17c68df8912ef543352723c149a84f56e3d413 # v6.1.0
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .tool-versions
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec playwright install --with-deps chromium
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF"
        env:
          BLINKPLATE_APPROVED: ${{ contains(github.event.pull_request.labels.*.name, 'blinkplate-approved') && '1' || '' }}
      - if: always()
        run: cat blinkplate-report/report.md >> "$GITHUB_STEP_SUMMARY"
      - if: always()
        run: pnpm blinkplate comment
        env:
          GITHUB_TOKEN: ${{ github.token }}
      - if: always()
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: blinkplate-report
          path: blinkplate-report
```

`fetch-depth: 0` gives the job the history it needs to find the merge-base. The `pnpm/action-setup` step reads the version from `packageManager` in `package.json`.

## Approve with a label

A label approves every changed page. Create it once:

```bash
gh label create blinkplate-approved --description "Visual changes reviewed"
```

The workflow listens for `labeled` and `unlabeled`, so adding or removing the label re-runs the job, which then passes or fails with the new approval. To approve named pages instead, use a [commit trailer](../approvals.md).

## Approve in the pull request

Make approving a change as quick as ticking a box. `run --status` posts a `blinkplate` commit status on the pull request head, and a second workflow updates it when someone decides. No capture re-runs and no server is needed.

```mermaid
sequenceDiagram
  participant PR as pull_request workflow
  participant C as PR comment
  participant R as reviewer
  participant D as issue_comment workflow
  PR->>C: report and unticked boxes
  PR->>PR: status pending
  R->>C: ticks Approve or Reject
  C->>D: edited
  D->>PR: status success or failure
```

**1. Run on the pull request.** In the [workflow](#workflow), add `statuses: write` to `permissions`:

```yaml
permissions:
  contents: read
  pull-requests: write
  statuses: write
```

Then replace the run and comment steps with one:

```yaml
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --status --comment
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

With `--status`:

- The status goes on the pull request head sha, not the merge commit that `GITHUB_SHA` holds (on Buildkite it is `BUILDKITE_COMMIT`).
- A broken page sets `failure` and exits 1. Changed pages that nobody approved set `pending` and exit 0, because the status gates the merge. A setup error exits 2.
- The status links to the pull request comment, or to `--report-url` when there is no comment.
- The comment gets an `Approve <page>` and a `Reject <page>` box per changed page.

**2. Decide on a comment edit.** Add `.github/workflows/blinkplate-decide.yml`:

```yaml
name: blinkplate decide

on:
  issue_comment:
    types: [edited]

permissions:
  statuses: write

jobs:
  decide:
    if: github.event.issue.pull_request
    runs-on: ubuntu-latest
    steps:
      - run: npx blinkplate decide
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

`issue_comment` workflows run from the default branch with a write token, so this job must never check out or run code from the pull request, and has no checkout step. `decide` reads only the event file, and does nothing unless:

- the comment holds the blinkplate state marker;
- the comment was written by a bot, or by someone with write access;
- the editor has admin, maintain or write access to the repository;
- the marker commit is still the pull request head.

**3. Require the status.** In the branch protection of `main`, require the `blinkplate` status context instead of the job (see [Make it a required check](#make-it-a-required-check)). The check then stays pending until every change is decided.

## Monorepos

Give each app its own job or workflow, config and report folder. Run `blinkplate` from the app folder, or pass `--config apps/web/blinkplate.config.json` from the root. The commands in the config run from where you start blinkplate. `--name web` keeps the apps from sharing a check and a comment.

```yaml
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --out blinkplate-report-web --name web --status --comment
        working-directory: apps/web
        env:
          GITHUB_TOKEN: ${{ github.token }}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: blinkplate-report-web
          path: apps/web/blinkplate-report-web
```

With `--name web`:

- the status context is `blinkplate/web`, and `decide` sets it from that app's comment;
- the comment is headed `## blinkplate: web`, and each app keeps its own comment;
- `blinkplate review <PR URL> --name web` downloads the artifact `blinkplate-report-web`.

Upload each app's report as `blinkplate-report-<name>`, and require each `blinkplate/<name>` context in the branch protection. A name may hold letters, digits, `-` and `_`. Without `--name` the context stays `blinkplate`.

## Make it a required check

Without this step, a red check doesn't block the merge. In the branch protection or ruleset of `main`, require the status check `blinkplate`, the job name. The check must have run once before GitHub lists it.

## See the report

Three places, from quickest to fullest:

- **Job summary.** The `GITHUB_STEP_SUMMARY` step shows the table on the run page.
- **Pull request comment.** `blinkplate comment` posts `report.md` and updates the same comment on the next push. It needs `pull-requests: write` and `GITHUB_TOKEN`.
- **Artifact.** Download `blinkplate-report` for the side-by-side comparison, or host it: see [Hosting](../hosting.md).

To open the artifact in one command, run `npx blinkplate review https://github.com/<owner>/<repo>/pull/<number>`. It needs the `gh` CLI, logged in. The comment shows this line when the report is not hosted. See [Review from the CI artifact](../approvals.md#review-from-the-ci-artifact).

To post the comment from the `run` step, add `--comment`. It posts only when `GITHUB_TOKEN` or `GH_TOKEN` is set. Without a token it skips with a note, and a failed post never changes the exit code.

```yaml
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --comment
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

To link the comment to a hosted report, pass its address:

```yaml
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --report-url "https://example.github.io/web/pr-${{ github.event.pull_request.number }}/"
```

### Show the images in the comment

A comment can only show images that have an address, and an artifact has none. Add `--images` to push the Baseline, New and Diff images of changed and broken pages to a `blinkplate-images` branch. The comment then shows them above the Approve and Reject boxes.

```yaml
permissions:
  contents: write
  pull-requests: write
  statuses: write
# ...
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --status --comment --images
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

- Each pull request and app has its own folder on the branch, so parallel jobs don't overwrite each other.
- The images link to the exact commit, so an older comment keeps its images.
- The branch grows with every run. Delete it now and then; the next run creates it again.
- If the push fails, as on a fork, the comment links the artifact instead.

## Comment as a bot

The comment comes from whoever owns the token. With `github.token` it shows as `github-actions[bot]`.

For a `blinkplate[bot]` name, create a GitHub App with the `Pull requests: write` permission, install it on the repo, and store its ID and private key:

```yaml
      - id: app
        uses: actions/create-github-app-token@f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc # v3.4.0
        with:
          app-id: ${{ vars.BLINKPLATE_APP_ID }}
          private-key: ${{ secrets.BLINKPLATE_APP_KEY }}
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --comment
        env:
          GITHUB_TOKEN: ${{ steps.app.outputs.token }}
```

## Pull requests from forks

On a `pull_request` from a fork, GitHub gives the job a read-only `GITHUB_TOKEN` and no secrets. The comment step fails with a clear error, and the label can only be set by someone with triage access.

Keep `comment` and `--comment` out of fork workflows, and read the job summary and artifact instead. Don't switch to `pull_request_target` to get write access: it runs with secrets, and blinkplate runs the pull request's code.

## Merge queues

A merge queue only runs workflows that listen to `merge_group`. Without it, the required check never reports and the queue stalls. The event has no pull request, so there is no label and no `GITHUB_BASE_REF`.

```yaml
on:
  pull_request:
    types: [opened, synchronize, reopened, labeled, unlabeled]
  merge_group:
```

Compare against the base commit of the group, and post the comment only on pull requests:

```yaml
      - if: github.event_name == 'pull_request'
        run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF"
        env:
          BLINKPLATE_APPROVED: ${{ contains(github.event.pull_request.labels.*.name, 'blinkplate-approved') && '1' || '' }}
      - if: github.event_name == 'merge_group'
        run: pnpm blinkplate run --base "$BASE_SHA"
        env:
          BASE_SHA: ${{ github.event.merge_group.base_sha }}
      - if: always() && github.event_name == 'pull_request'
        run: pnpm blinkplate comment
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

In the queue only the commit trailer can approve a change, so approve with `blinkplate open` before you enqueue. As an alternative, skip the queue run: a job skipped by an `if` counts as passed for a required check.

## Use the Playwright image

To skip the Chromium install, run the job in the pinned image and drop the `playwright install` step. See the [Playwright CI guide](https://playwright.dev/docs/ci) for the `container` options.

The image has no Corepack, so install pnpm with `npm install -g pnpm` first.
