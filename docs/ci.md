# CI

blinkplate needs three things from CI: the git history back to the base branch, a Chromium that Playwright can run, and a place to keep the report.

## Set up with init

From the project root:

```bash
blinkplate init [--ci github|buildkite|none] [--force]
```

`init` reads the lockfile and `package.json` scripts, then writes the files below. It reports each as created, skipped (exists) or overwritten, and never overwrites without `--force`.

| File | When |
|---|---|
| `blinkplate.config.json` | always: setup, start, url and a `home` page |
| `.gitignore` | always: adds `blinkplate-report/` once |
| `.github/workflows/blinkplate.yml` | `--ci github` (default) |
| `.buildkite/blinkplate.yml` | `--ci buildkite` |

It then prints the next steps: install blinkplate and Chromium, add pages, create the `blinkplate-approved` label, and make the job a required check. The sections below show what the files contain.

## GitHub Actions

Add `.github/workflows/blinkplate.yml`:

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

Then:

1. Create the label once: `gh label create blinkplate-approved --description "Visual changes reviewed"`.
2. Make the `blinkplate` job a required status check in the branch protection of `main`. Without that, a red check doesn't block the merge.

`fetch-depth: 0` gives the job the history it needs to find the merge-base. Adding or removing the label re-runs the job, which then passes or fails with the new approval.

`blinkplate comment` posts `report.md` on the pull request and updates the same comment on the next push. It needs `pull-requests: write`, and `GITHUB_TOKEN` from the workflow. On pull requests from forks the token is read-only, so the step fails with a clear error: keep it out of fork workflows, or use the job summary.

When you host the report, pass its address so the comment links to it:

```yaml
      - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --report-url "https://example.github.io/web/pr-${{ github.event.pull_request.number }}/"
```

See [Hosting](./hosting.md) for where to put the folder.

### Comment as a bot

The comment comes from whoever owns the token. With `github.token` it shows as `github-actions[bot]`. For a `blinkplate[bot]` name, create a GitHub App with the `Pull requests: write` permission, install it on the repo, and store its ID and private key as secrets:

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

`run --comment` posts the comment after the comparison, and only when `GITHUB_TOKEN` or `GH_TOKEN` is set. Without a token it skips with a note, and a failed post never changes the exit code.

To review a change, open the run's summary for the table, and download the `blinkplate-report` artifact for the side-by-side comparison.

## Other CI

Any CI works the same way: fetch the base branch, install Chromium, run, keep the folder.

Buildkite:

```yaml
steps:
  - label: blinkplate
    command:
      - pnpm install --frozen-lockfile
      - pnpm exec playwright install --with-deps chromium
      - git fetch origin "$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
      - pnpm blinkplate run --base "origin/$BUILDKITE_PULL_REQUEST_BASE_BRANCH" --comment
    artifact_paths: blinkplate-report/**/*
```

To get the comment, set `GITHUB_TOKEN` as a Buildkite secret: a fine-grained token or a GitHub App token with `Pull requests: write`. blinkplate reads the repo from `BUILDKITE_REPO` and the pull request from `BUILDKITE_PULL_REQUEST`.

GitLab CI:

```yaml
blinkplate:
  image: mcr.microsoft.com/playwright:v1.65.2-noble
  script:
    - corepack enable && pnpm install --frozen-lockfile
    - git fetch origin "$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
    - pnpm blinkplate run --base "origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
  artifacts:
    when: always
    paths: [blinkplate-report/]
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
```

Set `BLINKPLATE_APPROVED=1` from whatever your CI offers for a reviewer's sign-off, or rely on commit trailers.

## Locally

```bash
pnpm blinkplate run --base main
pnpm blinkplate open
```

Both sides render on your machine, so the comparison is as stable as in CI. Your screenshots can differ from CI's, but blinkplate never compares a screenshot from one machine with one from another.
