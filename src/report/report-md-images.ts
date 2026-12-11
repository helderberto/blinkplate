import { STATE, type Result } from '@/shared/types';

export const joinUrl = (url: string, path: string) => `${url.replace(/\/+$/, '')}/${path}`;

const img = (reportUrl: string, path: string | null) =>
  path === null ? 'none' : `<img src="${joinUrl(reportUrl, path)}" width="300">`;

const gallery = (result: Result, reportUrl: string) =>
  [
    `<details open><summary>${result.page} · ${result.viewport} · ${result.state}</summary>`,
    '',
    '| Baseline | New | Diff |',
    '|---|---|---|',
    `| ${img(reportUrl, result.base)} | ${img(reportUrl, result.head)} | ${img(reportUrl, result.diff)} |`,
    '',
    '</details>',
  ].join('\n');

export const renderGalleries = (results: readonly Result[], reportUrl: string): string[] =>
  results
    .filter((result) => result.state === STATE.broken || result.state === STATE.changed)
    .flatMap((result) => [gallery(result, reportUrl), '']);
