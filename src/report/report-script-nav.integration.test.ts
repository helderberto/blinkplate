import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { renderHtml } from './report-html';
import { it } from '@/test-support';
import { STATE, type Result } from '@/shared/types';

const style = (page: Page, prop: string) =>
  page.evaluate(
    `getComputedStyle([...document.querySelectorAll('.fb')].find((el) => el.offsetParent)).${prop}`,
  );

const result = (page: string, viewport: string): Result => ({
  page,
  viewport,
  state: STATE.changed,
  approvedBy: null,
  ratio: 0.1,
  problems: [],
  base: `base/${page}.png`,
  head: `head/${page}.png`,
  diff: `diff/${page}.png`,
});

const RESULTS = [
  result('home', 'desktop'),
  result('home', 'mobile'),
  result('pricing', 'desktop'),
  { ...result('about', 'desktop'), state: STATE.unchanged },
];

const open = async (
  dir: string,
  reducedMotion = false,
): Promise<{ browser: Browser; page: Page }> => {
  await writeFile(join(dir, 'index.html'), renderHtml(RESULTS, { trailer: 'Blinkplate-Approved' }));
  const browser = await chromium.launch();
  const page = await browser.newPage({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  await page.goto(`file://${join(dir, 'index.html')}`);
  return { browser, page };
};

describe('report navigation', () => {
  it('shows one viewport at a time through tabs', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);

    const first = await page
      .getByRole('tab', { name: /desktop/ })
      .first()
      .getAttribute('aria-selected');
    await page.getByRole('tab', { name: /mobile/ }).click();
    const visible = await page.evaluate(
      "[...document.querySelectorAll('[data-vp]')].filter((e) => e.offsetParent).map((e) => e.dataset.vp)",
    );
    await browser.close();

    expect(first).toBe('true');
    expect(visible).toEqual(['mobile']);
  });

  it('opens a page from the sidebar and marks it current', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);

    await page.getByRole('link', { name: /pricing/ }).click();
    await page.locator('#p-1').waitFor();
    const heading = await page.locator('.page:visible h2').textContent();
    const current = await page.locator('.row[aria-current]').getAttribute('data-page');
    const shown = await page.locator('.page:visible').count();
    await browser.close();

    expect(heading).toBe('pricing');
    expect(current).toBe('pricing');
    expect(shown).toBe(1);
  });

  it('filters the list by name and by state', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);

    await page.getByRole('searchbox').fill('pri');
    const searched = await page.locator('.row:visible').count();
    await page.getByRole('searchbox').fill('');
    await page.getByLabel(/unchanged/).uncheck();
    const filtered = await page.locator('.row:visible').count();
    await browser.close();

    expect(searched).toBe(1);
    expect(filtered).toBe(2);
  });

  it('alternates baseline and new in blink mode, and pauses', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);

    await page.getByRole('button', { name: 'Blink' }).click();
    const animated = await style(page, 'animationName');
    await page.getByRole('button', { name: 'Pause' }).click();
    const state = await style(page, 'animationPlayState');
    await browser.close();

    expect(animated).toBe('flip');
    expect(state).toBe('paused');
  });

  it('holds the baseline on hold to compare', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);

    await page.getByRole('button', { name: 'Blink' }).click();
    const hold = page.getByRole('button', { name: 'Hold to compare' });
    const box = (await hold.boundingBox()) as { x: number; y: number };
    await page.mouse.move(box.x + 5, box.y + 5);
    await page.mouse.down();
    const held = await style(page, 'opacity');
    await page.mouse.up();
    await browser.close();

    expect(held).toBe('1');
  });

  it('does not alternate on its own with reduced motion', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir, true);

    await page.getByRole('button', { name: 'Blink' }).click();
    const animated = await style(page, 'animationName');
    await browser.close();

    expect(animated).toBe('none');
  });

  it('toggles zoom to 100%', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);

    await page.getByRole('button', { name: '100%' }).click();
    const zoom = await page.evaluate("document.body.hasAttribute('data-zoom')");
    await browser.close();

    expect(zoom).toBe(true);
  });

  it('answers keyboard shortcuts', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);
    const heading = () => page.locator('.page:visible h2').textContent();

    await page.keyboard.press('j');
    await page.waitForFunction('location.hash === "#p-1"');
    const next = await heading();
    await page.keyboard.press('k');
    await page.waitForFunction('location.hash === "#p-0"');
    await page.keyboard.press('v');
    const viewport = await page.locator('[data-vp]:visible').getAttribute('data-vp');
    await page.keyboard.press('5');
    const mode = await page.evaluate('document.body.dataset.mode');
    await page.keyboard.press('a');
    const approved = await page.getByLabel('Approve home').isChecked();
    await page.keyboard.press('r');
    const rejected = await page
      .getByRole('button', { name: 'Reject home' })
      .getAttribute('aria-pressed');
    const afterReject = await page.getByLabel('Approve home').isChecked();
    await page.keyboard.press('?');
    const sheet = await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).isVisible();
    await browser.close();

    expect(next).toBe('pricing');
    expect(viewport).toBe('mobile');
    expect(mode).toBe('slider');
    expect(approved).toBe(true);
    expect(rejected).toBe('true');
    expect(afterReject).toBe(false);
    expect(sheet).toBe(true);
  });

  it('shows the decision in the sidebar and the progress in the dock', async ({ tempDir }) => {
    const { browser, page } = await open(tempDir);

    await page.getByLabel('Approve home').check();
    const mark = await page.locator('.row[data-page="home"] .mk').textContent();
    const progress = await page.locator('#progress').textContent();
    await browser.close();

    expect(mark).toBe('✓');
    expect(progress).toBe('1 of 2 decided');
  });
});
