import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { renderHtml } from './report-html';
import { renderMarkdown } from './report-md';
import type { Result } from '@/shared/types';

export const writeReport = async (outDir: string, results: readonly Result[]): Promise<void> => {
  await writeFile(join(outDir, 'index.html'), renderHtml(results));
  await writeFile(join(outDir, 'report.md'), renderMarkdown(results));
  await writeFile(join(outDir, 'result.json'), `${JSON.stringify(results, null, 2)}\n`);
};
