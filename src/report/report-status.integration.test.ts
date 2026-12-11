import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { chromium } from 'playwright';

import { serveReport } from './open';
import { renderHtml } from './report-html';
import { freePort, it } from '@/test-support';
import { writeStatusData } from '@/status/data';
import { renderState } from '@/status/state';
import { STATE, type Result } from '@/shared/types';

const API = 'https://api.example.test';
const github = setupServer();
beforeAll(() => github.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => github.resetHandlers());
afterAll(() => github.close());

const changed: Result = {
  page: 'home',
  viewport: 'desktop',
  state: STATE.changed,
  approvedBy: null,
  ratio: 0.1,
  problems: [],
  base: 'base/home.png',
  head: 'head/home.png',
  diff: 'diff/home.png',
};

const OPTIONS = { trailer: 'Blinkplate-Approved', commentUrl: 'https://github.test/c/5' };

describe('report page in status mode', () => {
  it('projects the blinkplate check and links the comment when opened as a file', async ({
    tempDir,
  }) => {
    await writeFile(join(tempDir, 'index.html'), renderHtml([changed], OPTIONS));
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`file://${join(tempDir, 'index.html')}`);

    const undecided = await page.locator('#projection').textContent();
    await page.getByLabel('Approve home').check();
    const approved = await page.locator('#projection').textContent();
    const link = await page.getByRole('link', { name: 'pull request comment' }).isVisible();
    const submitHidden = await page.locator('#approve').isHidden();
    await browser.close();

    expect(undecided).toBe('The blinkplate check stays pending until you decide: home.');
    expect(approved).toBe('Sets the blinkplate check to passing.');
    expect(link).toBe(true);
    expect(submitHidden).toBe(true);
  });

  it('rejects a page through the server and shows the new check', async ({ tempDir }) => {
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
        commentUrl: OPTIONS.commentUrl,
      },
    };
    const report = join(tempDir, 'blinkplate-report');
    await mkdir(report);
    await writeFile(join(report, 'index.html'), renderHtml([changed], OPTIONS));
    await writeStatusData({ dir: report, data });
    const statuses: unknown[] = [];
    github.use(
      http.get(`${API}/repos/acme/web/issues/comments/5`, () =>
        HttpResponse.json({ id: 5, body: renderState(data), html_url: OPTIONS.commentUrl }),
      ),
      http.patch(`${API}/repos/acme/web/issues/comments/5`, () => HttpResponse.json({})),
      http.post(`${API}/repos/acme/web/statuses/sha1`, async ({ request }) => {
        statuses.push(await request.json());
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const port = await freePort();
    const server = await serveReport({
      dir: report,
      port,
      cwd: tempDir,
      trailer: OPTIONS.trailer,
      env: { GITHUB_TOKEN: 'tok' },
    });
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/`);

    const submit = page.getByRole('button', { name: 'Submit decisions' });
    const disabled = await submit.isDisabled();
    await page.getByRole('button', { name: 'Reject' }).click();
    await submit.click();
    const message = await page
      .getByRole('status')
      .filter({ hasText: 'blinkplate check' })
      .textContent();
    await browser.close();
    server.close();

    expect(disabled).toBe(true);
    expect(message).toBe('The blinkplate check is now failing: Rejected: home');
    expect(statuses).toMatchObject([{ state: 'failure', description: 'Rejected: home' }]);
  });
});
