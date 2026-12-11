# Other CI

A minimal config for CircleCI, Jenkins, Bitbucket Pipelines and Azure Pipelines. Each follows [the contract](../ci.md#the-contract).

None of them has a pull request label variable that blinkplate can read. Approve with the commit trailer, which needs no setup, or pass `BLINKPLATE_APPROVED` as each section shows. See [Approvals](../approvals.md).

## CircleCI

Save as `.circleci/config.yml`. CircleCI doesn't expose the pull request's base branch, so write it in the config. Change `main` if yours differs.

```yaml
version: 2.1

parameters:
  approved:
    type: string
    default: ""

jobs:
  blinkplate:
    docker:
      - image: mcr.microsoft.com/playwright:v1.65.2-noble
    steps:
      - checkout:
          method: full
      - run: npm install -g pnpm
      - run: pnpm install --frozen-lockfile
      - run:
          name: blinkplate
          command: |
            git fetch origin main
            pnpm blinkplate run --base origin/main
          environment:
            BLINKPLATE_APPROVED: "<< pipeline.parameters.approved >>"
      - store_artifacts:
          path: blinkplate-report

workflows:
  blinkplate:
    jobs:
      - blinkplate
```

- **Artifacts.** `store_artifacts` uploads the folder, and it runs after a failed step. Open the job's Artifacts tab, then `index.html`.
- **Approval.** The `approved` parameter is empty by default. Trigger a pipeline with `approved` set to `all` or to page names, through the API or the **Trigger Pipeline** option. A trailer is simpler.
- **Required check.** In GitHub, require the status for the CircleCI job in the branch protection of `main`.

## Jenkins

Use a multibranch pipeline with a GitHub, GitLab or Bitbucket branch source that discovers pull requests. Don't add the shallow clone behavior. Save as `Jenkinsfile`:

```groovy
pipeline {
  agent {
    docker {
      image 'mcr.microsoft.com/playwright:v1.65.2-noble'
      args '-u root --init --ipc=host'
    }
  }
  options {
    timeout(time: 20, unit: 'MINUTES')
  }
  parameters {
    string(name: 'BLINKPLATE_APPROVED', defaultValue: '', description: 'all, or page names')
  }
  environment {
    BLINKPLATE_APPROVED = "${params.BLINKPLATE_APPROVED}"
  }
  stages {
    stage('blinkplate') {
      when { changeRequest() }
      steps {
        sh 'npm install -g pnpm'
        sh 'pnpm install --frozen-lockfile'
        sh 'git fetch origin "$CHANGE_TARGET"'
        sh 'pnpm blinkplate run --base "origin/$CHANGE_TARGET"'
      }
    }
  }
  post {
    always {
      archiveArtifacts artifacts: 'blinkplate-report/**', allowEmptyArchive: true
      sh 'chown -R "$(stat -c %u:%g .)" .'
    }
  }
}
```

- **Image.** Jenkins runs the container as your user by default. `-u root` lets `npm install -g` work, and the `chown` in `post` gives the workspace back.
- **Target branch.** `changeRequest()` runs the stage on pull requests only, where `CHANGE_TARGET` holds the target branch.
- **Approval.** Open **Build with Parameters** on the pull request job and enter `all`, or page names.
- **Required check.** Your branch source reports a status to the pull request. Require it in the host's branch protection.

## Bitbucket Pipelines

Save as `bitbucket-pipelines.yml`. Pull request pipelines don't run for forks.

```yaml
image: mcr.microsoft.com/playwright:v1.65.2-noble

clone:
  depth: full

pipelines:
  pull-requests:
    '**':
      - step:
          name: blinkplate
          max-time: 20
          script:
            - npm install -g pnpm
            - pnpm install --frozen-lockfile
            - git fetch origin "$BITBUCKET_PR_DESTINATION_BRANCH"
            - pnpm blinkplate run --base "origin/$BITBUCKET_PR_DESTINATION_BRANCH"
          artifacts:
            upload:
              - name: blinkplate-report
                paths:
                  - blinkplate-report/**
                capture-on: always
```

- **Artifacts.** Open the **Artifact** tab of the pipeline and download the folder. Bitbucket keeps artifacts for 14 days and limits them to 1 GB, so copy them to your own storage if you need longer.
- **History.** The default clone depth is 50 commits, so `depth: full` keeps the merge-base in reach.
- **Approval.** The pull request has no label variable, so use a commit trailer.
- **Required check.** Under **Repository settings**, **Branch restrictions**, add merge checks and require a minimum number of successful builds. Without the Premium plan, unresolved checks warn but don't block.

## Azure Pipelines

Save as `azure-pipelines.yml`. For a GitHub repository, the `pr` trigger starts it. For Azure Repos, the trigger is a branch policy: see the last bullet.

```yaml
pr:
  branches:
    include:
      - main

pool:
  vmImage: ubuntu-latest

container: mcr.microsoft.com/playwright:v1.65.2-noble

steps:
  - checkout: self
    fetchDepth: 0
  - script: git config --global --add safe.directory "$(Build.SourcesDirectory)"
  - script: npm install -g pnpm
  - script: pnpm install --frozen-lockfile
  - script: |
      git fetch origin "$(System.PullRequest.targetBranchName)"
      pnpm blinkplate run --base "origin/$(System.PullRequest.targetBranchName)"
    displayName: blinkplate
  - publish: blinkplate-report
    artifact: blinkplate-report
    condition: always()
```

- **History.** New pipelines can default to a shallow fetch of depth 1, so `fetchDepth: 0` fetches everything.
- **Artifacts.** `publish` with `condition: always()` keeps the report on failure. Open it from the run's **Artifacts** list.
- **Approval.** No predefined variable holds pull request labels, so use a commit trailer.
- **Required check.** For Azure Repos, add **Build validation** to the branch policy of `main` and set **Policy requirement** to **Required**. For GitHub, require the pipeline's status check.

## Comment on a GitHub pull request

`--comment` and `comment` post to GitHub only. On GitHub Actions and Buildkite blinkplate finds the repository and the pull request itself. Elsewhere, pass both:

```bash
export GITHUB_REPOSITORY=owner/repo
export GITHUB_TOKEN=...
pnpm blinkplate comment --pr 42
```

Run it after `run`, whatever the exit code, and keep the token in your CI's secret store. For GitHub Enterprise Server, set `GITHUB_API_URL` to its API address.
