# blinkplate docs

- [Configuration](./configuration.md): every field of `blinkplate.config.json`
- [Approvals](./approvals.md): rules, trailers and labels
- [CI](./ci.md): the contract every CI follows, approval per CI, and running locally
  - [GitHub Actions](./ci/github-actions.md): label approval, comments, merge queues
  - [GitLab CI](./ci/gitlab.md): merge request pipelines and labels
  - [Buildkite](./ci/buildkite.md): annotations, labels and block steps
  - [Self-hosted](./ci/self-hosted.md): runners, Docker hosts, fonts and cleanup
  - [Other CI](./ci/others.md): CircleCI, Jenkins, Bitbucket Pipelines, Azure Pipelines
- [Hosting](./hosting.md): host the report and comment on the pull request
- [AI factories](./ai-factories.md): sandwright, other agents, Playwright MCP
- [Releasing](./releasing.md): versions, changelog and npm

## Decisions

- [0001 TypeScript, not Go](./adr/0001-typescript-not-go.md)
- [0002 Render the baseline in the same job](./adr/0002-render-baseline-in-same-job.md)
- [0003 A broken page can't be approved](./adr/0003-broken-pages-cannot-be-approved.md)
