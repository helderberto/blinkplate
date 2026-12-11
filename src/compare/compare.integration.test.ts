import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { PNG } from 'pngjs';

import { NOT_APPROVED } from './approval';
import { compareSides } from './compare';
import { parseConfig } from '@/config/config';
import { it } from '@/test-support';
import { STATE, type Shot } from '@/shared/types';

const config = parseConfig({
  start: 'unused',
  url: 'http://127.0.0.1:1',
  pages: [{ name: 'home', path: '/' }],
});

const shot = (file: string | null): Shot => ({
  page: 'home',
  viewport: 'desktop',
  file,
  status: 200,
  pageErrors: [],
  consoleErrors: [],
  error: null,
});

const writePng = async (dir: string, image: { file: string; paint: (index: number) => number }) => {
  const { file, paint } = image;
  const png = new PNG({ width: 2, height: 2 });
  png.data = Buffer.from(Array.from({ length: 4 }, (_, index) => [paint(index), 0, 0, 255]).flat());
  await mkdir(join(dir, file, '..'), { recursive: true });
  await writeFile(join(dir, file), PNG.sync.write(png));
};

describe('compareSides', () => {
  it('writes a diff image for a page that changed', async ({ tempDir }) => {
    await writePng(tempDir, { file: 'base/home--desktop.png', paint: () => 0 });
    await writePng(tempDir, {
      file: 'head/home--desktop.png',
      paint: (index) => (index === 0 ? 255 : 0),
    });

    const [result] = await compareSides({
      outDir: tempDir,
      base: [shot('base/home--desktop.png')],
      head: [shot('head/home--desktop.png')],
      config,
      manual: NOT_APPROVED,
    });

    expect(result).toMatchObject({ state: STATE.changed, ratio: 0.25 });
    expect(existsSync(join(tempDir, 'diff/home--desktop.png'))).toBe(true);
  });

  it('treats a page the baseline could not render as fully changed', async ({ tempDir }) => {
    await writePng(tempDir, { file: 'head/home--desktop.png', paint: (index) => index * 60 });

    const [result] = await compareSides({
      outDir: tempDir,
      base: [{ ...shot(null), error: 'net::ERR_CONNECTION_REFUSED' }],
      head: [shot('head/home--desktop.png')],
      config,
      manual: NOT_APPROVED,
    });

    expect(result).toMatchObject({ state: STATE.changed, ratio: 1, diff: null });
  });
});
