# AGENTS.md

blinkplate compares the baseline (the base branch) with the new version (the pull request) of a web app, and fails CI when a page is broken or a visual change isn't approved.

## Structure

- `src/main.ts`: the bin entry. It only calls `runCli` with `process`.
- `src/cli.ts`: parses arguments and dispatches to a command. No logic of its own.
- `src/run/`: the `run` command, wiring the modules below together.
- `src/config/`: reads and validates `blinkplate.config.json` with zod.
- `src/git/`: merge-base, worktrees and trailers, through the `git` CLI.
- `src/capture/`: runs setup and build, starts the app, and screenshots pages with Playwright.
- `src/comment/`: the `comment` command: one sticky GitHub pull request comment from `report.md`.
- `src/compare/`: health checks, pixel diffs and approval decisions. Pure functions, except `compare.ts`.
- `src/report/`: the HTML and Markdown reports, and the `open` server.
- `src/shared/`: exit codes, errors and types used by more than one module.
- `src/test-support/`: the `tempDir` fixture and a fixture site for integration tests.
- `docs/`: user docs, linked from `docs/index.md`. Decisions live in `docs/adr/` as `NNNN-<slug>.md`.

## Conventions

- Follow [coding-standards](https://github.com/helderberto/coding-standards), `node-bundled-app` profile. ESLint, TypeScript, Vitest, Prettier and lefthook extend its presets. Fix what ESLint reports; never disable a rule.
- Import across modules through `@/<module>/<file>`, never `../`. Inside a module, import `./<file>`. No extensions: tsdown bundles `src/main.ts` into `dist/main.js`.
- Write a failing test first, then the code. A bug fix starts with a test that reproduces it.
- Each source file has its test beside it. Unit tests are `*.test.ts` and touch no filesystem, git, network or browser. Tests that do are `*.integration.test.ts`, and take `it` from `@/test-support` for a fresh `tempDir`.
- Vitest globals are on: don't import `describe`, `it`, `expect` or `vi`, except `it` from `@/test-support`.
- Exit codes come from `EXIT` in `src/shared/constants.ts`: `ok` 0, `changed` 1 (a broken page or an unapproved change), `error` 2 (setup error). Throw `SetupError` for anything the user must fix before a run can work.
- Capture follows Playwright's guidance: wait on events and locators, never on time; pin the browser settings both sides share.
- When types make a file large, move them to a `types.ts` in the module folder and import them from there.
- No mutation, no enums, named exports only, at most two parameters, braces on every `if`.

## Commits and releases

- Conventional commits.
- A change people notice gets an entry under `## [Unreleased]` in `CHANGELOG.md`, in its Keep a Changelog section. Each push to main releases what's there: see [docs/releasing.md](./docs/releasing.md).

## Docs

- After writing or changing docs, README included, run `/hb:revise` on them.
- Explain flows with Mermaid diagrams.

## Commands

Every tool runs through a pnpm script, never `npx`.

| Script | Does |
|---|---|
| `pnpm browsers:install` | installs the Chromium the integration tests drive |
| `pnpm test` | unit and integration tests |
| `pnpm typecheck` | `tsc` |
| `pnpm lint` | ESLint |
| `pnpm format:check` | Prettier |
| `pnpm build` | bundles `dist/main.js` |
| `pnpm release` | `draft`, `cut` and `publish` from `@helderberto/release` |

Before saying work is done, run `typecheck`, `lint`, `format:check`, `test` and `build`.
