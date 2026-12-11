import { existsSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';

import { captureShots } from './capture';
import { parseConfig } from '@/config/config';
import { freePort, it, page } from '@/test-support';
import { SIDE } from '@/shared/types';

const PAGES: Record<string, { status: number; body: string }> = {
  '/': { status: 200, body: page('<h1>Home</h1>') },
  '/missing': { status: 404, body: page('<h1>Not found</h1>') },
  '/noisy': {
    status: 200,
    body: page('<h1>Noisy</h1><script>console.error("bad thing");throw new Error("boom")</script>'),
  },
};

const serve = (port: number): Promise<Server> =>
  new Promise((resolve) => {
    const server = createServer((req, res) => {
      const found = PAGES[req.url ?? '/'] ?? { status: 404, body: '' };
      res.writeHead(found.status, { 'content-type': 'text/html' });
      res.end(found.body);
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });

const configFor = (port: number) =>
  parseConfig({
    start: 'unused',
    url: `http://127.0.0.1:${port}`,
    pages: [
      { name: 'home', path: '/' },
      { name: 'missing', path: '/missing' },
      { name: 'noisy', path: '/noisy' },
    ],
    viewports: [{ name: 'desktop', width: 640, height: 400 }],
  });

describe('captureShots', () => {
  it('screenshots each page and records how it loaded', async ({ tempDir }) => {
    const port = await freePort();
    const server = await serve(port);

    const shots = await captureShots({
      config: configFor(port),
      outDir: tempDir,
      side: SIDE.head,
      configDir: tempDir,
    });
    server.close();

    const [home, missing, noisy] = shots;
    expect(home).toMatchObject({ page: 'home', status: 200, pageErrors: [], consoleErrors: [] });
    expect(existsSync(join(tempDir, home?.file ?? 'none'))).toBe(true);
    expect(missing?.status).toBe(404);
    expect(noisy?.consoleErrors).toEqual(['bad thing']);
    expect(noisy?.pageErrors).toEqual(['boom']);
  });

  it('records a page that cannot load', async ({ tempDir }) => {
    const port = await freePort();

    const shots = await captureShots({
      config: configFor(port),
      outDir: tempDir,
      side: SIDE.head,
      configDir: tempDir,
    });

    expect(shots[0]?.file).toBeNull();
    expect(shots[0]?.error).toMatch(/ERR_CONNECTION_REFUSED/);
  });
});
