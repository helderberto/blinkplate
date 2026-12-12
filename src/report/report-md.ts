import { joinUrl, renderGalleries } from './report-md-images';
import { byAttention, countLine, describeResult } from './summary';
import { STATE, type Result } from '@/shared/types';

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');

export interface MarkdownOptions {
  readonly reportUrl?: string | undefined;
  readonly imagesUrl?: string | undefined;
  readonly runUrl?: string | undefined;
  readonly review?: string | undefined;
  readonly name?: string | undefined;
}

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

const footer = ({ reportUrl, runUrl, review }: MarkdownOptions) => {
  if (reportUrl !== undefined) {
    return `[Open the report](${joinUrl(reportUrl, 'index.html')}) to compare the baseline with the new version.`;
  }
  if (runUrl !== undefined) {
    const download = `[Download the report](${runUrl}) from the run, then open \`index.html\` to compare the baseline with the new version.`;
    return review === undefined ? download : `${download}\n\n${review}`;
  }
  return 'Open `index.html` in the report folder to compare the baseline with the new version.';
};

export const renderMarkdown = (
  results: readonly Result[],
  options: MarkdownOptions = {},
): string => {
  const imagesUrl = options.imagesUrl ?? options.reportUrl;
  const rows = byAttention(results)
    .filter((result) => result.state !== STATE.unchanged)
    .map(
      (result) =>
        `| ${cell(result.page)} | ${result.viewport} | ${result.state} | ${cell(describeResult(result))}${imageLinks(result, imagesUrl)} |`,
    );
  const table =
    rows.length === 0
      ? ['Every page matches the baseline.']
      : ['| Page | Viewport | Result | Details |', '|---|---|---|---|', ...rows];
  return [
    options.name === undefined ? '## blinkplate' : `## blinkplate: ${options.name}`,
    '',
    countLine(results),
    '',
    ...table,
    '',
    ...(imagesUrl === undefined ? [] : renderGalleries(results, imagesUrl)),
    footer(options),
    '',
  ].join('\n');
};
