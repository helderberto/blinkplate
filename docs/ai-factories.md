# AI factories

An AI factory turns issues into merged pull requests with coding agents, several at a time. Its checks are the only review most changes get before a person looks, so the checks must catch what an agent can't see: the page itself.

blinkplate fits in the agent's loop and at the merge gate. Inside the loop it's a check, so the agent fixes what it broke. In CI it's the gate, so nothing broken lands.

```mermaid
flowchart LR
    i[issue] --> a[agent changes code]
    a --> c{"checks:<br/>tests, blinkplate"}
    c -- "broken or changed:<br/>report.md + screenshots" --> a
    c -- pass --> pr[pull request]
    pr --> g{"blinkplate in CI"}
    g -- "changed: a person<br/>reviews and labels" --> m[merge]
    g -- pass --> m
```

## With sandwright

[sandwright](https://github.com/helderberto/sandwright) runs each agent in a sandbox and runs the project's checks when the agent says it's done. A failed check goes back to the agent with its output.

Add blinkplate to `.sandwright/config.json`:

```json
{
  "checks": ["pnpm typecheck", "pnpm test", "pnpm blinkplate run --base main --no-manual"]
}
```

- **The agent sees what broke.** The check's output names each broken or changed page and the report folder, so the agent can read `blinkplate-report/report.md` and open the PNGs under `base/`, `head/` and `diff/`.
- **The agent can't approve itself.** `--no-manual` ignores the `Blinkplate-Approved` trailer and `BLINKPLATE_APPROVED`. An agent that needs a visual change says so, and a person approves it on the pull request with the label.
- **Ports and browsers.** The app starts inside the sandbox, so `url` must be a loopback address. Install Chromium in the sandbox's setup, such as `pnpm exec playwright install chromium`. Running Chromium inside sandwright's sandbox isn't tested yet.

## With other agents

Any agent that runs commands can use blinkplate the same way: run `blinkplate run --base main --no-manual` before finishing, and fix what `report.md` lists. In `AGENTS.md` or `CLAUDE.md`:

```markdown
Before you finish a change to the UI, run `pnpm blinkplate run --base main --no-manual`.
If it fails, read `blinkplate-report/report.md` and the screenshots it names, and fix the cause.
Never add a `Blinkplate-Approved` trailer: a person approves visual changes.
```

## With Playwright MCP

blinkplate captures pages with [Playwright](https://playwright.dev). [Playwright MCP](https://github.com/microsoft/playwright-mcp) gives an agent the same browser engine to drive by hand.

With it, the agent can open the failing page, read its console and network requests, and check a fix before running blinkplate again.

```json
{
  "mcpServers": {
    "playwright": { "command": "npx", "args": ["@playwright/mcp@0.0.87"] }
  }
}
```

The two have different jobs. blinkplate is the repeatable gate: the same pages, viewports and settings on every run, with an exit code. Playwright MCP is for the agent's investigation, and decides nothing.
