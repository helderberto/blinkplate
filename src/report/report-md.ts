import { byAttention, countLine, describeResult } from './summary';
import { STATE, type Result } from '@/shared/types';

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');

export interface MarkdownOptions {
  readonly reportUrl?: string | undefined;
}

const joinUrl = (url: string, path: string) => `${url.replace(/\/+$/, '')}/${path}`;

const imageLinks = (result: Result, reportUrl: string | undefined): string => {
  if (reportUrl === undefined) {
    return '';
  }
  const links = [
    ['head', result.head],
    ['diff', result.diff],
  ].flatMap(([label, path]) =>
    path === null || path === undefined ? [] : [`[${label}](${joinUrl(reportUrl, path)})`],
  );
  return links.length === 0 ? '' : ` (${links.join(', ')})`;
};

const footer = (reportUrl: string | undefined) =>
  reportUrl === undefined
    ? 'Open `index.html` in the report folder to compare the baseline with the new version.'
    : `[Open the report](${joinUrl(reportUrl, 'index.html')}) to compare the baseline with the new version.`;

export const renderMarkdown = (
  results: readonly Result[],
  options: MarkdownOptions = {},
): string => {
  const rows = byAttention(results)
    .filter((result) => result.state !== STATE.unchanged)
    .map(
      (result) =>
        `| ${cell(result.page)} | ${result.viewport} | ${result.state} | ${cell(describeResult(result))}${imageLinks(result, options.reportUrl)} |`,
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
    footer(options.reportUrl),
    '',
  ].join('\n');
};
