import { REPORT_CSS, REPORT_JS } from './report-assets';
import { byAttention, countLine, describeResult } from './summary';
import { STATE, type Result } from '@/shared/types';

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escape = (text: string) => text.replaceAll(/[&<>"']/g, (char) => ESCAPES[char] ?? char);

const image = (src: string | null, alt: string) =>
  src === null ? '<p class="detail">No image</p>' : `<img src="${escape(src)}" alt="${alt}">`;

const figure = (src: string | null, label: string) =>
  `<figure><figcaption>${label}</figcaption>${image(src, label)}</figure>`;

const views = () =>
  `<div class="views" role="group" aria-label="View">
<button data-view="pair" aria-pressed="true">Side by side</button>
<button data-view="slider" aria-pressed="false">Slider</button>
<button data-view="diff" aria-pressed="false">Diff</button></div>`;

const comparison = (result: Result) => `<div class="body">
<div data-view="pair" class="pair">${figure(result.base, 'Baseline')}${figure(result.head, 'New version')}</div>
<div data-view="slider" hidden><div class="slider"><div class="frame">${image(result.head, 'New version')}<div class="top">${image(result.base, 'Baseline')}</div></div>
<input type="range" min="0" max="100" value="50" aria-label="Baseline width"></div></div>
<div data-view="diff" hidden>${figure(result.diff, 'Pixels that differ')}</div></div>`;

const problems = (result: Result) =>
  `<ul class="problems">${result.problems.map((problem) => `<li>${escape(problem)}</li>`).join('')}</ul>`;

const card = (result: Result) => {
  const broken = result.state === STATE.broken;
  const unchanged = result.state === STATE.unchanged;
  return `<section class="card"><div class="head">
<h2>${escape(result.page)} · ${escape(result.viewport)}</h2>
<span class="badge ${result.state}">${result.state}</span>
<span class="detail">${broken ? '' : escape(describeResult(result))}</span>
${broken || unchanged ? '' : views()}</div>
${broken ? problems(result) : ''}${unchanged ? figure(result.head, 'Page') : ''}${broken || unchanged ? '' : comparison(result)}</section>`;
};

export const renderHtml = (results: readonly Result[]): string => {
  const sorted = byAttention(results);
  const attention = sorted.filter((result) => result.state !== STATE.unchanged);
  const unchanged = sorted.filter((result) => result.state === STATE.unchanged);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>blinkplate report</title><style>${REPORT_CSS}</style></head>
<body><header><h1>blinkplate report</h1><p class="counts">${escape(countLine(results))}</p></header>
<main>${attention.map(card).join('\n')}
${unchanged.length === 0 ? '' : `<details>\n<summary>${unchanged.length} unchanged</summary>${unchanged.map(card).join('\n')}</details>`}
</main><script>${REPORT_JS}</script></body></html>
`;
};
