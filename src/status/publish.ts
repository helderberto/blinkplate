import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { autoComment } from '@/comment/auto';
import { resolveTarget } from '@/comment/target';
import { writeReport } from '@/report/report';
import { STATE, type Result, type State } from '@/shared/types';
import { writeStatusData } from './data';
import { postStatus } from './github';
import { outcomeOf } from './outcome';
import { headSha } from './sha';
import { contextFor } from '@/shared/name';
import { runUrlFrom } from '@/shared/run-url';
import { reviewHintFrom } from '@/shared/review-hint';

interface PublishOptions {
  readonly cwd: string;
  readonly out: string;
  readonly results: readonly Result[];
  readonly pr?: string | undefined;
  readonly comment: boolean;
  readonly name?: string | undefined;
  readonly reportUrl?: string | undefined;
  readonly trailer: string;
  readonly env: NodeJS.ProcessEnv;
  readonly log: (line: string) => boolean;
}

const pagesIn = (results: readonly Result[], state: State) => [
  ...new Set(results.filter((result) => result.state === state).map((result) => result.page)),
];

export const publishStatus = async (options: PublishOptions): Promise<void> => {
  const { cwd, out, results, env, log, name } = options;
  const eventPath = env['GITHUB_EVENT_PATH'];
  const event = eventPath ? await readFile(eventPath, 'utf8').catch(() => null) : null;
  const target = resolveTarget({ env, pr: options.pr, event });
  const dir = resolve(cwd, out);
  const base = {
    sha: headSha({ env, event }),
    pages: pagesIn(results, STATE.changed),
    broken: pagesIn(results, STATE.broken),
    ...(name === undefined ? {} : { name }),
  };
  await writeStatusData({ dir, data: { ...base, target: null } });
  const posted = options.comment
    ? await autoComment({ cwd, out, pr: options.pr ?? String(target.pr), name, env, log })
    : null;
  if (posted !== null) {
    const { owner, repo, pr, apiUrl } = target;
    await writeStatusData({
      dir,
      data: {
        ...base,
        target: { owner, repo, pr, apiUrl, commentId: posted.id, commentUrl: posted.url },
      },
    });
    await writeReport({
      outDir: dir,
      results,
      trailer: options.trailer,
      reportUrl: options.reportUrl,
      runUrl: runUrlFrom(env),
      review: reviewHintFrom({ env, pr: target.pr, name }),
      commentUrl: posted.url,
      name,
    });
  }
  const outcome = outcomeOf({ ...base, approved: [], rejected: [] });
  await postStatus({
    target,
    sha: base.sha,
    outcome,
    name,
    targetUrl: posted?.url ?? options.reportUrl,
  });
  log(`Status ${contextFor(name)}: ${outcome.state}, ${outcome.description}\n`);
};
