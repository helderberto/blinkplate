import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { autoComment } from '@/comment/auto';
import { commentCommand } from '@/comment/comment';
import { loadConfig } from '@/config/config';
import { initCommand } from '@/init/init';
import { reportUrl, serveReport } from '@/report/open';
import { reviewReport } from '@/review/review';
import { runCommand } from '@/run/run';
import { EXIT, USAGE, type ExitCode } from '@/shared/constants';
import { parseName } from '@/shared/name';
import { decideCommand } from '@/status/decide';

interface Writer {
  write: (chunk: string) => boolean;
}

export interface Io {
  readonly stdout: Writer;
  readonly stderr: Writer;
  readonly cwd: () => string;
  readonly env: NodeJS.ProcessEnv;
}

class UsageError extends Error {}

// src/cli.ts and the bundled dist/main.js both sit one folder below package.json.
const { version } = createRequire(import.meta.url)('../package.json') as { version: string };

const OPTIONS = {
  base: { type: 'string' },
  config: { type: 'string', default: 'blinkplate.config.json' },
  out: { type: 'string', default: 'blinkplate-report' },
  'report-url': { type: 'string' },
  comment: { type: 'boolean', default: false },
  images: { type: 'boolean', default: false },
  status: { type: 'boolean', default: false },
  manual: { type: 'boolean', default: true },
  pr: { type: 'string' },
  port: { type: 'string', default: '4173' },
  artifact: { type: 'string' },
  name: { type: 'string' },
  browser: { type: 'boolean', default: true },
  ci: { type: 'string', default: 'github' },
  force: { type: 'boolean', default: false },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
} as const;

const CI_VALUES = ['github', 'buildkite', 'none'] as const;

const parse = (argv: readonly string[]) => {
  try {
    return parseArgs({
      args: [...argv],
      options: OPTIONS,
      allowPositionals: true,
      allowNegative: true,
    });
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
};

const dispatch = async (argv: readonly string[], io: Io): Promise<ExitCode> => {
  const { values, positionals } = parse(argv);
  const [command] = positionals;
  const name = parseName(values.name);
  if (values.version === true) {
    io.stdout.write(`${version}\n`);
    return EXIT.ok;
  }
  if (command === undefined || values.help === true) {
    io.stdout.write(USAGE);
    return EXIT.ok;
  }
  if (command === 'run') {
    if (values.base === undefined) {
      throw new UsageError('run needs --base <ref>, such as --base origin/main');
    }
    const log = (line: string) => io.stdout.write(line);
    const code = await runCommand({
      ...values,
      base: values.base,
      name,
      reportUrl: values['report-url'],
      cwd: io.cwd(),
      env: io.env,
      log,
    });
    if (values.comment && !values.status) {
      await autoComment({ cwd: io.cwd(), out: values.out, pr: values.pr, name, env: io.env, log });
    }
    return code;
  }
  if (command === 'comment') {
    return commentCommand({ cwd: io.cwd(), out: values.out, pr: values.pr, name, env: io.env });
  }
  if (command === 'decide') {
    return decideCommand({ env: io.env, log: (line) => io.stdout.write(line) });
  }
  if (command === 'open') {
    const cwd = io.cwd();
    const config = await loadConfig(resolve(cwd, values.config));
    const server = await serveReport({
      dir: `${cwd}/${values.out}`,
      port: Number(values.port),
      cwd,
      trailer: config.approve.trailer,
      env: io.env,
    });
    io.stdout.write(
      `Report: ${reportUrl(server)} (Ctrl+C to stop). Approvals commit to the current branch.\n`,
    );
    return EXIT.ok;
  }
  if (command === 'review') {
    const [, target] = positionals;
    if (target === undefined) {
      throw new UsageError('review needs a report folder or a GitHub pull request URL');
    }
    await reviewReport({
      target,
      artifact: values.artifact,
      name,
      port: Number(values.port),
      browser: values.browser,
      cwd: io.cwd(),
      env: io.env,
      log: (line) => io.stdout.write(line),
    });
    return EXIT.ok;
  }
  if (command === 'init') {
    const ci = CI_VALUES.find((value) => value === values.ci);
    if (ci === undefined) {
      throw new UsageError('--ci must be github, buildkite or none');
    }
    const log = (line: string) => io.stdout.write(line);
    await initCommand({ cwd: io.cwd(), ci, force: values.force, log });
    return EXIT.ok;
  }
  throw new UsageError(`Unknown command: ${command}`);
};

export const runCli = async (argv: readonly string[], io: Io): Promise<ExitCode> => {
  try {
    return await dispatch(argv, io);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const usage = error instanceof UsageError ? `\n${USAGE}` : '';
    io.stderr.write(`blinkplate: ${message}\n${usage}`);
    return EXIT.error;
  }
};
