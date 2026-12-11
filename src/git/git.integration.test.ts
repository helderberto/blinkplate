import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { SetupError } from '@/shared/errors';
import { addWorktree, commitApproval, mergeBase, removeWorktree, trailerValues } from './git';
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

  it('lists the values of a trailer in the branch commits', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('base') });
    const sha = git(tempDir, ['rev-parse', 'HEAD']);
    await commitHtml({ dir: tempDir, html: page('a') });
    const key = 'Blinkplate-Approved';
    const range = `${sha}..HEAD`;

    expect(trailerValues({ cwd: tempDir, range, key })).toEqual([]);

    await commitHtml({ dir: tempDir, html: page('b'), message: `restyle\n\n${key}: home, about` });
    await commitHtml({ dir: tempDir, html: page('c'), message: `more\n\n${key}: yes` });
    expect(trailerValues({ cwd: tempDir, range, key })).toEqual(['yes', 'home, about']);
  });

  it('commits an approval without the staged changes', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: page('base') });
    git(tempDir, ['config', 'user.name', 'Test']);
    git(tempDir, ['config', 'user.email', 'test@example.com']);
    await writeFile(join(tempDir, 'staged.txt'), 'x');
    git(tempDir, ['add', 'staged.txt']);

    commitApproval({ cwd: tempDir, trailer: 'Blinkplate-Approved: home, pricing' });

    expect(git(tempDir, ['log', '-1', '--format=%s'])).toBe('chore: approve visual changes');
    expect(
      git(tempDir, ['log', '-1', '--format=%(trailers:key=Blinkplate-Approved,valueonly)']),
    ).toBe('home, pricing');
    expect(git(tempDir, ['show', '--stat', '--format=', 'HEAD'])).toBe('');
    expect(git(tempDir, ['diff', '--cached', '--name-only'])).toBe('staged.txt');
  });
});
