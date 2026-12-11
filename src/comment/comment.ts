import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { renderCommentBody } from './body';
import { upsertComment, type PostedComment } from './github';
import { resolveTarget } from './target';
import { EXIT, type ExitCode } from '@/shared/constants';
import { SetupError } from '@/shared/errors';
import { markerFor } from '@/shared/name';
import { readStatusData } from '@/status/data';
import { renderState } from '@/status/state';

export interface CommentOptions {
  readonly cwd: string;
  readonly out: string;
  readonly pr: string | undefined;
  readonly name?: string | undefined;
  readonly env: NodeJS.ProcessEnv;
}

const readOrNull = async (path: string): Promise<string | null> =>
  readFile(path, 'utf8').catch(() => null);

export const publishComment = async (options: CommentOptions): Promise<PostedComment> => {
  const eventPath = options.env['GITHUB_EVENT_PATH'];
  const target = resolveTarget({
    env: options.env,
    pr: options.pr,
    event: options.pr === undefined && eventPath ? await readOrNull(eventPath) : null,
  });
  const reportPath = join(resolve(options.cwd, options.out), 'report.md');
  const markdown = await readOrNull(reportPath);
  if (markdown === null) {
    throw new SetupError(`Report not found: ${reportPath}. Run blinkplate run first.`);
  }
  const data = await readStatusData(resolve(options.cwd, options.out));
  return upsertComment({
    target,
    marker: markerFor(options.name),
    body: renderCommentBody({
      markdown,
      token: target.token,
      name: options.name,
      state: data === null ? undefined : renderState(data),
    }),
  });
};

export const commentCommand = async (options: CommentOptions): Promise<ExitCode> => {
  await publishComment(options);
  return EXIT.ok;
};
