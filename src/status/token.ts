import { execFileSync } from 'node:child_process';

import { SetupError } from '@/shared/errors';

const fromGh = (env: NodeJS.ProcessEnv): string => {
  try {
    return execFileSync('gh', ['auth', 'token'], { env, encoding: 'utf8', timeout: 5000 }).trim();
  } catch {
    return '';
  }
};

export const githubToken = (env: NodeJS.ProcessEnv): string => {
  const token = env['GITHUB_TOKEN'] || env['GH_TOKEN'] || fromGh(env);
  if (!token) {
    throw new SetupError(
      'Set GITHUB_TOKEN (or GH_TOKEN), or run gh auth login, to update the check',
    );
  }
  return token;
};
