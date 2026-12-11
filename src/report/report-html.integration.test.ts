import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { chromium, type Page } from 'playwright';
import { PNG } from 'pngjs';

import { serveReport } from './open';
import { renderHtml } from './report-html';
import { createSite, freePort, git, it, page as sitePage } from '@/test-support';
import { STATE, type Result } from '@/shared/types';

const changed: Result = {
  page: 'home',
  viewport: 'desktop',
  state: STATE.changed,
  approvedBy: null,
  ratio: 0.1,
  problems: [],
  base: 'base/home.png',
  head: 'head/home.png',
  diff: 'diff/home.png',
};

const style = (page: Page, prop: string) =>
  page.evaluate(
    `getComputedStyle([...document.querySelectorAll('.fb')].find((el) => el.offsetParent)).${prop}`,
  );

const OPTIONS = { trailer: 'Blinkplate-Approved' };

const writeImage = async (dir: string, file: string) => {
  await mkdir(join(dir, file, '..'), { recursive: true });
  await writeFile(join(dir, file), PNG.sync.write(new PNG({ width: 200, height: 100 })));
};

describe('report page', () => {
  it('stacks the baseline clipped over the new version in the slider', async ({ tempDir }) => {
    await Promise.all(
      ['base/home.png', 'head/home.png', 'diff/home.png'].map((file) => writeImage(tempDir, file)),
    );
    await writeFile(join(tempDir, 'index.html'), renderHtml([changed], OPTIONS));
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`file://${join(tempDir, 'index.html')}`);

    await page.getByRole('button', { name: 'Slider' }).click();
    const box = (alt: string) =>
      page
        .getByAltText(alt)
        .first()
        .evaluate((img) => img.getBoundingClientRect().width);
    const half = await style(page, 'clipPath');
    await page.getByLabel('Baseline width').first().fill('100');
    const full = await style(page, 'clipPath');
    const widths = [await box('Baseline'), await box('New version')];
    const modes = await page
      .getByRole('group', { name: 'Compare mode' })
      .getByRole('button')
      .count();
    await browser.close();

    expect(modes).toBe(6);
    expect(widths[0]).toBe(widths[1]);
    expect(half).not.toBe(full);
  });

  it('builds the git command from the ticked pages when opened as a file', async ({ tempDir }) => {
    const results = [changed, { ...changed, page: 'pricing' }];
    await writeFile(join(tempDir, 'index.html'), renderHtml(results, OPTIONS));
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`file://${join(tempDir, 'index.html')}`);

    const hidden = await page.locator('#approve').isHidden();
    await page.getByLabel('Approve home').check();
    await page.getByRole('link', { name: /pricing/ }).click();
    await page.getByLabel('Approve pricing').check();
    const command = await page.locator('#command').textContent();
    await page.getByRole('link', { name: /home/ }).click();
    await page.getByLabel('Approve home').uncheck();
    const fewer = await page.locator('#command').textContent();
    await browser.close();

    expect(hidden).toBe(true);
    expect(command).toBe(
      'git commit --allow-empty -m "chore: approve visual changes" --trailer "Blinkplate-Approved: home, pricing"',
    );
    expect(fewer).toBe(
      'git commit --allow-empty -m "chore: approve visual changes" --trailer "Blinkplate-Approved: pricing"',
    );
  });

  it('projects the CI result as pages are approved or rejected', async ({ tempDir }) => {
    const results = [changed, { ...changed, page: 'pricing' }];
    await writeFile(join(tempDir, 'index.html'), renderHtml(results, OPTIONS));
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`file://${join(tempDir, 'index.html')}`);
    const projection = page.locator('#projection');

    const undecided = await projection.textContent();
    await page.getByLabel('Approve home').check();
    await page.getByRole('link', { name: /pricing/ }).click();
    await page.getByRole('button', { name: 'Reject pricing' }).click();
    const rejected = await projection.textContent();
    const pricingBox = await page.getByLabel('Approve pricing').isChecked();
    await page.getByLabel('Approve pricing').check();
    const approved = await projection.textContent();
    const rejectPressed = await page
      .getByRole('button', { name: 'Reject pricing' })
      .getAttribute('aria-pressed');
    await browser.close();

    expect(undecided).toBe('CI fails until you decide: home, pricing.');
    expect(rejected).toBe('CI stays red: rejected pricing. Fix the code and push.');
    expect(pricingBox).toBe(false);
    expect(approved).toBe('CI passes once this approval is pushed.');
    expect(rejectPressed).toBe('false');
  });

  it('commits the approval when served by open', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: sitePage('base') });
    git(tempDir, ['config', 'user.name', 'Test']);
    git(tempDir, ['config', 'user.email', 'test@example.com']);
    const report = join(tempDir, 'blinkplate-report');
    await mkdir(report);
    await writeFile(join(report, 'result.json'), JSON.stringify([changed]));
    await writeFile(join(report, 'index.html'), renderHtml([changed], OPTIONS));
    const port = await freePort();
    const server = await serveReport({
      dir: report,
      port,
      cwd: tempDir,
      trailer: OPTIONS.trailer,
      env: {},
    });
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/`);

    await page.getByLabel('Approve home').check();
    await page.getByRole('button', { name: 'Approve selected' }).click();
    await page.getByText('Committed approval for home. Push to re-run CI.').waitFor();
    const copyHidden = await page.locator('#copy').isHidden();
    await browser.close();
    server.close();

    expect(copyHidden).toBe(true);
    expect(git(tempDir, ['log', '-1', '--format=%s'])).toBe('chore: approve visual changes');
    expect(
      git(tempDir, ['log', '-1', '--format=%(trailers:key=Blinkplate-Approved,valueonly)']),
    ).toBe('home');
  });

  it('shows the error when the server rejects the approval', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: sitePage('base') });
    const report = join(tempDir, 'blinkplate-report');
    await mkdir(report);
    await writeFile(join(report, 'result.json'), JSON.stringify([]));
    await writeFile(join(report, 'index.html'), renderHtml([changed], OPTIONS));
    const port = await freePort();
    const server = await serveReport({
      dir: report,
      port,
      cwd: tempDir,
      trailer: OPTIONS.trailer,
      env: {},
    });
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/`);

    await page.getByLabel('Approve home').check();
    await page.getByRole('button', { name: 'Approve selected' }).click();
    const message = await page
      .getByRole('status')
      .filter({ hasText: 'Approval failed' })
      .textContent();
    await browser.close();
    server.close();

    expect(message).toBe('Approval failed: Not a changed page: home');
  });
});
