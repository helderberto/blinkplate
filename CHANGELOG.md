# Changelog

All notable changes to blinkplate are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.12.0] - 2026-12-12

### Added

- `run --images` pushes the images of changed and broken pages to a `blinkplate-images` branch, so the pull request comment shows them without hosting the report. See [Show the images in the comment](docs/ci/github-actions.md#show-the-images-in-the-comment).

## [0.11.2] - 2026-12-12

### Fixed

- `open` and `review` serve on a free port when the asked one is taken, and print the real address, instead of crashing with `EADDRINUSE`.

## [0.11.1] - 2026-12-12

### Fixed

- `run` fails with exit code 2 when something already answers at `url` before `start` runs, instead of capturing a leftover server.

## [0.11.0] - 2026-12-11

### Added

- `--name <name>` for `run`, `comment` and `review`, for several apps in one repository. The commit status becomes `blinkplate/<name>`, the pull request comment gets its own marker and heading, and `review --name <name>` downloads the `blinkplate-report-<name>` artifact. See [Monorepos](docs/ci/github-actions.md#monorepos).

### Fixed

- `run` from a subfolder of the repository, such as `apps/web` in a monorepo, now runs the baseline in the same subfolder. Before, the baseline set up, built and started the app from the repository root.

## [0.10.0] - 2026-12-11

### Added

- `blinkplate review <folder or pull request URL>` serves a report from a CI artifact and opens it in your browser. With a URL it downloads the newest `blinkplate-report` artifact with `gh`. Approve and Reject set the `blinkplate` check, with no hosting needed.
- Without `--report-url`, the pull request comment adds the `npx blinkplate review` command next to the run link.

## [0.9.0] - 2026-12-11

### Changed

- The HTML report is now a review screen. A sidebar lists each page once, grouped broken, changed, approved and unchanged, with state filters and a name search. The main pane shows one page at a time with viewport tabs, and compare modes Diff, New, Baseline, Side by side, Slider and Blink. Approve and Reject sit next to the images, and the decision bar at the bottom no longer covers them. Keyboard shortcuts: `j`/`k`, `a`, `r`, `1` to `6`, `v` and `?`. The report uses the Overlap brand colours in light and dark, loads no fonts or scripts from outside, and loads only the images of the page you view.

## [0.8.0] - 2026-12-11

### Added

- With `--report-url`, the pull request comment shows the baseline, the new version and the diff of each changed or broken page as images, so you can see a change before you approve it.
- Without `--report-url`, the comment links the CI run (GitHub Actions or Buildkite) to download the report, instead of naming a local folder.

## [0.7.0] - 2026-12-11

### Added

- Approve or reject a page and the `blinkplate` check turns green or red within seconds, with no new capture and no server. `blinkplate run --status` sets a `blinkplate` commit status on the pull request head: `failure` for a broken page, `pending` while changes await review, `success` otherwise. With `--status`, unapproved changes exit 0 and the status gates the merge. The pull request comment gets an Approve and a Reject box per changed page.
- `blinkplate decide` updates the status when someone ticks a box. It runs in a small `issue_comment` workflow, checks that the editor has write access, and never checks out the pull request. See [Approve in the pull request](docs/ci/github-actions.md#approve-in-the-pull-request).
- `blinkplate open` on a `--status` report ticks the comment and sets the status when you click Approve or Reject, and the panel says what the check will become. A static report links to the pull request comment.

## [0.6.0] - 2026-12-11

### Changed

- The HTML report has a new look: a count for each state up top, status badges, the viewport and diff share in monospace, a dark theme that follows your system, and the approve panel docked at the bottom while you scroll.
- The report opens with the CI verdict: whether the check fails, why, and which pages block the merge. Each capture says what it does to CI, each changed page has Approve and Reject, and the panel at the bottom shows what CI will do after your decisions.

## [0.5.0] - 2026-12-11

### Added

- `blinkplate init` sets up a project in one command: it detects your package manager, start script and port, then writes `blinkplate.config.json`, a `.gitignore` entry and a GitHub Actions workflow (`--ci buildkite` or `--ci none` for others). It never overwrites a file unless you pass `--force`.

## [0.4.0] - 2026-12-11

### Added

- Logged-in pages: set `auth.script` to a Playwright sign-in script and blinkplate signs in on each side before capturing. A page can opt out with `"auth": false`. See [Logged-in pages](docs/configuration.md#logged-in-pages).

## [0.3.0] - 2026-12-11

### Added

- `blinkplate comment` posts the report on a GitHub pull request as one comment, and updates it on each run. It reads `GITHUB_TOKEN` and `GITHUB_REPOSITORY`, and takes the pull request from `--pr` or the event payload.
- `blinkplate run --report-url <url>` links `report.md` to a hosted copy of the report and to each page's images. See [Hosting](./docs/hosting.md).
- `blinkplate run --comment` posts the report on the pull request when `GITHUB_TOKEN` or `GH_TOKEN` is set, and skips it otherwise. A GitHub App token makes it comment as your own bot.
- `blinkplate comment` also works on Buildkite pull requests, reading `BUILDKITE_REPO` and `BUILDKITE_PULL_REQUEST`.

## [0.2.0] - 2026-12-11

### Added

- Approve single pages: `Blinkplate-Approved: home, pricing` and `BLINKPLATE_APPROVED=home,pricing` approve only the named pages. `yes`, `all` and `1` still approve every changed page. Any other trailer value is now read as page names.
- The report has a checkbox on each changed page. In `blinkplate open`, **Approve selected** commits the approval to your branch. In a static report, it shows the `git commit` command to copy.

## [0.1.1] - 2026-12-11

### Fixed

- `blinkplate run` works from a git hook. Hooks set `GIT_DIR` to their own repo, and blinkplate now drops it before running git, setup, build and start, so they act on the right checkout.

## [0.1.0] - 2026-12-11

### Added

- `blinkplate run --base <ref>` renders the baseline (the merge-base with `<ref>`) and the new version (`HEAD`) on the same machine, screenshots every configured page at every viewport with Playwright, and compares them.
- Health checks fail a broken page whatever its baseline: an HTTP error, an uncaught page error, a console error, a blank page, or a page that doesn't load. No approval overrides them.
- Auto-approval by rules in `blinkplate.config.json`: a page whose share of changed pixels is at most `approve.maxDiffRatio`, or a page listed in `approve.pages`.
- Manual approval by a `Blinkplate-Approved` commit trailer or `BLINKPLATE_APPROVED=1`. `--no-manual` turns both off, so a coding agent can't approve its own change.
- A report folder with `index.html` (side by side, slider and diff views), `report.md` for CI summaries, `result.json` and every screenshot.
- `blinkplate open` serves the last report.
- Exit codes: 0 when nothing changed or every change is approved, 1 for a broken page or an unapproved change, 2 for a setup error.

[unreleased]: https://github.com/helderberto/blinkplate/compare/v0.12.0...HEAD
[0.12.0]: https://github.com/helderberto/blinkplate/compare/v0.11.2...v0.12.0
[0.11.2]: https://github.com/helderberto/blinkplate/compare/v0.11.1...v0.11.2
[0.11.1]: https://github.com/helderberto/blinkplate/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/helderberto/blinkplate/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/helderberto/blinkplate/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/helderberto/blinkplate/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/helderberto/blinkplate/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/helderberto/blinkplate/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/helderberto/blinkplate/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/helderberto/blinkplate/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/helderberto/blinkplate/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/helderberto/blinkplate/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/helderberto/blinkplate/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/helderberto/blinkplate/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/helderberto/blinkplate/releases/tag/v0.1.0
