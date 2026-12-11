import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { applyDecisions } from './apply';
import { renderState } from './state';
import type { StatusData } from './types';

const API = 'https://api.example.test';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const data: StatusData = {
  sha: 'sha1',
  pages: ['home', 'pricing'],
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
const env = { GITHUB_TOKEN: 'tok' };

const mockComment = (body: string) => {
  const patched: string[] = [];
  const statuses: { sha: string; body: Record<string, string> }[] = [];
  server.use(
    http.get(`${API}/repos/acme/web/issues/comments/5`, () =>
      HttpResponse.json({ id: 5, body, html_url: 'https://github.test/c/5' }),
    ),
    http.patch(`${API}/repos/acme/web/issues/comments/5`, async ({ request }) => {
      patched.push(((await request.json()) as { body: string }).body);
      return HttpResponse.json({});
    }),
    http.post(`${API}/repos/acme/web/statuses/:sha`, async ({ request, params }) => {
      statuses.push({
        sha: String(params['sha']),
        body: (await request.json()) as Record<string, string>,
      });
      return HttpResponse.json({}, { status: 201 });
    }),
  );
  return { patched, statuses };
};

describe('applyDecisions', () => {
  it('sets the named context for a named report', async () => {
    const named = { ...data, name: 'web' };
    const { statuses } = mockComment(`report\n${renderState(named)}`);

    await applyDecisions({ data: named, body: { pages: ['home'], rejected: [] }, env });

    expect(statuses).toMatchObject([{ body: { context: 'blinkplate/web' } }]);
  });

  it('ticks the boxes and sets the check from the same outcome as decide', async () => {
    const { patched, statuses } = mockComment(`report\n${renderState(data)}`);

    const outcome = await applyDecisions({
      data,
      body: { pages: ['home', 'pricing'], rejected: [] },
      env,
    });

    expect(patched[0]).toContain('- [x] Approve home\n- [ ] Reject home');
    expect(patched[0]).toContain('- [x] Approve pricing');
    expect(statuses).toMatchObject([
      { sha: 'sha1', body: { state: 'success', target_url: 'https://github.test/c/5' } },
    ]);
    expect(outcome).toMatchObject({ status: 200, pages: ['home', 'pricing'] });
    expect(outcome).toHaveProperty('check', expect.stringContaining('passing'));
  });

  it('fails the check when a page is rejected', async () => {
    const { patched, statuses } = mockComment(`report\n${renderState(data)}`);

    await applyDecisions({ data, body: { pages: ['home'], rejected: ['pricing'] }, env });

    expect(patched[0]).toContain('- [x] Reject pricing');
    expect(statuses[0]?.body).toMatchObject({ state: 'failure', description: 'Rejected: pricing' });
  });

  it('keeps boxes ticked earlier in the comment', async () => {
    const earlier = `report\n${renderState(data)}`.replace(
      '- [ ] Approve home',
      '- [x] Approve home',
    );
    const { statuses } = mockComment(earlier);

    await applyDecisions({ data, body: { pages: ['pricing'] }, env });

    expect(statuses[0]?.body).toMatchObject({ state: 'success' });
  });

  it('refuses a page that is not waiting for review', async () => {
    const { statuses } = mockComment(`report\n${renderState(data)}`);

    const outcome = await applyDecisions({ data, body: { pages: ['about'] }, env });

    expect(outcome).toMatchObject({ status: 400, error: expect.stringContaining('about') });
    expect(statuses).toEqual([]);
  });

  it('refuses an empty decision', async () => {
    expect(await applyDecisions({ data, body: { pages: [] }, env })).toMatchObject({
      status: 400,
    });
  });

  it('refuses when a newer run replaced the comment', async () => {
    const { patched, statuses } = mockComment(`report\n${renderState({ ...data, sha: 'sha2' })}`);

    const outcome = await applyDecisions({ data, body: { pages: ['home'] }, env });

    expect(outcome).toMatchObject({ status: 400, error: expect.stringContaining('newer run') });
    expect([patched, statuses]).toEqual([[], []]);
  });

  it('needs a token', async () => {
    await expect(
      applyDecisions({ data, body: { pages: ['home'] }, env: { PATH: '' } }),
    ).rejects.toThrow(/GITHUB_TOKEN/);
  });
});
