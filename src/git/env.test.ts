import { withoutRepoEnv } from './env';

describe('withoutRepoEnv', () => {
  it('drops the variables a git hook sets to point at its own repo', () => {
    const env = withoutRepoEnv({
      GIT_DIR: '/repo/.git/worktrees/feature',
      GIT_WORK_TREE: '/repo',
      GIT_INDEX_FILE: '/repo/.git/index',
      GIT_COMMON_DIR: '/repo/.git',
      GIT_PREFIX: 'src/',
    });

    expect(env).toEqual({});
  });

  it('keeps everything else, including other git settings', () => {
    const env = { PATH: '/bin', GIT_SSH_COMMAND: 'ssh -i key', GIT_AUTHOR_NAME: 'Ada' };

    expect(withoutRepoEnv(env)).toEqual(env);
  });
});
