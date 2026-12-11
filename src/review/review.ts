import { access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Server } from 'node:http';

import { openBrowser } from './browser';
import { fetchReport } from './fetch';
import { ghRunner } from './gh';
import { parsePrUrl } from './pr-url';
import type { Gh } from './types';
import { DEFAULT_TRAILER } from '@/config/config';
import { serveReport } from '@/report/open';
import { SetupError } from '@/shared/errors';
import { artifactFor } from '@/shared/name';
import { readStatusData } from '@/status/data';

interface ReviewOptions {
  readonly target: string;
  readonly artifact?: string | undefined;
  readonly name?: string | undefined;
  readonly port: number;
  readonly browser: boolean;
  readonly cwd: string;
  readonly env: NodeJS.ProcessEnv;
  readonly log: (line: string) => boolean;
  readonly gh?: Gh;
}

const reportDir = async ({
  target,
  artifact,
  name,
  cwd,
  env,
  gh,
}: ReviewOptions): Promise<string> => {
  const ref = parsePrUrl(target);
  if (ref === null) {
    return resolve(cwd, target);
  }
  return fetchReport({ ref, name: artifact ?? artifactFor(name), gh: gh ?? ghRunner(env) });
};

const decisionsLine = async (dir: string): Promise<string> => {
  const target = (await readStatusData(dir))?.target;
  return target
    ? `Decisions update the blinkplate check on ${target.owner}/${target.repo}#${target.pr}`
    : 'Approvals commit to the current branch';
};

export const reviewReport = async (options: ReviewOptions): Promise<Server> => {
  const dir = await reportDir(options);
  await access(join(dir, 'index.html')).catch(() => {
    throw new SetupError(`No report found in ${dir}: expected an index.html`);
  });
  const server = await serveReport({
    dir,
    port: options.port,
    cwd: options.cwd,
    trailer: DEFAULT_TRAILER,
    env: options.env,
  });
  const url = `http://127.0.0.1:${options.port}/`;
  options.log(`Report: ${url} (Ctrl+C to stop)\n${await decisionsLine(dir)}\n`);
  if (options.browser) {
    openBrowser({ url, env: options.env, platform: process.platform });
  }
  return server;
};
