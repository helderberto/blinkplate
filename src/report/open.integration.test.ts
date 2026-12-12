import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { reportUrl, serveReport } from './open';
import { writeStatusData } from '@/status/data';
import { renderState } from '@/status/state';
import { commitHtml, createSite, freePort, git, it, page } from '@/test-support';
import { TOKEN_HEADER } from '@/shared/constants';
import { STATE, type Result } from '@/shared/types';

const API = 'https://api.example.test';
const github = setupServer();
beforeAll(() => github.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => github.resetHandlers());
afterAll(() => github.close());

const result = (name: string, state: Result['state']): Result => ({
  page: name,
  viewport: 'desktop',
  state,
  approvedBy: null,
  ratio: 0.1,
  problems: [],
  base: null,
  head: null,
  diff: null,
});

const start = async (tempDir: string, env: NodeJS.ProcessEnv = {}) => {
  await createSite({ dir: tempDir, html: page('base') });
  git(tempDir, ['config', 'user.name', 'Test']);
  git(tempDir, ['config', 'user.email', 'test@example.com']);
  await commitHtml({ dir: tempDir, html: page('new') });
  const report = join(tempDir, 'blinkplate-report');
  await mkdir(report);
  await writeFile(
    join(report, 'result.json'),
    JSON.stringify([result('home', STATE.changed), result('about', STATE.unchanged)]),
  );
  await writeFile(join(report, 'index.html'), '<html><head></head><body>report</body></html>');
  const port = await freePort();
  const server = await serveReport({
    dir: report,
    port,
    cwd: tempDir,
    trailer: 'Blinkplate-Approved',
    env,
  });
  const url = `http://127.0.0.1:${port}`;
  const html = await (await fetch(`${url}/`)).text();
  const token = /<meta name="blinkplate-token" content="([0-9a-f]+)">/.exec(html)?.[1] ?? '';
  return { server, url, token };
};

const post = (url: string, init: { token?: string; body: unknown }) =>
  fetch(`${url}/api/approve`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(init.token === undefined ? {} : { [TOKEN_HEADER]: init.token }),
    },
    body: JSON.stringify(init.body),
  });

describe('serveReport', () => {
  it('serves the report folder and nothing outside it', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'index.html'), '<h1>report</h1>');
    const port = await freePort();

    const server = await serveReport({ dir: tempDir, port, cwd: tempDir, trailer: 'T', env: {} });
    const index = await fetch(`http://127.0.0.1:${port}/`);
    const outside = await fetch(`http://127.0.0.1:${port}/..%2f..%2fetc%2fpasswd`);
    server.close();

    expect(index.status).toBe(200);
    expect(index.headers.get('content-type')).toContain('text/html');
    expect(await index.text()).toBe('<h1>report</h1>');
    expect(outside.status).toBe(404);
  });

  it('serves on a free port when the asked port is taken', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'index.html'), '<h1>report</h1>');
    const port = await freePort();
    const taken = createServer().listen(port, '127.0.0.1');
    await once(taken, 'listening');

    const server = await serveReport({ dir: tempDir, port, cwd: tempDir, trailer: 'T', env: {} });
    const url = reportUrl(server);
    const index = await fetch(url);
    server.close();
    taken.close();

    expect(url).not.toBe(`http://127.0.0.1:${port}/`);
    expect(await index.text()).toBe('<h1>report</h1>');
  });

  it('injects a random token into the index and listens on loopback only', async ({ tempDir }) => {
    const { server, token } = await start(tempDir);
    const address = server.address();
    server.close();

    expect(token).toMatch(/^[0-9a-f]{32}$/);
    expect(address).toMatchObject({ address: '127.0.0.1' });
  });

  it('commits an approval for changed pages with the token', async ({ tempDir }) => {
    const { server, url, token } = await start(tempDir);

    const response = await post(url, { token, body: { pages: ['home'] } });
    server.close();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ pages: ['home'] });
    expect(
      git(tempDir, ['log', '-1', '--format=%(trailers:key=Blinkplate-Approved,valueonly)']),
    ).toBe('home');
  });

  it('rejects a page that did not change with 400', async ({ tempDir }) => {
    const { server, url, token } = await start(tempDir);
    const before = git(tempDir, ['rev-parse', 'HEAD']);

    const response = await post(url, { token, body: { pages: ['about'] } });
    server.close();

    expect(response.status).toBe(400);
    expect(git(tempDir, ['rev-parse', 'HEAD'])).toBe(before);
  });

  it('rejects malformed JSON with 400', async ({ tempDir }) => {
    const { server, url, token } = await start(tempDir);

    const response = await fetch(`${url}/api/approve`, {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token },
      body: '{nope',
    });
    server.close();

    expect(response.status).toBe(400);
  });

  it('rejects a missing or wrong token with 403', async ({ tempDir }) => {
    const { server, url } = await start(tempDir);
    const before = git(tempDir, ['rev-parse', 'HEAD']);

    const missing = await post(url, { body: { pages: ['home'] } });
    const wrong = await post(url, { token: 'f'.repeat(32), body: { pages: ['home'] } });
    server.close();

    expect([missing.status, wrong.status]).toEqual([403, 403]);
    expect(git(tempDir, ['rev-parse', 'HEAD'])).toBe(before);
  });

  it('answers other methods on the approve path with 404', async ({ tempDir }) => {
    const { server, url } = await start(tempDir);

    const response = await fetch(`${url}/api/approve`);
    server.close();

    expect(response.status).toBe(404);
  });

  describe('when the report was made with --status', () => {
    const data = {
      sha: 'sha1',
      pages: ['home'],
      broken: [],
      target: {
        owner: 'acme',
        repo: 'web',
        pr: 3,
        apiUrl: API,
        commentId: 5,
        commentUrl: 'https://github.test/c/5',
      },
    };

    it('ticks the comment and sets the status instead of committing', async ({ tempDir }) => {
      const { server, url, token } = await start(tempDir, { GITHUB_TOKEN: 'tok' });
      await writeStatusData({ dir: join(tempDir, 'blinkplate-report'), data });
      const before = git(tempDir, ['rev-parse', 'HEAD']);
      const statuses: unknown[] = [];
      github.use(
        http.get(`${API}/repos/acme/web/issues/comments/5`, () =>
          HttpResponse.json({ id: 5, body: renderState(data), html_url: 'u' }),
        ),
        http.patch(`${API}/repos/acme/web/issues/comments/5`, () => HttpResponse.json({})),
        http.post(`${API}/repos/acme/web/statuses/sha1`, async ({ request }) => {
          statuses.push(await request.json());
          return HttpResponse.json({}, { status: 201 });
        }),
      );

      const response = await post(url, { token, body: { pages: ['home'] } });
      server.close();

      expect(response.status).toBe(200);
      expect(statuses).toMatchObject([{ state: 'success', context: 'blinkplate' }]);
      expect(git(tempDir, ['rev-parse', 'HEAD'])).toBe(before);
    });
  });
});
