import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { publishStatus } from './publish';
import { STATE, type Result } from '@/shared/types';
import { it } from '@/test-support';

const API = 'https://api.example.test';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const result = (page: string, state: Result['state']): Result => ({
  page,
  viewport: 'desktop',
  state,
  approvedBy: null,
  ratio: 0.1,
  problems: [],
  base: null,
  head: null,
  diff: null,
});

const setup = async (tempDir: string) => {
  const outDir = join(tempDir, 'blinkplate-report');
  await mkdir(outDir);
  await writeFile(join(outDir, 'report.md'), '## blinkplate\n');
  await writeFile(
    join(tempDir, 'event.json'),
    JSON.stringify({ pull_request: { number: 3, head: { sha: 'head1' } } }),
  );
  return outDir;
};

const env = (tempDir: string) => ({
  GITHUB_TOKEN: 'tok',
  GITHUB_REPOSITORY: 'acme/web',
  GITHUB_API_URL: API,
  GITHUB_SHA: 'merge1',
  GITHUB_EVENT_PATH: join(tempDir, 'event.json'),
});

const mockGitHub = () => {
  const comments: { body: string }[] = [];
  const statuses: { sha: string; body: Record<string, string> }[] = [];
  server.use(
    http.get(`${API}/repos/acme/web/issues/3/comments`, () => HttpResponse.json([])),
    http.post(`${API}/repos/acme/web/issues/3/comments`, async ({ request }) => {
      comments.push((await request.json()) as { body: string });
      return HttpResponse.json({ id: 8, html_url: 'https://github.test/c/8' }, { status: 201 });
    }),
    http.post(`${API}/repos/acme/web/statuses/:sha`, async ({ request, params }) => {
      statuses.push({
        sha: String(params['sha']),
        body: (await request.json()) as Record<string, string>,
      });
      return HttpResponse.json({}, { status: 201 });
    }),
  );
  return { comments, statuses };
};

const publish = async (
  tempDir: string,
  {
    results,
    comment = true,
    name,
  }: { results: readonly Result[]; comment?: boolean; name?: string },
) =>
  publishStatus({
    cwd: tempDir,
    out: 'blinkplate-report',
    results,
    pr: undefined,
    name,
    comment,
    reportUrl: 'https://reports.test/pr-3',
    trailer: 'Blinkplate-Approved',
    env: env(tempDir),
    log: () => true,
  });

describe('publishStatus', () => {
  it('comments, then sets a pending status on the pull request head, linked to the comment', async ({
    tempDir,
  }) => {
    const outDir = await setup(tempDir);
    const { comments, statuses } = mockGitHub();

    await publish(tempDir, {
      results: [result('home', STATE.changed), result('about', STATE.changed)],
    });

    expect(comments[0]?.body).toContain('- [ ] Approve home');
    expect(statuses).toEqual([
      {
        sha: 'head1',
        body: {
          state: 'pending',
          context: 'blinkplate',
          description: '2 changes await review',
          target_url: 'https://github.test/c/8',
        },
      },
    ]);
    expect(JSON.parse(await readFile(join(outDir, 'status.json'), 'utf8'))).toMatchObject({
      sha: 'head1',
      pages: ['home', 'about'],
      target: { owner: 'acme', repo: 'web', pr: 3, commentId: 8, apiUrl: API },
    });
  });

  it('names the check, the comment state and status.json for a named run', async ({ tempDir }) => {
    const outDir = await setup(tempDir);
    const { comments, statuses } = mockGitHub();

    await publish(tempDir, { results: [result('home', STATE.changed)], name: 'web' });

    expect(statuses[0]?.body).toMatchObject({ context: 'blinkplate/web' });
    expect(comments[0]?.body.startsWith('<!-- blinkplate:web -->')).toBe(true);
    expect(comments[0]?.body).toContain('"name":"web"');
    expect(JSON.parse(await readFile(join(outDir, 'status.json'), 'utf8'))).toMatchObject({
      name: 'web',
    });
  });

  it('rewrites the report so a static copy links to the comment', async ({ tempDir }) => {
    const outDir = await setup(tempDir);
    mockGitHub();

    await publish(tempDir, { results: [result('home', STATE.changed)] });

    const html = await readFile(join(outDir, 'index.html'), 'utf8');
    expect(html).toContain('<a href="https://github.test/c/8">pull request comment</a>');
  });

  it('leaves the report alone when there is no comment to link', async ({ tempDir }) => {
    const outDir = await setup(tempDir);
    mockGitHub();

    await publish(tempDir, { results: [result('home', STATE.changed)], comment: false });

    expect(existsSync(join(outDir, 'index.html'))).toBe(false);
  });

  it('fails the status on a broken page', async ({ tempDir }) => {
    await setup(tempDir);
    const { statuses } = mockGitHub();

    await publish(tempDir, {
      results: [result('cart', STATE.broken), result('home', STATE.changed)],
    });

    expect(statuses[0]?.body).toMatchObject({ state: 'failure', description: 'Broken: cart' });
  });

  it('passes the status when nothing waits for review, linking the report without --comment', async ({
    tempDir,
  }) => {
    await setup(tempDir);
    const { comments, statuses } = mockGitHub();

    await publish(tempDir, { results: [result('home', STATE.approved)], comment: false });

    expect(comments).toEqual([]);
    expect(statuses[0]?.body).toMatchObject({
      state: 'success',
      target_url: 'https://reports.test/pr-3',
    });
  });

  it('stores no target when the comment is not posted', async ({ tempDir }) => {
    const outDir = await setup(tempDir);
    mockGitHub();

    await publish(tempDir, { results: [result('home', STATE.changed)], comment: false });

    expect(JSON.parse(await readFile(join(outDir, 'status.json'), 'utf8')).target).toBeNull();
  });

  it('is a setup error without a token', async ({ tempDir }) => {
    await setup(tempDir);

    await expect(
      publishStatus({
        cwd: tempDir,
        out: 'blinkplate-report',
        results: [result('home', STATE.changed)],
        pr: '3',
        comment: false,
        reportUrl: undefined,
        trailer: 'Blinkplate-Approved',
        env: { GITHUB_REPOSITORY: 'acme/web', GITHUB_SHA: 'x' },
        log: () => true,
      }),
    ).rejects.toThrow(/GITHUB_TOKEN/);
  });
});
