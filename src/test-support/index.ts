import { execFileSync } from 'node:child_process';
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { test } from 'vitest';

import { withoutRepoEnv } from '@/git/env';

export const it = test.extend<{ tempDir: string }>({
  tempDir: async ({ task }, use) => {
    const dir = await mkdtemp(join(await realpath(tmpdir()), `blinkplate-${task.id}-`));
    await use(dir);
    await rm(dir, { recursive: true, force: true });
  },
});

export const git = (cwd: string, args: readonly string[]): string =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ],
    { cwd, encoding: 'utf8', env: withoutRepoEnv(process.env) },
  ).trim();

export const freePort = (): Promise<number> =>
  new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      server.close(() => resolve(port));
    });
  });

const SERVER = `import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
createServer((req, res) => {
  if (req.url === '/missing') { res.writeHead(404, { 'content-type': 'text/html' }); res.end('<h1>Not found</h1>'); return; }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(readFileSync('index.html'));
}).listen(Number(process.env.PORT), '127.0.0.1');
`;

export const page = (body: string) =>
  `<!DOCTYPE html><html><head><style>body{margin:0;font:16px sans-serif}</style></head><body>${body}</body></html>`;

interface Site {
  readonly dir: string;
  readonly html: string;
  readonly config?: Record<string, unknown>;
}

export const createSite = async (site: Site): Promise<void> => {
  const port = await freePort();
  const config = {
    start: `PORT=${port} node server.mjs`,
    url: `http://127.0.0.1:${port}`,
    pages: [{ name: 'home', path: '/' }],
    viewports: [{ name: 'desktop', width: 640, height: 400 }],
    startTimeout: 15_000,
    ...site.config,
  };
  await writeFile(join(site.dir, 'server.mjs'), SERVER);
  await writeFile(join(site.dir, 'index.html'), site.html);
  await writeFile(join(site.dir, 'blinkplate.config.json'), JSON.stringify(config, null, 2));
  await writeFile(join(site.dir, '.gitignore'), 'blinkplate-report/\n');
  git(site.dir, ['init', '--quiet', '--initial-branch=main']);
  git(site.dir, ['add', '.']);
  git(site.dir, ['commit', '--quiet', '-m', 'baseline']);
};

export const commitHtml = async (change: { dir: string; html: string; message?: string }) => {
  await writeFile(join(change.dir, 'index.html'), change.html);
  git(change.dir, ['commit', '--quiet', '--allow-empty', '-am', change.message ?? 'change']);
};
