import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { autoComment } from './auto';
import { it } from '@/test-support';

const API = 'https://api.example.test';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const env = { GITHUB_TOKEN: 'tok', GITHUB_REPOSITORY: 'acme/web', GITHUB_API_URL: API };

const writeReportMd = async (dir: string) => {
  await mkdir(join(dir, 'blinkplate-report'));
  await writeFile(join(dir, 'blinkplate-report', 'report.md'), '## blinkplate\n');
};

const collect = () => {
  const lines: string[] = [];
  return { lines, log: (line: string) => lines.push(line) > 0 };
};

describe('autoComment', () => {
  it('skips without a token and says how to turn it on', async ({ tempDir }) => {
    const { lines, log } = collect();

    await autoComment({ cwd: tempDir, out: 'blinkplate-report', pr: '1', env: {}, log });

    expect(lines.join('')).toMatch(/skipped.*GITHUB_TOKEN/);
  });

  it('posts the report when a token is set', async ({ tempDir }) => {
    await writeReportMd(tempDir);
    const { lines, log } = collect();
    server.use(
      http.get(`${API}/repos/acme/web/issues/2/comments`, () => HttpResponse.json([])),
      http.post(`${API}/repos/acme/web/issues/2/comments`, () =>
        HttpResponse.json({ id: 1 }, { status: 201 }),
      ),
    );

    await autoComment({ cwd: tempDir, out: 'blinkplate-report', pr: '2', env, log });

    expect(lines.join('')).toMatch(/posted/);
  });

  it('logs a failed post instead of throwing', async ({ tempDir }) => {
    await writeReportMd(tempDir);
    const { lines, log } = collect();
    server.use(
      http.get(`${API}/repos/acme/web/issues/2/comments`, () =>
        HttpResponse.json({}, { status: 403 }),
      ),
    );

    await autoComment({ cwd: tempDir, out: 'blinkplate-report', pr: '2', env, log });

    expect(lines.join('')).toMatch(/Comment failed.*403/);
  });

  it('returns the posted comment so a status can link to it', async ({ tempDir }) => {
    await writeReportMd(tempDir);
    server.use(
      http.get(`${API}/repos/acme/web/issues/2/comments`, () => HttpResponse.json([])),
      http.post(`${API}/repos/acme/web/issues/2/comments`, () =>
        HttpResponse.json({ id: 9, html_url: 'https://github.test/c/9' }, { status: 201 }),
      ),
    );

    const posted = await autoComment({
      cwd: tempDir,
      out: 'blinkplate-report',
      pr: '2',
      env,
      log: collect().log,
    });

    expect(posted).toEqual({ id: 9, url: 'https://github.test/c/9' });
  });
});
