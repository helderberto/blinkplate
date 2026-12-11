# Configuration

blinkplate reads `blinkplate.config.json` from the directory it runs in. Pass `--config <file>` to read another. An unknown key, a missing field or a bad value fails with exit code 2 and names the field.

The config is read from the new version and used for both sides, so the baseline doesn't need one.

```json
{
  "setup": "pnpm install --frozen-lockfile",
  "build": "pnpm build",
  "start": "pnpm start",
  "url": "http://localhost:3000",
  "startTimeout": 120000,
  "pages": [
    { "name": "home", "path": "/" },
    { "name": "calendar", "path": "/calendar", "mask": [".today"], "waitFor": "[data-loaded]" }
  ],
  "viewports": [
    { "name": "desktop", "width": 1280, "height": 800 },
    { "name": "mobile", "width": 390, "height": 844 }
  ],
  "ignoreConsole": ["Download the React DevTools"],
  "fixedTime": "2026-01-15T09:00:00Z",
  "approve": {
    "maxDiffRatio": 0.001,
    "pages": ["legal"],
    "trailer": "Blinkplate-Approved"
  }
}
```

## Fields

| Field | Default | What it does |
|---|---|---|
| `setup` | none | Shell command run in each side's folder first, such as installing dependencies. The baseline is a fresh worktree, so it usually needs one. |
| `build` | none | Shell command run after `setup`. |
| `start` | required | Shell command that starts the app and keeps running. blinkplate stops it, and everything it started, when the side is captured. |
| `url` | required | Where the app answers. Page paths are resolved against it. |
| `startTimeout` | `120000` | Milliseconds to wait for `url` to answer. |
| `pages` | required | Pages to capture: `name` (letters, digits, `-` and `_`, unique), `path` (starts with `/`), optional `mask` and `waitFor`. |
| `pages[].mask` | `[]` | CSS selectors whose elements are painted over before the screenshot, such as clocks or ads. |
| `pages[].waitFor` | none | CSS selector that must be visible before the screenshot, for content that loads after the `load` event. |
| `viewports` | desktop 1280×800, mobile 390×844 | Sizes to capture each page at: `name`, `width`, `height`. |
| `ignoreConsole` | `[]` | Regular expressions. A console error matching one isn't a problem. |
| `fixedTime` | none | ISO date and time. Pins `Date` in the page, so pages that show today's date render the same on both sides. |
| `approve.maxDiffRatio` | `0` | Share of pixels, from 0 to 1, that may change without approval. |
| `approve.pages` | `[]` | Page names whose changes are always approved. |
| `approve.trailer` | `Blinkplate-Approved` | Commit trailer that approves the branch's changes by hand. |

## What is pinned

Both sides render with the same settings, so only your code can make them differ:

- Chromium, at the version of the installed Playwright
- the viewport, at a device scale factor of 1
- locale `en-US`, time zone `UTC`, light colour scheme, reduced motion
- fonts loaded (`document.fonts.ready`) before the screenshot
- animations stopped and the text caret hidden

A page is captured after its `load` event, then its `waitFor` selector. blinkplate never waits a fixed time.

## The report

`run` deletes and rewrites the report folder, `blinkplate-report/` unless you pass `--out`:

| Path | What it is |
|---|---|
| `index.html` | The comparison: side by side, slider and diff for each changed page |
| `report.md` | A summary table, for a CI job summary or an agent |
| `result.json` | Every result, for scripts |
| `base/`, `head/`, `diff/` | The screenshots and diff images, named `<page>--<viewport>.png` |
| `logs/` | Output of `setup`, `build` and `start` for each side |

Add the folder to `.gitignore`.
