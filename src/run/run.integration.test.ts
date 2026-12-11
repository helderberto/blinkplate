import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { EXIT } from '@/shared/constants';
import { runCommand } from './run';
import { commitHtml, createSite, git, it, page } from '@/test-support';

const BASELINE = page('<h1 style="color:#111">Pricing</h1><p>Two plans</p>');
const RESTYLED = page('<h1 style="color:#c00">Pricing</h1><p>Two plans</p>');
const BROKEN = page('<h1>Pricing</h1><script>throw new Error("checkout failed")</script>');

const API = 'https://api.example.test';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const run = (
  dir: string,
  overrides: {
    manual?: boolean;
    env?: NodeJS.ProcessEnv;
    reportUrl?: string;
    status?: boolean;
    name?: string;
  } = {},
) =>
  runCommand({
    cwd: dir,
    base: 'main',
    config: 'blinkplate.config.json',
    out: 'blinkplate-report',
    manual: overrides.manual ?? true,
    env: overrides.env ?? {},
    reportUrl: overrides.reportUrl,
    status: overrides.status ?? false,
    name: overrides.name,
    comment: false,
    pr: '3',
    log: () => true,
  });

const onBranch = async (dir: string, change: { html: string; message?: string }) => {
  await createSite({ dir, html: BASELINE });
  git(dir, ['switch', '--quiet', '-c', 'feature']);
  await commitHtml({ dir, ...change });
};

const report = (dir: string) => readFile(join(dir, 'blinkplate-report', 'report.md'), 'utf8');

describe('runCommand', () => {
  it('passes when nothing changed', async ({ tempDir }) => {
    await onBranch(tempDir, { html: BASELINE, message: 'docs only' });

    expect(await run(tempDir)).toBe(EXIT.ok);
    expect(await report(tempDir)).toContain('0 broken, 0 changed, 0 approved, 1 unchanged');
  });

  it('fails on an unapproved visual change and writes the comparison', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED });

    expect(await run(tempDir)).toBe(EXIT.changed);
    expect(await report(tempDir)).toContain('| home | desktop | changed |');
    expect(existsSync(join(tempDir, 'blinkplate-report', 'index.html'))).toBe(true);
    expect(existsSync(join(tempDir, 'blinkplate-report', 'diff', 'home--desktop.png'))).toBe(true);
  });

  it('links the hosted report in report.md with --report-url', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED });

    await run(tempDir, { reportUrl: 'https://reports.test/pr-7' });

    const md = await report(tempDir);
    expect(md).toContain('https://reports.test/pr-7/index.html');
    expect(md).toContain('[diff](https://reports.test/pr-7/diff/home--desktop.png)');
  });

  it('passes a change approved by environment', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED });

    expect(await run(tempDir, { env: { BLINKPLATE_APPROVED: '1' } })).toBe(EXIT.ok);
  });

  it('passes a change approved by commit trailer', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED, message: 'restyle\n\nBlinkplate-Approved: yes' });

    expect(await run(tempDir)).toBe(EXIT.ok);
  });

  it('passes a change approved by a trailer naming its page', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED, message: 'restyle\n\nBlinkplate-Approved: home' });

    expect(await run(tempDir)).toBe(EXIT.ok);
  });

  it('fails a change when the trailer names another page', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED, message: 'restyle\n\nBlinkplate-Approved: pricing' });

    expect(await run(tempDir)).toBe(EXIT.changed);
  });

  it('passes a change approved by environment naming its page', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED });

    expect(await run(tempDir, { env: { BLINKPLATE_APPROVED: 'pricing, home' } })).toBe(EXIT.ok);
    expect(await run(tempDir, { env: { BLINKPLATE_APPROVED: 'pricing' } })).toBe(EXIT.changed);
  });

  it('ignores manual approval when it is turned off', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED, message: 'restyle\n\nBlinkplate-Approved: yes' });

    expect(await run(tempDir, { manual: false, env: { BLINKPLATE_APPROVED: '1' } })).toBe(
      EXIT.changed,
    );
  });

  it('fails a broken page even when changes are approved', async ({ tempDir }) => {
    await onBranch(tempDir, { html: BROKEN });

    expect(await run(tempDir, { env: { BLINKPLATE_APPROVED: '1' } })).toBe(EXIT.changed);
    expect(await report(tempDir)).toContain('Page error: checkout failed');
  });

  it('removes the baseline worktree when done', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED });

    await run(tempDir);

    expect(git(tempDir, ['worktree', 'list']).split('\n')).toHaveLength(1);
  });

  it('runs both sides from the same folder when the app lives in a subfolder', async ({
    tempDir,
  }) => {
    await createSite({ dir: tempDir, html: BASELINE });
    const app = join(tempDir, 'apps', 'web');
    await mkdir(app, { recursive: true });
    git(tempDir, ['mv', 'server.mjs', 'index.html', 'blinkplate.config.json', 'apps/web']);
    git(tempDir, ['commit', '--quiet', '-m', 'move app']);
    git(tempDir, ['switch', '--quiet', '-c', 'feature']);
    await commitHtml({ dir: app, html: BASELINE, message: 'docs only' });

    expect(await run(app)).toBe(EXIT.ok);
    expect(await report(app)).toContain('0 broken, 0 changed, 0 approved, 1 unchanged');
  });

  it('names the report heading and the status check with --name', async ({ tempDir }) => {
    await onBranch(tempDir, { html: RESTYLED });
    const statuses: Record<string, string>[] = [];
    server.use(
      http.post(`${API}/repos/acme/web/statuses/abc123`, async ({ request }) => {
        statuses.push((await request.json()) as Record<string, string>);
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const env = {
      GITHUB_TOKEN: 'tok',
      GITHUB_REPOSITORY: 'acme/web',
      GITHUB_API_URL: API,
      GITHUB_SHA: 'abc123',
    };

    await run(tempDir, { name: 'web', status: true, env });

    expect(await report(tempDir)).toMatch(/^## blinkplate: web\n/);
    expect(statuses).toMatchObject([{ context: 'blinkplate/web' }]);
  });

  describe('with --status', () => {
    const env = {
      GITHUB_TOKEN: 'tok',
      GITHUB_REPOSITORY: 'acme/web',
      GITHUB_API_URL: API,
      GITHUB_SHA: 'abc123',
    };

    const captureStatuses = () => {
      const statuses: Record<string, string>[] = [];
      server.use(
        http.post(`${API}/repos/acme/web/statuses/abc123`, async ({ request }) => {
          statuses.push((await request.json()) as Record<string, string>);
          return HttpResponse.json({}, { status: 201 });
        }),
      );
      return statuses;
    };

    it('exits 0 on an unapproved change and leaves the gate to a pending status', async ({
      tempDir,
    }) => {
      await onBranch(tempDir, { html: RESTYLED });
      const statuses = captureStatuses();

      expect(await run(tempDir, { status: true, env })).toBe(EXIT.ok);
      expect(statuses).toMatchObject([{ state: 'pending', context: 'blinkplate' }]);
    });

    it('still exits 1 on a broken page and posts a failure', async ({ tempDir }) => {
      await onBranch(tempDir, { html: BROKEN });
      const statuses = captureStatuses();

      expect(await run(tempDir, { status: true, env })).toBe(EXIT.changed);
      expect(statuses).toMatchObject([{ state: 'failure' }]);
    });

    it('reports a setup error without a token', async ({ tempDir }) => {
      await onBranch(tempDir, { html: RESTYLED });

      await expect(
        run(tempDir, { status: true, env: { GITHUB_REPOSITORY: 'acme/web', GITHUB_SHA: 'x' } }),
      ).rejects.toThrow(/GITHUB_TOKEN/);
    });
  });
});
