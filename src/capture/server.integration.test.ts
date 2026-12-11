import { join } from 'node:path';

import { SetupError } from '@/shared/errors';
import { startServer } from './server';
import { createSite, freePort, it, page } from '@/test-support';

const reachable = (url: string) =>
  fetch(url).then(
    () => true,
    () => false,
  );

describe('startServer', () => {
  it('waits until the app answers, and stops it', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('hi') });
    const port = await freePort();
    const url = `http://127.0.0.1:${port}`;

    const server = await startServer({
      command: `PORT=${port} node server.mjs`,
      cwd: tempDir,
      url,
      timeout: 15_000,
      logFile: join(tempDir, 'server.log'),
    });
    expect(await reachable(url)).toBe(true);

    await server.stop();
    expect(await reachable(url)).toBe(false);
  });

  it('fails setup when something already answers at the url', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('hi') });
    const port = await freePort();
    const url = `http://127.0.0.1:${port}`;
    const options = { cwd: tempDir, url, timeout: 15_000, logFile: join(tempDir, 'server.log') };
    const first = await startServer({ ...options, command: `PORT=${port} node server.mjs` });

    const second = startServer({ ...options, command: `PORT=${port} node server.mjs` });

    await expect(second).rejects.toThrow(SetupError);
    await expect(second).rejects.toThrow(/already answers/);
    await first.stop();
  });

  it('fails setup when the command exits before the app answers', async ({ tempDir }) => {
    const start = startServer({
      command: 'exit 3',
      cwd: tempDir,
      url: `http://127.0.0.1:${await freePort()}`,
      timeout: 15_000,
      logFile: join(tempDir, 'server.log'),
    });

    await expect(start).rejects.toThrow(SetupError);
    await expect(start).rejects.toThrow(/exited with code 3/);
  });

  it('fails setup when the app never answers', async ({ tempDir }) => {
    const start = startServer({
      command: 'sleep 30',
      cwd: tempDir,
      url: `http://127.0.0.1:${await freePort()}`,
      timeout: 500,
      logFile: join(tempDir, 'server.log'),
    });

    await expect(start).rejects.toThrow(/did not answer within 500ms/);
  });
});
