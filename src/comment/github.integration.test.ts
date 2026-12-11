import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { upsertComment } from './github';
import type { Target } from './target';
import { SetupError } from '@/shared/errors';
import { markerFor } from '@/shared/name';

const API = 'https://api.example.test';
const target: Target = { token: 'ghp_secret', owner: 'acme', repo: 'web', pr: 7, apiUrl: API };
const LIST = `${API}/repos/acme/web/issues/7/comments`;
const marker = markerFor(undefined);
const body = `${marker}\nhello`;

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const comments = (count: number, firstId: number) =>
  Array.from({ length: count }, (_, index) => ({ id: firstId + index, body: 'other' }));

describe('upsertComment', () => {
  it('creates the comment when none holds the marker', async () => {
    const created: unknown[] = [];
    const auth: (string | null)[] = [];
    server.use(
      http.get(LIST, () => HttpResponse.json(comments(2, 1))),
      http.post(LIST, async ({ request }) => {
        auth.push(request.headers.get('authorization'));
        created.push(await request.json());
        return HttpResponse.json({ id: 99 }, { status: 201 });
      }),
    );

    await upsertComment({ target, body, marker });

    expect(created).toEqual([{ body }]);
    expect(auth).toEqual(['Bearer ghp_secret']);
  });

  it('returns the id and link of the comment it wrote', async () => {
    server.use(
      http.get(LIST, () => HttpResponse.json([])),
      http.post(LIST, () =>
        HttpResponse.json({ id: 99, html_url: 'https://github.test/c/99' }, { status: 201 }),
      ),
    );

    expect(await upsertComment({ target, body, marker })).toEqual({
      id: 99,
      url: 'https://github.test/c/99',
    });
  });

  it('updates the comment that holds the marker', async () => {
    const patched: unknown[] = [];
    server.use(
      http.get(LIST, () =>
        HttpResponse.json([
          { id: 5, body: 'x' },
          { id: 6, body: `${marker}\nold` },
        ]),
      ),
      http.patch(`${API}/repos/acme/web/issues/comments/6`, async ({ request }) => {
        patched.push(await request.json());
        return HttpResponse.json({ id: 6 });
      }),
    );

    await upsertComment({ target, body, marker });

    expect(patched).toEqual([{ body }]);
  });

  it('finds the marker on a later page', async () => {
    const pages: (string | null)[] = [];
    const patched: string[] = [];
    server.use(
      http.get(LIST, ({ request }) => {
        const url = new URL(request.url);
        pages.push(url.searchParams.get('page'));
        expect(url.searchParams.get('per_page')).toBe('100');
        return url.searchParams.get('page') === '1'
          ? HttpResponse.json(comments(100, 1))
          : HttpResponse.json([{ id: 500, body: `${marker}\nold` }]);
      }),
      http.patch(`${API}/repos/acme/web/issues/comments/500`, () => {
        patched.push('500');
        return HttpResponse.json({ id: 500 });
      }),
    );

    await upsertComment({ target, body, marker });

    expect(pages).toEqual(['1', '2']);
    expect(patched).toEqual(['500']);
  });

  it('names the status and never the token when the API fails', async () => {
    server.use(
      http.get(LIST, () => HttpResponse.json({ message: 'Bad credentials' }, { status: 401 })),
    );

    const failure = await upsertComment({ target, body, marker }).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(SetupError);
    expect((failure as Error).message).toContain('401');
    expect((failure as Error).message).not.toContain('ghp_secret');
  });

  it('fails with a setup error when a write is rejected', async () => {
    server.use(
      http.get(LIST, () => HttpResponse.json([])),
      http.post(LIST, () => HttpResponse.json({}, { status: 403 })),
    );

    await expect(upsertComment({ target, body, marker })).rejects.toThrow(/403/);
  });
});
