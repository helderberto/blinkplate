import { execFileSync } from 'node:child_process';

import { APPROVAL_MESSAGE } from '@/shared/constants';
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

export const repoRoot = (cwd: string): string => git(cwd, ['rev-parse', '--show-toplevel']);

export const addWorktree = (options: { cwd: string; dir: string; sha: string }): void => {
  git(options.cwd, ['worktree', 'add', '--quiet', '--detach', options.dir, options.sha]);
};

export const removeWorktree = (options: { cwd: string; dir: string }): void => {
  git(options.cwd, ['worktree', 'remove', '--force', options.dir]);
};

export const trailerValues = (options: {
  cwd: string;
  range: string;
  key: string;
}): readonly string[] =>
  git(options.cwd, ['log', `--format=%(trailers:key=${options.key},valueonly)`, options.range])
    .split('\n')
    .filter((value) => value !== '');

export const commitApproval = (options: { cwd: string; trailer: string }): void => {
  git(options.cwd, [
    'commit',
    '--quiet',
    '--allow-empty',
    '--only',
    '-m',
    APPROVAL_MESSAGE,
    '--trailer',
    options.trailer,
  ]);
};
