import { readFile } from 'node:fs/promises';

import { resolveTarget } from '@/comment/target';
import { EXIT, type ExitCode } from '@/shared/constants';
import { SetupError } from '@/shared/errors';
import { contextFor } from '@/shared/name';
import { canDecide, headShaOf, postStatus } from './github';
import { outcomeOf } from './outcome';
import { parseState, parseTicks } from './state';

interface DecideOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly log: (line: string) => boolean;
}

interface CommentEvent {
  readonly issue: { readonly number: number };
  readonly comment: {
    readonly body: string;
    readonly html_url: string;
    readonly user: { readonly login: string; readonly type: string };
  };
  readonly sender: { readonly login: string };
}

const readEvent = async (env: NodeJS.ProcessEnv): Promise<CommentEvent> => {
  const path = env['GITHUB_EVENT_PATH'];
  if (!path) {
    throw new SetupError('GITHUB_EVENT_PATH is not set: run decide on an issue_comment event');
  }
  return JSON.parse(await readFile(path, 'utf8')) as CommentEvent;
};

export const decideCommand = async ({ env, log }: DecideOptions): Promise<ExitCode> => {
  const { issue, comment, sender } = await readEvent(env);
  const state = parseState(comment.body);
  if (state === null) {
    log('No blinkplate decision in this comment: nothing to do\n');
    return EXIT.ok;
  }
  const target = resolveTarget({ env, pr: String(issue.number), event: null });
  // A Bot can only comment through an app installed on the repository.
  const trusted =
    comment.user.type === 'Bot' || (await canDecide({ target, user: comment.user.login }));
  if (!trusted) {
    log(`The comment is not from blinkplate: ignoring the edit\n`);
    return EXIT.ok;
  }
  if (!(await canDecide({ target, user: sender.login }))) {
    log(`${sender.login} cannot write to the repository: ignoring the edit\n`);
    return EXIT.ok;
  }
  if ((await headShaOf(target)) !== state.sha) {
    log('The comment is from an older commit: ignoring the edit\n');
    return EXIT.ok;
  }
  const outcome = outcomeOf({
    pages: state.pages,
    broken: state.broken,
    ...parseTicks({ body: comment.body, pages: state.pages }),
  });
  await postStatus({
    target,
    sha: state.sha,
    outcome,
    name: state.name,
    targetUrl: comment.html_url,
  });
  log(`Status ${contextFor(state.name)}: ${outcome.state}, ${outcome.description}\n`);
  return EXIT.ok;
};
