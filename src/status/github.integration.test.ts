import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { getComment, headShaOf, canDecide, patchComment, postStatus } from './github';
import type { Target } from '@/comment/target';

const API = 'https://api.example.test';
const target: Target = { token: 'ghp_secret', owner: 'acme', repo: 'web', pr: 7, apiUrl: API };

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('postStatus', () => {
  it('posts the blinkplate context on the sha', async () => {
    const posted: unknown[] = [];
    server.use(
      http.post(`${API}/repos/acme/web/statuses/abc`, async ({ request }) => {
        posted.push(await request.json());
        return HttpResponse.json({}, { status: 201 });
      }),
    );

    await postStatus({
      target,
      sha: 'abc',
      outcome: { state: 'pending', description: '2 changes await review' },
      targetUrl: 'https://github.test/c/1',
    });

    expect(posted).toEqual([
      {
        state: 'pending',
        context: 'blinkplate',
        description: '2 changes await review',
        target_url: 'https://github.test/c/1',
      },
    ]);
  });

  it('posts the named context for a named run', async () => {
    const posted: Record<string, string>[] = [];
    server.use(
      http.post(`${API}/repos/acme/web/statuses/abc`, async ({ request }) => {
        posted.push((await request.json()) as Record<string, string>);
        return HttpResponse.json({}, { status: 201 });
      }),
    );

    await postStatus({
      target,
      sha: 'abc',
      name: 'web',
      outcome: { state: 'success', description: 'ok' },
      targetUrl: undefined,
    });

    expect(posted[0]).toMatchObject({ context: 'blinkplate/web' });
  });

  it('omits the link when there is none and trims the description to 140 characters', async () => {
    const posted: Record<string, string>[] = [];
    server.use(
      http.post(`${API}/repos/acme/web/statuses/abc`, async ({ request }) => {
        posted.push((await request.json()) as Record<string, string>);
        return HttpResponse.json({}, { status: 201 });
      }),
    );

    await postStatus({
      target,
      sha: 'abc',
      outcome: { state: 'failure', description: 'x'.repeat(200) },
      targetUrl: undefined,
    });

    expect(posted[0]).not.toHaveProperty('target_url');
    expect(posted[0]?.['description']).toHaveLength(140);
  });
});

describe('canDecide', () => {
  const permission = (level: string) =>
    server.use(
      http.get(`${API}/repos/acme/web/collaborators/ana/permission`, () =>
        HttpResponse.json({ permission: level }),
      ),
    );

  it.each(['admin', 'maintain', 'write'])('allows %s', async (level) => {
    permission(level);

    expect(await canDecide({ target, user: 'ana' })).toBe(true);
  });

  it.each(['read', 'triage', 'none'])('refuses %s', async (level) => {
    permission(level);

    expect(await canDecide({ target, user: 'ana' })).toBe(false);
  });
});

describe('pull request and comment calls', () => {
  it('reads the pull request head sha', async () => {
    server.use(
      http.get(`${API}/repos/acme/web/pulls/7`, () => HttpResponse.json({ head: { sha: 'f00' } })),
    );

    expect(await headShaOf(target)).toBe('f00');
  });

  it('reads and rewrites a comment by id', async () => {
    const patched: unknown[] = [];
    server.use(
      http.get(`${API}/repos/acme/web/issues/comments/5`, () =>
        HttpResponse.json({ id: 5, body: 'old', html_url: 'https://github.test/c/5' }),
      ),
      http.patch(`${API}/repos/acme/web/issues/comments/5`, async ({ request }) => {
        patched.push(await request.json());
        return HttpResponse.json({});
      }),
    );

    expect(await getComment({ target, id: 5 })).toEqual({
      id: 5,
      body: 'old',
      url: 'https://github.test/c/5',
    });
    await patchComment({ target, id: 5, body: 'new' });
    expect(patched).toEqual([{ body: 'new' }]);
  });
});
