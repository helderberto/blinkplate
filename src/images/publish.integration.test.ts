import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { publishImages } from './publish';
import type { Target } from '@/comment/target';
import { STATE, type Result } from '@/shared/types';
import { it } from '@/test-support';

const API = 'https://api.github.com';
const REPO = `${API}/repos/acme/web`;
const target: Target = { token: 't', owner: 'acme', repo: 'web', pr: 7, apiUrl: API };

const result = (page: string, state: Result['state']): Result =>
  ({
    page,
    viewport: 'desktop',
    state,
    base: `base/${page}--desktop.png`,
    head: `head/${page}--desktop.png`,
    diff: state === STATE.changed ? `diff/${page}--desktop.png` : null,
  }) as Result;

const report = async (dir: string) => {
  for (const side of ['base', 'head', 'diff']) {
    await mkdir(join(dir, side), { recursive: true });
    for (const page of ['home', 'about']) {
      await writeFile(join(dir, side, `${page}--desktop.png`), `${side}-${page}`);
    }
  }
  return [result('home', STATE.changed), result('about', STATE.unchanged)];
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

interface Seen {
  blobs: string[];
  tree?: { base_tree?: string; tree: { path: string; sha: string }[] };
  commit?: { parents: string[] };
  updates: number;
  created?: unknown;
}

const github = ({ existing, conflicts = 0 }: { existing: boolean; conflicts?: number }) => {
  const seen: Seen = { blobs: [], updates: 0 };
  server.use(
    http.get(`${REPO}/git/matching-refs/heads/blinkplate-images`, () =>
      HttpResponse.json(
        existing ? [{ ref: 'refs/heads/blinkplate-images', object: { sha: 'c0' } }] : [],
      ),
    ),
    http.get(`${REPO}/git/commits/c0`, () => HttpResponse.json({ tree: { sha: 'tree0' } })),
    http.post(`${REPO}/git/blobs`, async ({ request }) => {
      const { content } = (await request.json()) as { content: string };
      seen.blobs.push(Buffer.from(content, 'base64').toString());
      return HttpResponse.json({ sha: `blob${seen.blobs.length}` }, { status: 201 });
    }),
    http.post(`${REPO}/git/trees`, async ({ request }) => {
      seen.tree = (await request.json()) as Seen['tree'];
      return HttpResponse.json({ sha: 'tree1' }, { status: 201 });
    }),
    http.post(`${REPO}/git/commits`, async ({ request }) => {
      seen.commit = (await request.json()) as Seen['commit'];
      return HttpResponse.json({ sha: 'c1' }, { status: 201 });
    }),
    http.patch(`${REPO}/git/refs/heads/blinkplate-images`, () => {
      seen.updates += 1;
      return seen.updates <= conflicts
        ? HttpResponse.json({ message: 'Update is not a fast forward' }, { status: 422 })
        : HttpResponse.json({});
    }),
    http.post(`${REPO}/git/refs`, async ({ request }) => {
      seen.created = await request.json();
      return HttpResponse.json({}, { status: 201 });
    }),
  );
  return seen;
};

describe('publishImages', () => {
  it('pushes only the changed pages and links them by commit', async ({ tempDir }) => {
    const results = await report(tempDir);
    const seen = github({ existing: true });

    const url = await publishImages({ target, outDir: tempDir, results, name: 'web' });

    expect(seen.blobs.toSorted()).toEqual(['base-home', 'diff-home', 'head-home']);
    expect(seen.tree?.base_tree).toBe('tree0');
    expect(seen.tree?.tree.map((entry) => entry.path)).toEqual([
      '7/web/base/home--desktop.png',
      '7/web/head/home--desktop.png',
      '7/web/diff/home--desktop.png',
    ]);
    expect(seen.commit?.parents).toEqual(['c0']);
    expect(url).toBe('https://github.com/acme/web/raw/c1/7/web');
  });

  it('creates the images branch when it does not exist', async ({ tempDir }) => {
    const results = await report(tempDir);
    const seen = github({ existing: false });

    await publishImages({ target, outDir: tempDir, results, name: undefined });

    expect(seen.tree?.base_tree).toBeUndefined();
    expect(seen.commit?.parents).toEqual([]);
    expect(seen.created).toEqual({ ref: 'refs/heads/blinkplate-images', sha: 'c1' });
  });

  it('tries again when another job moved the branch first', async ({ tempDir }) => {
    const results = await report(tempDir);
    const seen = github({ existing: true, conflicts: 2 });

    await publishImages({ target, outDir: tempDir, results, name: 'web' });

    expect(seen.updates).toBe(3);
  });
});
