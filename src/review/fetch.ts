import { mkdtemp, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ensureGh } from './gh';
import { findReportRun } from './find-run';
import type { Gh, PrRef } from './types';

interface FetchOptions {
  readonly ref: PrRef;
  readonly name: string;
  readonly gh: Gh;
}

export const fetchReport = async ({ ref, name, gh }: FetchOptions): Promise<string> => {
  await ensureGh({ host: ref.host, gh });
  const run = await findReportRun({ ref, name, gh });
  const dir = await mkdtemp(join(await realpath(tmpdir()), 'blinkplate-review-'));
  await gh([
    'run',
    'download',
    String(run),
    '-n',
    name,
    '-D',
    dir,
    '-R',
    `${ref.host}/${ref.owner}/${ref.repo}`,
  ]);
  return dir;
};
