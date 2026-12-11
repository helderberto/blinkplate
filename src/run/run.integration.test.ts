import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { EXIT } from '@/shared/constants';
import { runCommand } from './run';
import { commitHtml, createSite, git, it, page } from '@/test-support';

const BASELINE = page('<h1 style="color:#111">Pricing</h1><p>Two plans</p>');
const RESTYLED = page('<h1 style="color:#c00">Pricing</h1><p>Two plans</p>');
const BROKEN = page('<h1>Pricing</h1><script>throw new Error("checkout failed")</script>');

const run = (
  dir: string,
  overrides: { manual?: boolean; env?: NodeJS.ProcessEnv; reportUrl?: string } = {},
) =>
  runCommand({
    cwd: dir,
    base: 'main',
    config: 'blinkplate.config.json',
    out: 'blinkplate-report',
    manual: overrides.manual ?? true,
    env: overrides.env ?? {},
    reportUrl: overrides.reportUrl,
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
});
