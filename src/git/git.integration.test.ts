import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { SetupError } from '@/shared/errors';
import { addWorktree, hasTrailer, mergeBase, removeWorktree } from './git';
import { commitHtml, createSite, git, it, page } from '@/test-support';

describe('git', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('works on the repo at cwd even when a git hook set GIT_DIR to another repo', async ({
    tempDir,
  }) => {
    const hookRepo = join(tempDir, 'hook-repo');
    const site = join(tempDir, 'site');
    await mkdir(hookRepo);
    await mkdir(site);
    git(hookRepo, ['init', '--quiet', '--initial-branch=main']);
    git(hookRepo, ['commit', '--quiet', '--allow-empty', '-m', 'hook repo']);
    const hookHead = git(hookRepo, ['rev-parse', 'HEAD']);
    vi.stubEnv('GIT_DIR', join(hookRepo, '.git'));
    vi.stubEnv('GIT_WORK_TREE', hookRepo);

    await createSite({ dir: site, html: page('base') });
    const baseSha = git(site, ['rev-parse', 'HEAD']);
    git(site, ['switch', '--quiet', '-c', 'feature']);
    await commitHtml({ dir: site, html: page('new') });

    expect(mergeBase({ cwd: site, base: 'main' })).toBe(baseSha);
    vi.unstubAllEnvs();
    expect(git(hookRepo, ['rev-parse', 'HEAD'])).toBe(hookHead);
    expect(git(hookRepo, ['branch', '--list', 'feature'])).toBe('');
  });

  it('finds the commit the branch started from', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('base') });
    const baseSha = git(tempDir, ['rev-parse', 'HEAD']);
    git(tempDir, ['switch', '--quiet', '-c', 'feature']);
    await commitHtml({ dir: tempDir, html: page('new') });

    expect(mergeBase({ cwd: tempDir, base: 'main' })).toBe(baseSha);
  });

  it('fails setup on an unknown base', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('base') });

    expect(() => mergeBase({ cwd: tempDir, base: 'nope' })).toThrow(SetupError);
  });

  it('checks the baseline out in its own worktree, then removes it', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('base') });
    const sha = git(tempDir, ['rev-parse', 'HEAD']);
    await commitHtml({ dir: tempDir, html: page('new') });
    const dir = join(tempDir, 'base-worktree');

    addWorktree({ cwd: tempDir, dir, sha });
    expect(await readFile(join(dir, 'index.html'), 'utf8')).toBe(page('base'));

    removeWorktree({ cwd: tempDir, dir });
    expect(existsSync(dir)).toBe(false);
  });

  it('finds an approval trailer in the branch commits', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('base') });
    const sha = git(tempDir, ['rev-parse', 'HEAD']);
    await commitHtml({ dir: tempDir, html: page('a') });
    const key = 'Blinkplate-Approved';

    expect(hasTrailer({ cwd: tempDir, range: `${sha}..HEAD`, key })).toBe(false);

    await commitHtml({ dir: tempDir, html: page('b'), message: `restyle\n\n${key}: yes` });
    expect(hasTrailer({ cwd: tempDir, range: `${sha}..HEAD`, key })).toBe(true);
  });
});
