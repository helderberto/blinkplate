import { execFile } from 'node:child_process';

import type { Gh } from './types';
import { SetupError } from '@/shared/errors';

export const ghRunner =
  (env: NodeJS.ProcessEnv): Gh =>
  (args) =>
    new Promise((resolve, reject) => {
      execFile(
        'gh',
        [...args],
        { env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error === null) {
            resolve(stdout);
            return;
          }
          const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
          reject(
            new SetupError(
              missing
                ? 'gh CLI not found: install it from https://cli.github.com'
                : `gh ${args.join(' ')} failed: ${stderr.trim() || error.message}`,
            ),
          );
        },
      );
    });

interface EnsureOptions {
  readonly host: string;
  readonly gh: Gh;
}

export const ensureGh = async ({ host, gh }: EnsureOptions): Promise<void> => {
  await gh(['--version']);
  await gh(['auth', 'status', '--hostname', host]).catch(() => {
    throw new SetupError(`gh is not logged in to ${host}: run gh auth login --hostname ${host}`);
  });
};
