<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/banner/banner-dark.png 1x, ./docs/assets/banner/banner-dark@2x.png 2x">
    <img alt="blinkplate: Baseline against new. Nothing broken gets merged." width="1280" src="./docs/assets/banner/banner.png" srcset="./docs/assets/banner/banner.png 1x, ./docs/assets/banner/banner@2x.png 2x">
  </picture>
</h1>

blinkplate stops broken pages from reaching your main branch. It renders your web app twice in the same CI job: once from the base branch (the baseline) and once from the pull request (the new version).

It screenshots every page of both with [Playwright](https://playwright.dev) and compares them. The check fails when a page is broken, or when a visual change isn't approved.

> **Status:** before 1.0.0. A minor version may still change the config or the CLI.

Try it in the [playground](https://github.com/helderberto/blinkplate-playground): open its pull request, look at the baseline and the new version in blinkplate's comment, and tick Approve or Reject to turn the check green or red.

## Motivation

Teams now merge pull requests that coding agents write, many at a time. Tests catch broken logic, but not a footer that turned unreadable, a button pushed off screen, or a page that throws on load.

An agent can also change a component and its test together. The suite stays green while the page breaks.

Visual testing services catch this, but they charge per screenshot and keep your baselines on their servers. Baselines captured on one machine also drift on another, because fonts and anti-aliasing differ.

blinkplate takes a smaller approach:

- **No stored baselines.** The baseline is the base branch, rendered in the same job, on the same machine, minutes apart from the new version. Nothing is uploaded, and fonts can't drift between them.
- **Broken is not the same as changed.** A page that errors, returns a 5xx or renders blank always fails. A page that only looks different fails until someone approves it.
- **Any CI, or your laptop.** It's one CLI with an exit code and a report folder.

## The name

Astronomers once photographed the same patch of sky on two glass plates, days apart, then flipped between them in a *blink comparator*. Stars stayed still; whatever moved seemed to jump.

Clyde Tombaugh found Pluto this way in 1930.

blinkplate does the same with your pages: two plates, the baseline and the new version, and whatever moved jumps out.

## How it works

```mermaid
flowchart LR
    b["base branch<br/>(baseline)"] --> cb[capture pages]
    h["pull request<br/>(new version)"] --> ch[capture pages]
    cb & ch --> d{compare}
    d -- "page broken" --> f[fail]
    d -- "no change" --> p[pass]
    d -- "changed" --> a{approved?}
    a -- "by a rule or by hand" --> p
    a -- no --> f
```

1. blinkplate checks out the merge-base of `--base` and `HEAD` in a temporary git worktree.
2. For each side, it runs your `setup` and `build` commands, starts your app with `start`, and waits until `url` answers.
3. Playwright opens every page at every viewport in Chromium, with the locale, time zone, colour scheme and motion pinned, waits for fonts, and takes a full-page screenshot with animations off.
4. It checks the new version's health, compares the pixels, applies your approval rules, and writes the report.

## Quick start

### Set up with init

```bash
pnpm add -D blinkplate
pnpm blinkplate init
```

`init` detects your package manager and start script, then writes `blinkplate.config.json`, a `.gitignore` entry and a GitHub Actions workflow. It never overwrites a file unless you pass `--force`. Use `--ci buildkite` or `--ci none` for other setups. See [CI](./docs/ci.md#set-up-with-init).

### Set up by hand

```bash
pnpm add -D blinkplate
pnpm exec playwright install --with-deps chromium
```

Add `blinkplate.config.json` at the root of your repository:

```json
{
  "setup": "pnpm install --frozen-lockfile",
  "start": "pnpm dev",
  "url": "http://localhost:3000",
  "pages": [
    { "name": "home", "path": "/" },
    { "name": "pricing", "path": "/pricing", "mask": ["[data-testid=countdown]"] }
  ]
}
```

Then, from a branch:

```bash
pnpm blinkplate run --base main
pnpm blinkplate open
```

`run` prints a summary and writes `blinkplate-report/`. `open` serves it at `http://127.0.0.1:4173`, with the baseline and the new version side by side, on a slider, or as a diff. Ticking changed pages there and clicking **Approve selected** commits the approval to your current branch.

| Exit code | Meaning |
|---|---|
| 0 | no change, or every change approved |
| 1 | a page is broken, or a change is not approved |
| 2 | setup error, such as a bad config or an app that never started |

## Approving changes

An intended change still fails until it's approved:

- **By a rule:** a share of changed pixels at most `approve.maxDiffRatio`, or a page listed in `approve.pages`.
- **By hand:** a `Blinkplate-Approved: yes` trailer, or `Blinkplate-Approved: home, pricing` to name pages, in a commit on the branch. `BLINKPLATE_APPROVED` takes the same values, and CI can set it from a pull request label. `blinkplate open` can commit the trailer for the pages you tick.

When CI keeps the report as an artifact, `npx blinkplate review <pull request URL>` downloads it with `gh`, opens it and sets the check from your decision: see [Approvals](./docs/approvals.md#review-from-the-ci-artifact).

No approval passes a broken page. See [Approvals](./docs/approvals.md).

## Use with AI factories

blinkplate is built for pipelines where coding agents open the pull requests, such as [sandwright](https://github.com/helderberto/sandwright):

- **As a check.** The agent's run fails when it breaks or changes a page, and the failure output names `report.md` and the screenshots, which the agent reads before its next pass.
- **Without self-approval.** `--no-manual` ignores trailers and the approval variable, so an agent can't approve its own change. Only a person's label on the pull request can.
- **With Playwright MCP.** blinkplate captures with Playwright. Give the agent [Playwright MCP](https://github.com/microsoft/playwright-mcp) too, and it can open the failing page, read the console and check its fix in the same browser engine.

See [AI factories](./docs/ai-factories.md).

## Docs

- [Configuration](./docs/configuration.md): every field of `blinkplate.config.json`
- [Approvals](./docs/approvals.md): rules, trailers and labels
- [CI](./docs/ci.md): the contract every CI follows, approval per CI, and running locally
  - [GitHub Actions](./docs/ci/github-actions.md)
  - [GitLab CI](./docs/ci/gitlab.md)
  - [Buildkite](./docs/ci/buildkite.md)
  - [Self-hosted](./docs/ci/self-hosted.md)
  - [Other CI](./docs/ci/others.md): CircleCI, Jenkins, Bitbucket Pipelines, Azure Pipelines
- [Hosting](./docs/hosting.md): host the report and comment on the pull request
- [AI factories](./docs/ai-factories.md): sandwright, other agents, Playwright MCP
- [Releasing](./docs/releasing.md): versions, changelog and npm
- [Decisions](./docs/adr/)
- [Brand assets](./docs/assets/): logo, banner, colours and type

## Development

Follows [coding-standards](https://github.com/helderberto/coding-standards). See [AGENTS.md](./AGENTS.md).

```bash
pnpm install
pnpm browsers:install
pnpm test
```

## Contributing

See [CONTRIBUTING.md](./.github/CONTRIBUTING.md). Report security problems privately: [SECURITY.md](./.github/SECURITY.md).

## License

[MIT License](./LICENSE) © [Helder Berto](https://github.com/helderberto)
