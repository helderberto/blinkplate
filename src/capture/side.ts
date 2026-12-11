import { spawnSync } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { captureShots } from './capture';
import type { Config } from '@/config/config';
import { SetupError } from '@/shared/errors';
import { startServer } from './server';
import type { Shot, Side } from '@/shared/types';
import { withoutRepoEnv } from '@/git/env';

interface SideOptions {
  readonly side: Side;
  readonly dir: string;
  readonly config: Config;
  readonly outDir: string;
  readonly configDir: string;
  readonly log?: (line: string) => boolean;
}

const runStep = (options: SideOptions & { label: string; command: string }) => {
  const logFile = join(options.outDir, 'logs', `${options.side}-${options.label}.log`);
  const log = openSync(logFile, 'a');
  const result = spawnSync(options.command, {
    cwd: options.dir,
    shell: true,
    env: withoutRepoEnv(process.env),
    stdio: ['ignore', log, log],
  });
  closeSync(log);
  if (result.status !== 0) {
    throw new SetupError(
      `${options.side} ${options.label} "${options.command}" failed with code ${result.status ?? result.signal}. See ${logFile}`,
    );
  }
};

export const captureSide = async (options: SideOptions): Promise<readonly Shot[]> => {
  await mkdir(join(options.outDir, 'logs'), { recursive: true });
  const steps = [
    { label: 'setup', command: options.config.setup },
    { label: 'build', command: options.config.build },
  ];
  steps.forEach(({ label, command }) => {
    if (command !== undefined) {
      runStep({ ...options, label, command });
    }
  });
  const server = await startServer({
    command: options.config.start,
    cwd: options.dir,
    url: options.config.url,
    timeout: options.config.startTimeout,
    logFile: join(options.outDir, 'logs', `${options.side}-start.log`),
  });
  try {
    return await captureShots(options);
  } finally {
    await server.stop();
  }
};
