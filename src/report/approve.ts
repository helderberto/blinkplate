import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { commitApproval } from '@/git/git';
import { STATE, type Result } from '@/shared/types';

interface ApproveOptions {
  readonly cwd: string;
  readonly dir: string;
  readonly trailer: string;
  readonly body: unknown;
}

type Outcome =
  | { readonly status: 200; readonly pages: readonly string[] }
  | { readonly status: 400; readonly error: string };

const requestedPages = (body: unknown): readonly string[] | null => {
  const pages = (body as { pages?: unknown } | null)?.pages;
  return Array.isArray(pages) && pages.length > 0 && pages.every((p) => typeof p === 'string')
    ? (pages as string[])
    : null;
};

const changedPages = async (dir: string): Promise<readonly string[]> => {
  const results = JSON.parse(await readFile(join(dir, 'result.json'), 'utf8')) as Result[];
  return results.filter((result) => result.state === STATE.changed).map((result) => result.page);
};

export const approvePages = async (options: ApproveOptions): Promise<Outcome> => {
  const pages = requestedPages(options.body);
  if (pages === null) {
    return { status: 400, error: 'Send { "pages": ["name"] } with at least one page' };
  }
  const changed = await changedPages(options.dir).catch((): string[] => []);
  const rejected = pages.filter((page) => !changed.includes(page));
  if (rejected.length > 0) {
    return { status: 400, error: `Not a changed page: ${rejected.join(', ')}` };
  }
  commitApproval({ cwd: options.cwd, trailer: `${options.trailer}: ${pages.join(', ')}` });
  return { status: 200, pages };
};
