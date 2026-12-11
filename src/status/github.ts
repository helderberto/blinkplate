import { request } from '@/comment/github';
import type { Target } from '@/comment/target';
import { contextFor } from '@/shared/name';
import type { CheckOutcome } from './types';

const MAX_DESCRIPTION = 140;
const ALLOWED = ['admin', 'maintain', 'write'];

const repoPath = ({ owner, repo }: Target) => `/repos/${owner}/${repo}`;

interface PostStatusOptions {
  readonly target: Target;
  readonly sha: string;
  readonly outcome: CheckOutcome;
  readonly name?: string | undefined;
  readonly targetUrl: string | undefined;
}

export const postStatus = async ({ target, sha, outcome, name, targetUrl }: PostStatusOptions) => {
  await request({
    target,
    method: 'POST',
    path: `${repoPath(target)}/statuses/${sha}`,
    payload: {
      state: outcome.state,
      context: contextFor(name),
      description: outcome.description.slice(0, MAX_DESCRIPTION),
      ...(targetUrl === undefined ? {} : { target_url: targetUrl }),
    },
  });
};

interface DecideOptions {
  readonly target: Target;
  readonly user: string;
}

export const canDecide = async ({ target, user }: DecideOptions): Promise<boolean> => {
  const access = await request<{ permission?: string; role_name?: string }>({
    target,
    method: 'GET',
    path: `${repoPath(target)}/collaborators/${encodeURIComponent(user)}/permission`,
  });
  return [access.permission, access.role_name].some((level) => ALLOWED.includes(level ?? ''));
};

export const headShaOf = async (target: Target): Promise<string> =>
  (
    await request<{ head: { sha: string } }>({
      target,
      method: 'GET',
      path: `${repoPath(target)}/pulls/${target.pr}`,
    })
  ).head.sha;

interface CommentRef {
  readonly target: Target;
  readonly id: number;
}

export const getComment = async ({ target, id }: CommentRef) => {
  const comment = await request<{ id: number; body: string; html_url: string }>({
    target,
    method: 'GET',
    path: `${repoPath(target)}/issues/comments/${id}`,
  });
  return { id: comment.id, body: comment.body, url: comment.html_url };
};

export const patchComment = async ({ target, id, body }: CommentRef & { body: string }) => {
  await request({
    target,
    method: 'PATCH',
    path: `${repoPath(target)}/issues/comments/${id}`,
    payload: { body },
  });
};
