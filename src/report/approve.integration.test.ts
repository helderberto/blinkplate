import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { approvePages } from './approve';
import { commitHtml, createSite, git, it, page } from '@/test-support';
import { STATE, type Result } from '@/shared/types';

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

const setup = async (tempDir: string) => {
  await createSite({ dir: tempDir, html: page('base') });
  git(tempDir, ['config', 'user.name', 'Test']);
  git(tempDir, ['config', 'user.email', 'test@example.com']);
  const results = [
    result('home', STATE.changed),
    result('pricing', STATE.changed),
    result('about', STATE.unchanged),
    result('cart', STATE.broken),
  ];
  await writeFile(join(tempDir, 'result.json'), JSON.stringify(results));
};

const approve = (tempDir: string, pages: unknown) =>
  approvePages({ cwd: tempDir, dir: tempDir, trailer: 'Blinkplate-Approved', body: { pages } });

describe('approvePages', () => {
  it('commits the trailer for changed pages', async ({ tempDir }) => {
    await setup(tempDir);
    await commitHtml({ dir: tempDir, html: page('new') });

    const outcome = approve(tempDir, ['home', 'pricing']);

    await expect(outcome).resolves.toEqual({ status: 200, pages: ['home', 'pricing'] });
    expect(git(tempDir, ['log', '-1', '--format=%s'])).toBe('chore: approve visual changes');
    expect(
      git(tempDir, ['log', '-1', '--format=%(trailers:key=Blinkplate-Approved,valueonly)']),
    ).toBe('home, pricing');
  });

  const rejected: readonly (readonly [string, unknown])[] = [
    ['unchanged', ['about']],
    ['broken', ['cart']],
    ['unknown', ['nope']],
    ['empty', []],
    ['not a list', 'home'],
    ['not names', [1]],
    ['an injection', ['home\nSigned-off-by: x']],
  ];

  for (const [name, pages] of rejected) {
    it(`rejects ${name} pages without committing`, async ({ tempDir }) => {
      await setup(tempDir);
      const before = git(tempDir, ['rev-parse', 'HEAD']);

      const outcome = await approve(tempDir, pages);

      expect(outcome.status).toBe(400);
      expect(git(tempDir, ['rev-parse', 'HEAD'])).toBe(before);
    });
  }
});
