import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { autoImages } from './auto';
import { STATE, type Result } from '@/shared/types';
import { it } from '@/test-support';

const REPO = 'https://api.github.com/repos/acme/web';
const env = { GITHUB_TOKEN: 't', GITHUB_REPOSITORY: 'acme/web' };
const results = [
  {
    page: 'home',
    state: STATE.changed,
    base: 'base/h.png',
    head: null,
    diff: null,
  } as unknown as Result,
];

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('autoImages', () => {
  it('returns the url of the published images', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'base'));
    await writeFile(join(tempDir, 'base', 'h.png'), 'png');
    server.use(
      http.get(`${REPO}/git/matching-refs/heads/blinkplate-images`, () => HttpResponse.json([])),
      http.post(`${REPO}/git/blobs`, () => HttpResponse.json({ sha: 'b' })),
      http.post(`${REPO}/git/trees`, () => HttpResponse.json({ sha: 't' })),
      http.post(`${REPO}/git/commits`, () => HttpResponse.json({ sha: 'c1' })),
      http.post(`${REPO}/git/refs`, () => HttpResponse.json({})),
    );

    const url = await autoImages({
      env,
      pr: '7',
      outDir: tempDir,
      results,
      name: 'web',
      log: () => true,
    });

    expect(url).toBe('https://github.com/acme/web/raw/c1/7/web');
  });

  it('logs why and returns nothing when the push is refused', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'base'));
    await writeFile(join(tempDir, 'base', 'h.png'), 'png');
    server.use(
      http.post(
        `${REPO}/git/blobs`,
        () => new HttpResponse(null, { status: 403, statusText: 'Forbidden' }),
      ),
    );
    const lines: string[] = [];

    const url = await autoImages({
      env,
      pr: '7',
      outDir: tempDir,
      results,
      name: undefined,
      log: (line) => lines.push(line) > 0,
    });

    expect(url).toBeUndefined();
    expect(lines.join('')).toMatch(/Images not published: .*403/);
  });
});
