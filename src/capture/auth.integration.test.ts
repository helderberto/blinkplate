import { writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';

import { captureShots } from './capture';
import { parseConfig } from '@/config/config';
import { SetupError } from '@/shared/errors';
import { freePort, it, page } from '@/test-support';
import { SIDE } from '@/shared/types';

const COOKIE = 'session=abc';

const FORM = page(
  '<form method="post" action="/login"><label>Email<input name="email"></label><button>Sign in</button></form>',
);

const serve = (port: number): Promise<Server> =>
  new Promise((resolve) => {
    const server = createServer((req, res) => {
      const signedIn = req.headers.cookie?.includes(COOKIE) === true;
      if (req.method === 'POST') {
        res.writeHead(302, { location: '/admin', 'set-cookie': `${COOKIE}; Path=/` });
        res.end();
        return;
      }
      const html = { 'content-type': 'text/html' };
      if (req.url === '/login') {
        res.writeHead(200, html);
        res.end(FORM);
      } else if (signedIn) {
        res.writeHead(200, html);
        res.end(page('<h1>Secret dashboard</h1>'));
      } else {
        res.writeHead(401, html);
        res.end(page('<h1>Signed out</h1>'));
      }
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });

const SCRIPT = `export default async ({ page, baseUrl }) => {
  await page.goto(new URL('/login', baseUrl).href);
  await page.getByLabel('Email').fill('qa@example.com');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/admin');
};
`;

const configFor = (port: number, script: string) =>
  parseConfig({
    start: 'unused',
    url: `http://127.0.0.1:${port}`,
    pages: [
      { name: 'admin', path: '/admin' },
      { name: 'public', path: '/admin', auth: false },
    ],
    viewports: [{ name: 'desktop', width: 640, height: 400 }],
    auth: { script },
  });

const signedInRun = async (options: { script: string; dir: string }) => {
  await writeFile(join(options.dir, options.script), SCRIPT);
  const port = await freePort();
  const server = await serve(port);
  const lines: string[] = [];
  const shots = await captureShots({
    config: configFor(port, options.script),
    configDir: options.dir,
    outDir: options.dir,
    side: SIDE.head,
    log: (line) => lines.push(line) > 0,
  });
  server.close();
  return { statuses: shots.map((shot) => shot.status), log: lines.join('') };
};

describe('captureShots with auth', () => {
  it('signs in with a .mjs script and captures auth:false pages signed out', async ({
    tempDir,
  }) => {
    const { statuses, log } = await signedInRun({ script: 'blinkplate.auth.mjs', dir: tempDir });

    expect(statuses).toEqual([200, 401]);
    expect(log).toMatch(/head: signed in with .*blinkplate\.auth\.mjs/);
  });

  it('signs in with a .ts script', async ({ tempDir }) => {
    const { statuses } = await signedInRun({ script: 'blinkplate.auth.ts', dir: tempDir });

    expect(statuses).toEqual([200, 401]);
  });

  it('fails with a SetupError naming the side and script when the script throws', async ({
    tempDir,
  }) => {
    await writeFile(
      join(tempDir, 'bad.mjs'),
      'export default async () => { throw new Error("wrong password"); };',
    );
    const port = await freePort();
    const server = await serve(port);

    const error = await captureShots({
      config: configFor(port, 'bad.mjs'),
      configDir: tempDir,
      outDir: tempDir,
      side: SIDE.base,
    }).catch((caught: unknown) => caught);
    server.close();

    expect(error).toBeInstanceOf(SetupError);
    expect((error as Error).message).toMatch(/base.*bad\.mjs.*wrong password/);
  });

  it('fails with a SetupError when the script is missing', async ({ tempDir }) => {
    const port = await freePort();

    await expect(
      captureShots({
        config: configFor(port, 'nope.mjs'),
        configDir: tempDir,
        outDir: tempDir,
        side: SIDE.head,
      }),
    ).rejects.toThrow(/head.*nope\.mjs/);
  });
});
