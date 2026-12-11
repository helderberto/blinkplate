import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { renderCommentBody } from './body';
import { upsertComment } from './github';
import { resolveTarget } from './target';
import { EXIT, type ExitCode } from '@/shared/constants';
import { SetupError } from '@/shared/errors';

export interface CommentOptions {
  readonly cwd: string;
  readonly out: string;
  readonly pr: string | undefined;
  readonly env: NodeJS.ProcessEnv;
}

const readOrNull = async (path: string): Promise<string | null> =>
  readFile(path, 'utf8').catch(() => null);

export const commentCommand = async (options: CommentOptions): Promise<ExitCode> => {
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
  await upsertComment({ target, body: renderCommentBody({ markdown, token: target.token }) });
  return EXIT.ok;
};
