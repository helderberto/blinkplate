# Self-hosted

Use this page for a self-hosted GitHub runner, or any Linux or macOS machine or Docker host that you manage. Hosted CI images start clean and ship the tools. Your machine doesn't, so set up three things: Chromium, fonts and cleanup.

## Pick Docker or bare metal

| Option | Pick it when | Cost |
|---|---|---|
| Playwright image | You can run Docker. Chromium, its system libraries and fonts come in the image | pull `mcr.microsoft.com/playwright:v1.65.2-noble` once |
| Bare machine | You can't run Docker, or the job runs on macOS | install system libraries as root |

The image tag must match the Playwright version that blinkplate installs. Check with `pnpm exec playwright --version`, and update the tag when you update blinkplate.

## Run in the Playwright image

Mount the repository, fetch the base branch, then run. This works on any Docker host, and in any CI that can run `docker run`:

```bash
docker run --rm --init --ipc=host \
  -v "$PWD":/work -w /work \
  mcr.microsoft.com/playwright:v1.65.2-noble \
  bash -c '
    git config --global --add safe.directory /work
    git fetch origin main
    npm install -g pnpm
    pnpm install --frozen-lockfile
    pnpm blinkplate run --base origin/main
    status=$?
    chown -R '"$(id -u):$(id -g)"' blinkplate-report
    exit $status
  '
```

- `--ipc=host` stops Chromium from running out of shared memory. `--init` stops zombie processes.
- `safe.directory` is needed because the mounted files belong to another user, and git refuses them otherwise.
- The image has Node and npm but no Corepack, so install pnpm with `npm install -g`. Pin the version to your `packageManager`.
- The container runs as root, so the `chown` hands `blinkplate-report/` back to you.

For a self-hosted GitHub runner, use a `container:` job instead: see [GitHub Actions](./github-actions.md).

## Install on a bare machine

Chromium needs system libraries. This command installs them and needs root:

```bash
sudo pnpm exec playwright install-deps chromium
pnpm exec playwright install chromium
```

`playwright install --with-deps chromium` does both in one step, and needs root as well.

On a runner without root, ask for the libraries once in the machine image, then run only `playwright install chromium` in the job. Without the libraries, Chromium fails at launch.

Supported systems are listed in the [Playwright system requirements](https://playwright.dev/docs/intro#system-requirements).

## Fonts

Both sides render on the same machine, so a missing font changes nothing between them. It still changes the screenshots you review, and a font update on the machine between two runs of the same pull request shifts every page.

Install the fonts your pages use and the families they fall back to, and install them in the image or machine setup, not in the job. The Playwright image ships common fonts.

On macOS, system fonts update with the OS, so pin the runner image or machine.

## Run both sides on one machine

`run` renders the baseline and the new version one after the other, on the same machine, with the same browser. It never compares against a screenshot from another machine, so nothing needs to match across your runners.

The baseline comes from a temporary git worktree in the system temp directory, named `blinkplate-base-*`. It runs your `setup` and `start` commands there, so the machine needs the same tools for both sides.

Keep ports free: both sides start your app, one after the other, on the `url` from your config. Two jobs on one machine at the same time collide on that port. Run one blinkplate job at a time per machine, or give each job its own container.

## Clean between jobs

A job that is killed leaves state behind. Clean at the start of the job, so a crash never poisons the next run:

```bash
git worktree prune
rm -rf /tmp/blinkplate-base-*
```

- **Report folder.** `run` empties `blinkplate-report/` at the start, so a stale report can't leak into the next run. Delete it yourself if a job can fail before `run`, so an old report never gets uploaded.
- **Worktrees.** `run` removes its worktree when it ends. A killed process doesn't, so `git worktree prune` and the `rm` above clear it. On macOS the temp directory is not `/tmp`, so use `"$TMPDIR"`.
- **Checkout.** Use a clean checkout per job, or run `git clean -ffdx` before it, so files from an older pull request don't change the build.

## Cache the browsers

On a machine that keeps its disk, Playwright already keeps Chromium for reuse:

| System | Default folder |
|---|---|
| Linux | `~/.cache/ms-playwright` |
| macOS | `~/Library/Caches/ms-playwright` |

To share one copy between users or jobs, set `PLAYWRIGHT_BROWSERS_PATH` to one folder for both `install` and `run`:

```bash
export PLAYWRIGHT_BROWSERS_PATH="$HOME/pw-browsers"
pnpm exec playwright install chromium
```

The install is a no-op when the browser is there. In a disposable CI, Playwright advises against caching browsers: restoring takes about as long as downloading, and system libraries can't be cached. The image avoids both.
