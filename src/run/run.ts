import { mkdir, mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

import { approvedPages, NOT_APPROVED, type ApprovedPage } from '@/compare/approval';
import { compareSides } from '@/compare/compare';
import { loadConfig } from '@/config/config';
import type { ExitCode } from '@/shared/constants';
import { exitCodeFor } from '@/compare/decide';
import { addWorktree, mergeBase, removeWorktree, repoRoot, trailerValues } from '@/git/git';
import { autoImages } from '@/images/auto';
import { writeReport } from '@/report/report';
import { renderMarkdown } from '@/report/report-md';
import { captureSide } from '@/capture/side';
import { SIDE } from '@/shared/types';
import { publishStatus } from '@/status/publish';
import { runUrlFrom } from '@/shared/run-url';
import { reviewHintFrom } from '@/shared/review-hint';
import { findPr } from '@/comment/target';

export interface RunOptions {
  readonly cwd: string;
  readonly base: string;
  readonly config: string;
  readonly out: string;
  readonly manual: boolean;
  readonly reportUrl?: string | undefined;
  readonly status: boolean;
  readonly comment: boolean;
  readonly images?: boolean | undefined;
  readonly name?: string | undefined;
  readonly pr?: string | undefined;
  readonly env: NodeJS.ProcessEnv;
  readonly log: (line: string) => boolean;
}

export const APPROVED_ENV = 'BLINKPLATE_APPROVED';

const approvedByHand = (options: RunOptions & { sha: string; trailer: string }): ApprovedPage =>
  options.manual
    ? approvedPages([
        ...trailerValues({ cwd: options.cwd, range: `${options.sha}..HEAD`, key: options.trailer }),
        options.env[APPROVED_ENV] ?? '',
      ])
    : NOT_APPROVED;

const currentPr = async ({ env, pr }: RunOptions) => {
  const eventPath = env['GITHUB_EVENT_PATH'];
  const event = eventPath ? await readFile(eventPath, 'utf8').catch(() => null) : null;
  return findPr({ env, pr, event });
};

export const runCommand = async (options: RunOptions): Promise<ExitCode> => {
  const configFile = resolve(options.cwd, options.config);
  const configDir = dirname(configFile);
  const config = await loadConfig(configFile);
  const outDir = resolve(options.cwd, options.out);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const sha = mergeBase({ cwd: options.cwd, base: options.base });
  const worktree = await mkdtemp(join(await realpath(tmpdir()), 'blinkplate-base-'));
  addWorktree({ cwd: options.cwd, dir: worktree, sha });
  try {
    options.log(`Baseline: ${options.base} at ${sha.slice(0, 7)}\n`);
    const subfolder = relative(repoRoot(options.cwd), await realpath(options.cwd));
    const base = await captureSide({
      side: SIDE.base,
      dir: join(worktree, subfolder),
      config,
      outDir,
      configDir,
      log: options.log,
    });
    const head = await captureSide({
      side: SIDE.head,
      dir: options.cwd,
      config,
      outDir,
      configDir,
      log: options.log,
    });
    const manual = approvedByHand({ ...options, sha, trailer: config.approve.trailer });
    const results = await compareSides({ outDir, base, head, config, manual });
    const imagesUrl = options.images
      ? await autoImages({ ...options, outDir, results })
      : undefined;
    const markdown = {
      reportUrl: options.reportUrl,
      imagesUrl,
      runUrl: runUrlFrom(options.env),
      review: reviewHintFrom({
        env: options.env,
        pr: await currentPr(options),
        name: options.name,
      }),
      name: options.name,
    };
    await writeReport({ outDir, results, trailer: config.approve.trailer, ...markdown });
    options.log(
      `
${renderMarkdown(results, markdown)}
Report: ${relative(options.cwd, outDir)}/
`,
    );
    if (options.status) {
      await publishStatus({ ...options, results, trailer: config.approve.trailer });
    }
    return exitCodeFor(results, { status: options.status });
  } finally {
    removeWorktree({ cwd: options.cwd, dir: worktree });
  }
};
