# Hosting the report

The report is a static folder: `index.html`, `report.md`, `result.json` and PNGs, all linked with relative paths. Put it on any static host, under any sub-path, and it works. blinkplate has no cloud.

```mermaid
flowchart LR
  run["blinkplate run --report-url URL"] --> folder[blinkplate-report/]
  folder --> host[static host]
  folder --> comment["blinkplate comment"]
  comment --> pr[pull request comment]
  pr -->|links to| host
```

Pass `--report-url` with the address the folder will have. `report.md` then links to `index.html`, and shows the baseline, the new version and the diff of each changed or broken page as images, so the pull request comment shows what changed. Without it, `report.md` links the CI run to download the report, or names the local folder outside CI.

`blinkplate comment` posts `report.md` on the pull request as one sticky comment, and updates that same comment on each push. See [GitHub Actions](./ci/github-actions.md).

## GitHub Pages

One `gh-pages` branch, one folder per pull request: `pr-<n>/`. Turn on Pages for the branch in the repository settings once. Pages on a private repository needs a paid plan: use another host or the artifact fallback below.

```yaml
permissions:
  contents: write
  pull-requests: write

steps:
  # ...checkout, install, then:
  - run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF" --report-url "$REPORT_URL"
    env:
      REPORT_URL: https://${{ github.repository_owner }}.github.io/${{ github.event.repository.name }}/pr-${{ github.event.pull_request.number }}/
  - if: always()
    env:
      PR: ${{ github.event.pull_request.number }}
    run: |
      git clone --depth 1 --branch gh-pages "https://x-access-token:${{ github.token }}@github.com/${GITHUB_REPOSITORY}.git" pages \
        || { git init pages && git -C pages checkout -b gh-pages; }
      rm -rf "pages/pr-${PR}"
      cp -r blinkplate-report "pages/pr-${PR}"
      git -C pages add -A
      git -C pages -c user.name=blinkplate -c user.email=blinkplate@users.noreply.github.com commit -m "blinkplate: pr-${PR}" || exit 0
      git -C pages push "https://x-access-token:${{ github.token }}@github.com/${GITHUB_REPOSITORY}.git" gh-pages
```

Use `actions/checkout` with `persist-credentials: false` as in [GitHub Actions](./ci/github-actions.md): the push above passes the token only for that command. Delete `pr-<n>/` when the pull request closes if you want the branch to stay small.

## Any static host or bucket

Upload the folder to a path that holds the pull request number, then give `--report-url` that path:

```bash
pnpm blinkplate run --base origin/main --report-url "https://reports.example.com/pr-123/"
aws s3 sync blinkplate-report s3://bucket/pr-123/
```

Netlify, Cloudflare Pages, Vercel, GCS and an nginx folder work the same way. Screenshots show your app, so put the host behind the same access control as the app when the app is private.

## Buildkite

Keep the folder as an artifact. Buildkite serves artifacts to signed-in users, with the job's artifact URL as the base:

```yaml
steps:
  - label: blinkplate
    command: pnpm blinkplate run --base "origin/$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
    artifact_paths: blinkplate-report/**/*
```

Buildkite artifact links include the job id, which `run` can't know. Run without `--report-url`, or upload the artifacts to a bucket and pass that URL.

## GitLab

GitLab Pages needs a `pages` job on the default branch. For merge requests, use job artifacts: browse them from the job page, and `index.html` works from there because its paths are relative.

```yaml
blinkplate:
  script:
    - pnpm blinkplate run --base "origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
  artifacts:
    when: always
    paths: [blinkplate-report/]
```

`blinkplate comment` talks to GitHub only.

## No hosting

Skip `--report-url`. The comment still shows the table, and reviewers download the `blinkplate-report` artifact from the run and open `index.html` locally.
