# Buildkite

Run blinkplate as a pipeline step, keep the report as an artifact and an annotation, and block the merge with a required status in GitHub. [CI](../ci.md) lists what every CI needs.

## Pipeline step

Add `.buildkite/blinkplate.yml`, or write it with `blinkplate init --ci buildkite`. This version keeps the report even when the run fails:

```yaml
steps:
  - label: blinkplate
    key: blinkplate
    timeout_in_minutes: 20
    command: |
      pnpm install --frozen-lockfile
      pnpm exec playwright install --with-deps chromium
      git fetch origin "$$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
      case ",$$BUILDKITE_PULL_REQUEST_LABELS," in
        *,blinkplate-approved,*) export BLINKPLATE_APPROVED=1 ;;
      esac
      status=0
      pnpm blinkplate run --base "origin/$$BUILDKITE_PULL_REQUEST_BASE_BRANCH" --comment || status=$$?
      buildkite-agent artifact upload "blinkplate-report/**/*"
      buildkite-agent annotate --style "$$([ $$status -eq 0 ] && echo success || echo error)" --context blinkplate < blinkplate-report/report.md
      exit $$status
```

- **Why a script.** Buildkite stops a command list at the first failure, so the upload would never run after a red `blinkplate run`. The script saves the exit code, uploads, then exits with it.
- **Why `$$`.** Buildkite replaces `$VAR` in the YAML when it uploads the pipeline. `$$VAR` reaches the shell as `$VAR`, so the step reads the values of its own build.
- **History.** The agent's checkout holds the history, and `git fetch origin <base>` brings the base branch up to date. If you set shallow clone flags on the agent, unshallow the clone first.
- **Chromium.** `--with-deps` needs root. Without root, or to skip the install, see [Self-hosted](./self-hosted.md) for the Playwright image.
- **Pull requests only.** `BUILDKITE_PULL_REQUEST_BASE_BRANCH` is empty outside a pull request build. Turn on **Build when pull request is opened or updated** in the pipeline's GitHub settings.

## Report

`artifact upload` stores the folder in the build's Artifacts tab, where you open `blinkplate-report/index.html`. Quote the glob so the shell doesn't expand it, and use `**` to include subfolders.

`annotate` reads `report.md` from standard input and shows the table at the top of the build page. The body can be up to 1 MiB. With a fixed `--context`, a re-run replaces the annotation instead of adding another.

To review the artifact locally, download it, then serve it:

```bash
buildkite-agent artifact download "blinkplate-report/**/*" .
npx blinkplate review ./blinkplate-report
```

Or download the files from the build's Artifacts tab into a folder. The comment shows this line when the report is not hosted.

To link the annotation to the images, host the folder and pass `--report-url`: see [Hosting](../hosting.md).

## Comment on the pull request

`--comment` posts `report.md` on the GitHub pull request, and updates the same comment on the next push. blinkplate reads the repository from `BUILDKITE_REPO` and the pull request number from `BUILDKITE_PULL_REQUEST`.

It needs a `GITHUB_TOKEN`, or `GH_TOKEN`: a fine-grained token or a GitHub App token with `Pull requests: write`. Store it in Buildkite secrets and map it to the step:

```yaml
    secrets:
      GITHUB_TOKEN: BLINKPLATE_GITHUB_TOKEN
```

Place `secrets` on the same step as `command`. It needs agent 3.106.0 or later.

Without a token the comment is skipped with a note, and a failed post never changes the exit code. For a repository that is not on GitHub.com, `BUILDKITE_REPO` is not enough: see [Other CI](./others.md).

## Approve changes

Pick one. The commit trailer works without setup: see [Approvals](../approvals.md).

**A pull request label.** The step above sets `BLINKPLATE_APPROVED=1` when `BUILDKITE_PULL_REQUEST_LABELS`, a comma-separated list, includes `blinkplate-approved`.

Create the label in GitHub, add it, then rebuild the pull request so the build sees the new labels.

**A `block` step.** A reviewer picks the approval before the run starts. The select field stores its value as build meta-data:

```yaml
steps:
  - block: Approve visual changes?
    key: approval
    fields:
      - select: Approve
        key: approved
        default: none
        options:
          - label: No approval
            value: none
          - label: Approve every change
            value: all
  - label: blinkplate
    depends_on: approval
    command: |
      case "$$(buildkite-agent meta-data get approved --default none)" in
        all) export BLINKPLATE_APPROVED=all ;;
      esac
      pnpm blinkplate run --base "origin/$$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
```

Every build waits for someone to unblock it, so use the label unless you want that gate. Keep the install, upload and annotate lines from the first step.

## Approve in the pull request

Run `blinkplate run --base ... --status --comment` in the Buildkite step with a `GITHUB_TOKEN` that has `Pull requests: write` and `Commit statuses: write`. The status is posted from Buildkite on `BUILDKITE_COMMIT`. Buildkite cannot see comment edits, so `decide` still needs the small `issue_comment` workflow on GitHub: see [Approve in the pull request](./github-actions.md#approve-in-the-pull-request). Require the `blinkplate` status context there, not the Buildkite step.

## Block the merge

Buildkite reports a commit status named `buildkite/<pipeline-slug>` on the pull request. In the branch protection or ruleset of `main`, require that status check. Without it, a red build doesn't stop the merge.

Don't make the commit status conditional if you require it: a status that never appears keeps the pull request waiting.

For pull requests from forks, leave **Allow builds from third-party forked repositories** off, because fork code can read your agent's secrets.
