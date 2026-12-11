import { execFileSync } from 'node:child_process';

import { SetupError } from '@/shared/errors';
import { withoutRepoEnv } from './env';

const git = (cwd: string, args: readonly string[]): string => {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: 'pipe',
      env: withoutRepoEnv(process.env),
    }).trim();
  } catch (error) {
    const stderr = (error as { stderr?: string }).stderr?.trim() ?? '';
    throw new SetupError(`git ${args.join(' ')} failed${stderr === '' ? '' : `: ${stderr}`}`);
  }
};

export const mergeBase = (options: { cwd: string; base: string }): string =>
  git(options.cwd, ['merge-base', options.base, 'HEAD']);

export const addWorktree = (options: { cwd: string; dir: string; sha: string }): void => {
  git(options.cwd, ['worktree', 'add', '--quiet', '--detach', options.dir, options.sha]);
};

export const removeWorktree = (options: { cwd: string; dir: string }): void => {
  git(options.cwd, ['worktree', 'remove', '--force', options.dir]);
};

export const hasTrailer = (options: { cwd: string; range: string; key: string }): boolean =>
  git(options.cwd, ['log', `--format=%(trailers:key=${options.key},valueonly)`, options.range]) !==
  '';
