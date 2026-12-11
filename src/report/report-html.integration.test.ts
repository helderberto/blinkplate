import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { chromium } from 'playwright';
import { PNG } from 'pngjs';

import { renderHtml } from './report-html';
import { it } from '@/test-support';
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

const writeImage = async (dir: string, file: string) => {
  await mkdir(join(dir, file, '..'), { recursive: true });
  await writeFile(join(dir, file), PNG.sync.write(new PNG({ width: 200, height: 100 })));
};

describe('report page', () => {
  it('switches to the slider and shows half of the baseline over the new version', async ({
    tempDir,
  }) => {
    await Promise.all(
      ['base/home.png', 'head/home.png', 'diff/home.png'].map((file) => writeImage(tempDir, file)),
    );
    await writeFile(join(tempDir, 'index.html'), renderHtml([changed]));
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`file://${join(tempDir, 'index.html')}`);

    await page.getByRole('button', { name: 'Slider' }).click();
    const views = await page.getByRole('group', { name: 'View' }).getByRole('button').count();
    const baselineWidth = await page
      .getByAltText('Baseline')
      .last()
      .evaluate((img) => img.getBoundingClientRect().width);
    const newWidth = await page
      .getByAltText('New version')
      .last()
      .evaluate((img) => img.getBoundingClientRect().width);
    const visibleBaseline = await page
      .locator('.top')
      .evaluate((top) => top.getBoundingClientRect().width);
    await browser.close();

    expect(views).toBe(3);
    expect(baselineWidth).toBe(newWidth);
    expect(visibleBaseline).toBe(newWidth / 2);
  });
});
