import type { Target } from '@/comment/target';
import type { Outcome } from '@/report/types';
import { getComment, patchComment, postStatus } from './github';
import { outcomeOf } from './outcome';
import { parseState, parseTicks, tickBoxes } from './state';
import { githubToken } from './token';
import type { CheckState, StatusData } from './types';

interface ApplyOptions {
  readonly data: StatusData;
  readonly body: unknown;
  readonly env: NodeJS.ProcessEnv;
}

const LABEL: Record<CheckState, string> = {
  success: 'passing',
  failure: 'failing',
  pending: 'pending',
};

const names = (value: unknown): readonly string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')
    ? (value as string[])
    : [];

export const applyDecisions = async ({ data, body, env }: ApplyOptions): Promise<Outcome> => {
  const { pages, rejected } = (body ?? {}) as { pages?: unknown; rejected?: unknown };
  const approve = names(pages);
  const reject = names(rejected);
  if (approve.length + reject.length === 0) {
    return { status: 400, error: 'Send { "pages": [...], "rejected": [...] } with a page' };
  }
  const unknown = [...approve, ...reject].filter((page) => !data.pages.includes(page));
  if (unknown.length > 0) {
    return { status: 400, error: `Not waiting for review: ${unknown.join(', ')}` };
  }
  const { owner, repo, pr, apiUrl, commentId } = data.target as NonNullable<StatusData['target']>;
  const target: Target = { token: githubToken(env), owner, repo, pr, apiUrl };
  const comment = await getComment({ target, id: commentId });
  if (parseState(comment.body)?.sha !== data.sha) {
    return {
      status: 400,
      error: 'The pull request comment is from a newer run: run blinkplate again',
    };
  }
  const ticked = tickBoxes({ body: comment.body, approve, reject });
  await patchComment({ target, id: commentId, body: ticked });
  const outcome = outcomeOf({
    pages: data.pages,
    broken: data.broken,
    ...parseTicks({ body: ticked, pages: data.pages }),
  });
  await postStatus({ target, sha: data.sha, outcome, name: data.name, targetUrl: comment.url });
  return {
    status: 200,
    pages: [...approve, ...reject],
    check: `The blinkplate check is now ${LABEL[outcome.state]}: ${outcome.description}`,
  };
};
