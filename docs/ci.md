# CI

Every CI runs blinkplate the same way: get the history back to the base branch, install the tools, run, and keep the report. Pick your CI in the table below for a ready config.

| CI | Guide | Approve with |
|---|---|---|
| GitHub Actions | [GitHub Actions](./ci/github-actions.md) | pull request label, or trailer |
| GitLab CI | [GitLab](./ci/gitlab.md) | merge request label, or trailer |
| Buildkite | [Buildkite](./ci/buildkite.md) | pull request label, a `block` step, or trailer |
| Self-hosted runner, Linux or macOS machine, Docker host | [Self-hosted](./ci/self-hosted.md) | same as the CI that drives it |
| CircleCI, Jenkins, Bitbucket Pipelines, Azure Pipelines | [Other CI](./ci/others.md) | trailer, or a variable you set |

## The contract

Each guide is this contract in that CI's syntax:

1. **Get the history.** Fetch the full git history, or at least the base branch. blinkplate finds the merge-base of `--base` and `HEAD`, so a shallow clone without the base branch fails with exit code 2.
2. **Install dependencies.** Install your project and blinkplate with the lockfile.
3. **Get Chromium.** Run `playwright install --with-deps chromium`, or use the pinned image `mcr.microsoft.com/playwright:v1.65.2-noble`. The image tag must match the Playwright version blinkplate installs (`1.65.2`): check with `pnpm exec playwright --version`.
4. **Run.** `blinkplate run --base <base ref>`, such as `origin/main`.
5. **Keep the report.** Upload `blinkplate-report/` as an artifact on every run, pass or fail.
6. **Block the merge.** Make the job a required check, or the merge button ignores a red run.

```mermaid
flowchart LR
  fetch[fetch base branch] --> install[install deps and Chromium]
  install --> run["blinkplate run --base origin/main"]
  run --> report[blinkplate-report/]
  report --> artifact[CI artifact]
  run -- "exit 1 or 2" --> block[required check blocks merge]
```

| Exit code | Meaning |
|---|---|
| 0 | no change, or every change approved |
| 1 | a page is broken, or a change is not approved |
| 2 | setup error, such as a bad config, a missing base ref or an app that never started |

## Read the report

The report is a static folder: open `blinkplate-report/index.html` for the side-by-side comparison, or `report.md` for the table. Get it either way:

- **From CI.** Download the `blinkplate-report` artifact. Some CIs also show `report.md` in the run page or on the pull request.
- **Locally.** Run `blinkplate run --base main`, then `blinkplate open`.

```bash
pnpm blinkplate run --base main
pnpm blinkplate open
```

Locally, both sides render on your machine, so the comparison is as stable as in CI. Your screenshots can differ from CI's, but blinkplate never compares a screenshot from one machine with one from another.

To link the pull request comment to a hosted copy, pass `--report-url`: see [Hosting](./hosting.md).

## Approval in each CI

An intended change fails until someone approves it. Every CI can use the commit trailer, which needs no setup: `Blinkplate-Approved: yes` or `Blinkplate-Approved: home, pricing`.

The trailer takes the same values as `BLINKPLATE_APPROVED`: see [Approvals](./approvals.md).

To approve without a commit, set `BLINKPLATE_APPROVED` from something a reviewer controls:

| CI | Source | Variable or step |
|---|---|---|
| GitHub Actions | pull request label | `github.event.pull_request.labels.*.name` |
| GitLab CI | merge request label | `CI_MERGE_REQUEST_LABELS` |
| Buildkite | pull request label | `BUILDKITE_PULL_REQUEST_LABELS`, or a `block` step |
| CircleCI | a pipeline parameter | `<< pipeline.parameters.approved >>` |
| Jenkins | a build parameter | `params.BLINKPLATE_APPROVED` |
| Bitbucket Pipelines | commit trailer | no label variable |
| Azure Pipelines | commit trailer | no label variable |

Use `--no-manual` where the author of a commit mustn't approve it, such as a [coding agent](./ai-factories.md). The trailer and `BLINKPLATE_APPROVED` are then ignored.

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

It then prints the next steps: install blinkplate and Chromium, add pages, create the `blinkplate-approved` label, and make the job a required check. For any other CI, use `--ci none` and copy a config from its guide.
