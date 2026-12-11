import { byAttention, countLine, describeResult } from './summary';
import { STATE, type Result } from '@/shared/types';

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');

export const renderMarkdown = (results: readonly Result[]): string => {
  const rows = byAttention(results)
    .filter((result) => result.state !== STATE.unchanged)
    .map(
      (result) =>
        `| ${cell(result.page)} | ${result.viewport} | ${result.state} | ${cell(describeResult(result))} |`,
    );
  const table =
    rows.length === 0
      ? ['Every page matches the baseline.']
      : ['| Page | Viewport | Result | Details |', '|---|---|---|---|', ...rows];
  return [
    '## blinkplate',
    '',
    countLine(results),
    '',
    ...table,
    '',
    'Open `index.html` in the report folder to compare the baseline with the new version.',
    '',
  ].join('\n');
};
