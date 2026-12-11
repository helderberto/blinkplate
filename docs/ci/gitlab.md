# GitLab CI

Run blinkplate in merge request pipelines, approve changes with a label, and block the merge until the pipeline passes. [CI](../ci.md) lists what every CI needs.

## Pipeline

Add the job to `.gitlab-ci.yml`:

```yaml
blinkplate:
  image: mcr.microsoft.com/playwright:v1.65.2-noble
  variables:
    GIT_DEPTH: 0
  script:
    - npm install -g pnpm
    - pnpm install --frozen-lockfile
    - git fetch origin "$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
    - pnpm blinkplate run --base "origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
  artifacts:
    when: always
    expose_as: blinkplate report
    paths:
      - blinkplate-report/
    expire_in: 1 week
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event" && $CI_MERGE_REQUEST_LABELS =~ /(^|,)blinkplate-approved(,|$)/
      variables:
        BLINKPLATE_APPROVED: "1"
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
```

- **Image.** The Playwright image has Chromium, so no install step. Its tag must match the Playwright version of blinkplate: see [CI](../ci.md). The image has Node but no Corepack, so `npm install -g pnpm` adds pnpm. Pin the version to your `packageManager`.
- **History.** `GIT_DEPTH: 0` clones the full history. GitLab's default depth is 20 on new projects, which can miss the merge-base. The `git fetch` then makes sure `origin/<target>` exists.
- **Rules.** The job runs only in merge request pipelines, where `CI_MERGE_REQUEST_TARGET_BRANCH_NAME` is set. Rules in `.gitlab-ci.yml` itself are required: rules from an `include` don't count.
- **Without the image.** Use any runner with Node, and add `pnpm exec playwright install --with-deps chromium` before the run. That needs root: see [Self-hosted](./self-hosted.md).

## Artifacts

`when: always` keeps `blinkplate-report/` when the job fails, which is when you need it. GitLab skips the upload only if the job times out.

`expose_as` adds a link to the report in the merge request widget. The path must be a directory with a trailing slash or a single file, with no variables or globs. It opens the artifacts browser, where you click `index.html`.

`blinkplate comment` posts to GitHub only, so on GitLab you read the report from the artifact link, the job log, or [your own host](../hosting.md).

## Approve with a label

`CI_MERGE_REQUEST_LABELS` holds the merge request's labels, separated by commas. The first rule above sets `BLINKPLATE_APPROVED=1` when the label `blinkplate-approved` is on the merge request.

The variable is only set when the merge request has at least one label.

Create the label on the project's Labels page. After a reviewer adds it, start a new merge request pipeline from the pipelines tab, so the job sees the new labels. To approve named pages, use a [commit trailer](../approvals.md) instead.

## Block the merge

In **Settings > Merge requests**, under **Merge checks**, turn on **Pipelines must succeed** and save. You need the Maintainer or Owner role.

With that setting, a failed pipeline blocks the merge, and so does a merge request with no pipeline.

Skipped pipelines block too, unless you also turn on **Skipped pipelines are considered successful**. Leave that off, so a missing job never counts as a pass.

GitLab uses merge request pipelines first when a branch also has a branch pipeline, so keep the rule above on the job.
