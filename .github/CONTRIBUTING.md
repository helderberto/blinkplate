# Contributing

Fixes and ideas are welcome. This page gets you from a clone to a merged pull request.

## Set up

```bash
git clone git@github.com:helderberto/blinkplate.git
cd blinkplate
asdf install            # Node and pnpm, as pinned in .tool-versions
pnpm install --frozen-lockfile   # also installs the git hooks
pnpm browsers:install
pnpm test
```

The hooks format and lint on commit, and run typecheck and the changed tests before push.

## Make a change

1. **Open an issue first** for anything bigger than a small fix, so we agree on the change before you build it.
2. **Read [AGENTS.md](../AGENTS.md).** It holds the conventions every change follows, and coding agents read it too.
3. **Write the test first.** Watch it fail, then make it pass.
4. **Add a changelog entry** for anything a user would notice, under `## [Unreleased]` in [CHANGELOG.md](../CHANGELOG.md). Write it for that user, in the section that fits: the section picks the next version.
5. **Update the docs** the change touches. A decision that's hard to reverse gets an ADR in [docs/adr/](../docs/adr/).
6. **Commit** in [conventional commits](https://www.conventionalcommits.org).
7. **Open a pull request.** The template has a short checklist, and CI runs typecheck, lint, format, tests and build.

## Releases

You don't cut them. A merge to main releases whatever `[Unreleased]` lists: see [Releasing](../docs/releasing.md).

## Security problems

Don't open a public issue. [Report it privately](https://github.com/helderberto/blinkplate/security/advisories/new) instead. [SECURITY.md](./SECURITY.md) says what counts.
