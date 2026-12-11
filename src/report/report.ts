import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { renderHtml } from './report-html';
import { renderMarkdown } from './report-md';
import type { Result } from '@/shared/types';

interface ReportOptions {
  readonly outDir: string;
  readonly results: readonly Result[];
  readonly trailer: string;
}

export const writeReport = async (options: ReportOptions): Promise<void> => {
  const { outDir, results } = options;
  await writeFile(join(outDir, 'index.html'), renderHtml(results, options));
  await writeFile(join(outDir, 'report.md'), renderMarkdown(results));
  await writeFile(join(outDir, 'result.json'), `${JSON.stringify(results, null, 2)}\n`);
};
