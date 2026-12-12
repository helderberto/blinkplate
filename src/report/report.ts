import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { renderHtml } from './report-html';
import { renderMarkdown } from './report-md';
import type { Result } from '@/shared/types';

interface ReportOptions {
  readonly outDir: string;
  readonly results: readonly Result[];
  readonly trailer: string;
  readonly reportUrl?: string | undefined;
  readonly imagesUrl?: string | undefined;
  readonly runUrl?: string | undefined;
  readonly review?: string | undefined;
  readonly commentUrl?: string | undefined;
  readonly name?: string | undefined;
}

export const writeReport = async (options: ReportOptions): Promise<void> => {
  const { outDir, results, trailer, reportUrl, imagesUrl, runUrl, review, commentUrl, name } =
    options;
  await writeFile(join(outDir, 'index.html'), renderHtml(results, { trailer, commentUrl }));
  await writeFile(
    join(outDir, 'report.md'),
    renderMarkdown(results, { reportUrl, imagesUrl, runUrl, review, name }),
  );
  await writeFile(join(outDir, 'result.json'), `${JSON.stringify(results, null, 2)}\n`);
};
