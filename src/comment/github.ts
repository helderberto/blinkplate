import { MARKER } from './body';
import type { Target } from './target';
import { SetupError } from '@/shared/errors';

interface Comment {
  readonly id: number;
  readonly body: string;
}

interface UpsertOptions {
  readonly target: Target;
  readonly body: string;
}

export interface PostedComment {
  readonly id: number;
  readonly url: string;
}

export interface RequestOptions {
  readonly target: Target;
  readonly method: string;
  readonly path: string;
  readonly payload?: unknown;
}

const PER_PAGE = 100;

export const request = async <T>({ target, method, path, payload }: RequestOptions): Promise<T> => {
  const response = await fetch(`${target.apiUrl}${path}`, {
    method,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${target.token}`,
      'content-type': 'application/json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'blinkplate',
    },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  });
  if (!response.ok) {
    throw new SetupError(
      `GitHub API ${method} ${path.split('?')[0]} failed: ${response.status} ${response.statusText}`.trim(),
    );
  }
  return (await response.json()) as T;
};

const issuePath = ({ owner, repo, pr }: Target) => `/repos/${owner}/${repo}/issues/${pr}/comments`;

const findMarked = async (target: Target, page = 1): Promise<Comment | undefined> => {
  const comments = await request<readonly Comment[]>({
    target,
    method: 'GET',
    path: `${issuePath(target)}?per_page=${PER_PAGE}&page=${page}`,
  });
  const marked = comments.find((comment) => comment.body.includes(MARKER));
  if (marked !== undefined || comments.length < PER_PAGE) {
    return marked;
  }
  return findMarked(target, page + 1);
};

interface Written {
  readonly id: number;
  readonly html_url: string;
}

export const upsertComment = async ({ target, body }: UpsertOptions): Promise<PostedComment> => {
  const existing = await findMarked(target);
  const written = await request<Written>(
    existing === undefined
      ? { target, method: 'POST', path: issuePath(target), payload: { body } }
      : {
          target,
          method: 'PATCH',
          path: `/repos/${target.owner}/${target.repo}/issues/comments/${existing.id}`,
          payload: { body },
        },
  );
  return { id: written.id, url: written.html_url };
};
