import { spawn, type ChildProcess } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

import { SetupError } from '@/shared/errors';
import { withoutRepoEnv } from '@/git/env';

interface ServerOptions {
  readonly command: string;
  readonly cwd: string;
  readonly url: string;
  readonly timeout: number;
  readonly logFile: string;
}

export interface RunningServer {
  readonly stop: () => Promise<void>;
}

const POLL_MS = 250;
const STOP_GRACE_MS = 5_000;

const answers = (url: string) =>
  fetch(url, { signal: AbortSignal.timeout(2_000) }).then(
    () => true,
    () => false,
  );

const isRunning = (child: ChildProcess) => child.exitCode === null && child.signalCode === null;

// Signalling the process group stops the shell and everything it started, such as a dev server.
const killGroup = (child: ChildProcess, signal: NodeJS.Signals) => {
  try {
    process.kill(-(child.pid ?? 0), signal);
  } catch {
    // The group already exited.
  }
};

const stopper = (child: ChildProcess, exited: Promise<unknown>) => async () => {
  if (!isRunning(child)) {
    return;
  }
  killGroup(child, 'SIGTERM');
  await Promise.race([exited, sleep(STOP_GRACE_MS)]);
  if (isRunning(child)) {
    killGroup(child, 'SIGKILL');
    await exited;
  }
};

const waitForUrl = async (
  options: ServerOptions & { child: ChildProcess; deadline: number },
): Promise<void> => {
  if (await answers(options.url)) {
    return;
  }
  if (!isRunning(options.child)) {
    throw new SetupError(
      `"${options.command}" exited with code ${options.child.exitCode ?? options.child.signalCode} before ${options.url} answered. See ${options.logFile}`,
    );
  }
  if (Date.now() > options.deadline) {
    throw new SetupError(
      `${options.url} did not answer within ${options.timeout}ms of "${options.command}". See ${options.logFile}`,
    );
  }
  await sleep(POLL_MS);
  return waitForUrl(options);
};

export const startServer = async (options: ServerOptions): Promise<RunningServer> => {
  if (await answers(options.url)) {
    throw new SetupError(
      `${options.url} already answers before "${options.command}" started. Stop what runs there, or move \`url\` and \`start\` to a free port.`,
    );
  }
  const log = openSync(options.logFile, 'a');
  const child = spawn(options.command, {
    cwd: options.cwd,
    shell: true,
    detached: true,
    env: withoutRepoEnv(process.env),
    stdio: ['ignore', log, log],
  });
  closeSync(log);
  const exited = new Promise((resolve) => child.once('exit', resolve));
  const stop = stopper(child, exited);
  try {
    await waitForUrl({ ...options, child, deadline: Date.now() + options.timeout });
  } catch (error) {
    await stop();
    throw error;
  }
  return { stop };
};
