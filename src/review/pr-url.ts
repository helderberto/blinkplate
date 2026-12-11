import type { PrRef } from './types';

const PR_URL = /^https:\/\/([^/]+)\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:[/?#].*)?$/;

export const parsePrUrl = (value: string): PrRef | null => {
  const match = PR_URL.exec(value);
  if (match === null) {
    return null;
  }
  const [, host = '', owner = '', repo = '', pr = ''] = match;
  return { host, owner, repo, pr: Number(pr) };
};
