# Releasing

Every push to `main` with changelog entries releases a new version. blinkplate follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html), with a [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) changelog.

[`@helderberto/release`](https://www.npmjs.com/package/@helderberto/release) cuts the versions.

## Changelog

A change people notice gets an entry under `## [Unreleased]` in `CHANGELOG.md`, in the section for its kind: Added, Changed, Deprecated, Removed, Fixed or Security. Write it for the person using blinkplate, not for the code.

`pnpm release draft` adds the commits since the last release under `[Unreleased]`, sorted by Conventional Commit type. Edit what it writes before committing.

## How a release happens

```mermaid
flowchart LR
    p[push to main] --> ci[CI]
    ci --> u{"entries under<br/>[Unreleased]?"}
    u -- no --> n[nothing]
    u -- yes --> c["release cut:<br/>version, changelog, tag"]
    c --> g[GitHub release]
    g --> np{"NPM_PUBLISH<br/>is true?"}
    np -- yes --> pub[publish to npm]
    np -- no --> s[stop]
```

On every push to `main`, `.github/workflows/release.yml` runs CI, then `pnpm release cut`. When `[Unreleased]` has entries, `cut` picks the next version from their sections.

It moves the entries under that version with today's date, bumps `package.json`, commits, and tags `vX.Y.Z`. The workflow pushes the commit and tag, then creates the GitHub release from the changelog section.

The sections pick the bump: Removed is major, Added, Changed and Deprecated are minor, Fixed and Security are patch. Before 1.0.0, major counts as minor.

## Publishing to npm

Publishing is off until you turn it on:

1. On npmjs.com, add a trusted publisher for the `blinkplate` package: GitHub Actions, repository `helderberto/blinkplate`, workflow `release.yml`. No token is stored.
2. In the repository's settings, add the variable `NPM_PUBLISH` with the value `true`.

From then on, each release also publishes to npm. The step skips versions already published, so re-running the workflow retries a failed publish.
