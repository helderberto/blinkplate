# TypeScript, not Go, for this CLI

coding-standards ADR 0017 builds CLIs that ship to users in Go. blinkplate is written in TypeScript instead, because Playwright, which captures every screenshot, is Node-first: its Go port still downloads and runs the Node driver. blinkplate also installs as a dev dependency of the JavaScript projects it checks, so npm is where its users already are. It uses the `node-bundled-app` profile: tsdown bundles `src/main.ts` into `dist/main.js`, so imports use the `@/*` alias without extensions.
