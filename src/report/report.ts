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
}

export const writeReport = async (options: ReportOptions): Promise<void> => {
  const { outDir, results, trailer, reportUrl } = options;
  await writeFile(join(outDir, 'index.html'), renderHtml(results, { trailer }));
  await writeFile(join(outDir, 'report.md'), renderMarkdown(results, { reportUrl }));
  await writeFile(join(outDir, 'result.json'), `${JSON.stringify(results, null, 2)}\n`);
};
