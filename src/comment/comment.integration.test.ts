import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { commentCommand } from './comment';
import { MARKER } from './body';
import { writeStatusData } from '@/status/data';
import { EXIT } from '@/shared/constants';
import { it } from '@/test-support';

const API = 'https://api.example.test';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const env = { GITHUB_TOKEN: 'tok', GITHUB_REPOSITORY: 'acme/web', GITHUB_API_URL: API };

describe('commentCommand', () => {
  it('posts report.md with the marker, taking the pull request from the event file', async ({
    tempDir,
  }) => {
    await mkdir(join(tempDir, 'blinkplate-report'));
    await writeFile(join(tempDir, 'blinkplate-report', 'report.md'), '## blinkplate\n');
    await writeFile(join(tempDir, 'event.json'), JSON.stringify({ pull_request: { number: 3 } }));
    const posted: unknown[] = [];
    server.use(
      http.get(`${API}/repos/acme/web/issues/3/comments`, () => HttpResponse.json([])),
      http.post(`${API}/repos/acme/web/issues/3/comments`, async ({ request }) => {
        posted.push(await request.json());
        return HttpResponse.json({ id: 1 }, { status: 201 });
      }),
    );

    const code = await commentCommand({
      cwd: tempDir,
      out: 'blinkplate-report',
      pr: undefined,
      env: { ...env, GITHUB_EVENT_PATH: join(tempDir, 'event.json') },
    });

    expect(code).toBe(EXIT.ok);
    expect(posted).toEqual([{ body: `${MARKER}\n## blinkplate\n` }]);
  });

  it('fails with a setup error when there is no report', async ({ tempDir }) => {
    await expect(
      commentCommand({ cwd: tempDir, out: 'blinkplate-report', pr: '1', env }),
    ).rejects.toThrow(/report\.md/);
  });

  it('fails with a setup error when the token is missing', async ({ tempDir }) => {
    await expect(
      commentCommand({ cwd: tempDir, out: 'blinkplate-report', pr: '1', env: {} }),
    ).rejects.toThrow(/GITHUB_TOKEN/);
  });

  it('adds the decision checklist and state marker when the report has status data', async ({
    tempDir,
  }) => {
    await mkdir(join(tempDir, 'blinkplate-report'));
    await writeFile(join(tempDir, 'blinkplate-report', 'report.md'), '## blinkplate\n');
    await writeStatusData({
      dir: join(tempDir, 'blinkplate-report'),
      data: { sha: 'abc', pages: ['home'], broken: [], target: null },
    });
    const posted: { body: string }[] = [];
    server.use(
      http.get(`${API}/repos/acme/web/issues/3/comments`, () => HttpResponse.json([])),
      http.post(`${API}/repos/acme/web/issues/3/comments`, async ({ request }) => {
        posted.push((await request.json()) as { body: string });
        return HttpResponse.json({ id: 1 }, { status: 201 });
      }),
    );

    await commentCommand({ cwd: tempDir, out: 'blinkplate-report', pr: '3', env });

    expect(posted[0]?.body).toContain('- [ ] Approve home\n- [ ] Reject home');
    expect(posted[0]?.body).toContain('<!-- blinkplate:state {"sha":"abc"');
  });
});
