import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { PublishImagesOptions, Ref, TreeEntry } from './types';
import { request } from '@/comment/github';
import type { Target } from '@/comment/target';
import { STATE, type Result } from '@/shared/types';

export const IMAGES_BRANCH = 'blinkplate-images';
const ATTEMPTS = 5;

const repoPath = ({ owner, repo }: Target) => `/repos/${owner}/${repo}`;

const webUrl = (apiUrl: string) =>
  apiUrl === 'https://api.github.com' ? 'https://github.com' : apiUrl.replace(/\/api\/v3\/?$/, '');

const imagesOf = (results: readonly Result[]) =>
  results
    .filter((result) => result.state === STATE.broken || result.state === STATE.changed)
    .flatMap((result) => [result.base, result.head, result.diff])
    .filter((path): path is string => path !== null);

const uploadBlob = async ({ target, outDir }: { target: Target; outDir: string }, path: string) => {
  const content = (await readFile(join(outDir, path))).toString('base64');
  const { sha } = await request<{ sha: string }>({
    target,
    method: 'POST',
    path: `${repoPath(target)}/git/blobs`,
    payload: { content, encoding: 'base64' },
  });
  return sha;
};

const uploadBlobs = async ({ target, outDir, results, name }: PublishImagesOptions) => {
  const prefix = `${target.pr}/${name ?? 'default'}`;
  const entries = await Promise.all(
    imagesOf(results).map(async (path): Promise<TreeEntry> => ({
      path: `${prefix}/${path}`,
      mode: '100644',
      type: 'blob',
      sha: await uploadBlob({ target, outDir }, path),
    })),
  );
  return { prefix, entries };
};

const branchHead = async (target: Target): Promise<string | undefined> => {
  const refs = await request<readonly Ref[]>({
    target,
    method: 'GET',
    path: `${repoPath(target)}/git/matching-refs/heads/${IMAGES_BRANCH}`,
  });
  return refs.find((ref) => ref.ref === `refs/heads/${IMAGES_BRANCH}`)?.object.sha;
};

const commitOn = async (target: Target, entries: readonly TreeEntry[]) => {
  const parent = await branchHead(target);
  const baseTree =
    parent === undefined
      ? undefined
      : (
          await request<{ tree: { sha: string } }>({
            target,
            method: 'GET',
            path: `${repoPath(target)}/git/commits/${parent}`,
          })
        ).tree.sha;
  const tree = await request<{ sha: string }>({
    target,
    method: 'POST',
    path: `${repoPath(target)}/git/trees`,
    payload: { ...(baseTree === undefined ? {} : { base_tree: baseTree }), tree: entries },
  });
  const commit = await request<{ sha: string }>({
    target,
    method: 'POST',
    path: `${repoPath(target)}/git/commits`,
    payload: {
      message: `Images for #${target.pr}`,
      tree: tree.sha,
      parents: parent ? [parent] : [],
    },
  });
  await request({
    target,
    ...(parent === undefined
      ? {
          method: 'POST',
          path: `${repoPath(target)}/git/refs`,
          payload: { ref: `refs/heads/${IMAGES_BRANCH}`, sha: commit.sha },
        }
      : {
          method: 'PATCH',
          path: `${repoPath(target)}/git/refs/heads/${IMAGES_BRANCH}`,
          payload: { sha: commit.sha },
        }),
  });
  return commit.sha;
};

// Parallel jobs push to the same branch, so a move between read and update is retried.
const commitWithRetry = async (
  target: Target,
  { entries, attempt }: { entries: readonly TreeEntry[]; attempt: number },
): Promise<string> =>
  commitOn(target, entries).catch((error: unknown) => {
    if (attempt >= ATTEMPTS) {
      throw error;
    }
    return commitWithRetry(target, { entries, attempt: attempt + 1 });
  });

export const publishImages = async (options: PublishImagesOptions): Promise<string> => {
  const { target } = options;
  const { prefix, entries } = await uploadBlobs(options);
  const sha = await commitWithRetry(target, { entries, attempt: 1 });
  return `${webUrl(target.apiUrl)}/${target.owner}/${target.repo}/raw/${sha}/${prefix}`;
};
