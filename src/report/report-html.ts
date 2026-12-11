import { REPORT_CSS, REPORT_JS } from './report-assets';
import { byAttention, countLine, describeResult } from './summary';
import { APPROVAL_MESSAGE } from '@/shared/constants';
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

const pick = (result: Result) =>
  result.state === STATE.changed
    ? `<label class="pick"><input type="checkbox" data-page="${escape(result.page)}"> Approve ${escape(result.page)}</label>`
    : '';

const toolbar = (
  options: HtmlOptions,
) => `<section class="approve" aria-labelledby="approve-title" data-trailer="${escape(options.trailer)}" data-message="${escape(APPROVAL_MESSAGE)}">
<h2 id="approve-title">Approve changes</h2>
<p class="detail">Tick the changed pages you accept. An approval covers a page at every viewport.</p>
<button type="button" id="approve" hidden disabled>Approve selected</button>
<div id="manual" hidden><pre><code id="command" tabindex="0"></code></pre>
<button type="button" id="copy" disabled>Copy command</button></div>
<p id="approve-status" role="status"></p></section>`;

const card = (result: Result) => {
  const broken = result.state === STATE.broken;
  const unchanged = result.state === STATE.unchanged;
  return `<section class="card"><div class="head">
<h2>${escape(result.page)} · ${escape(result.viewport)}</h2>
<span class="badge ${result.state}">${result.state}</span>
<span class="detail">${broken ? '' : escape(describeResult(result))}</span>
${pick(result)}
${broken || unchanged ? '' : views()}</div>
${broken ? problems(result) : ''}${unchanged ? figure(result.head, 'Page') : ''}${broken || unchanged ? '' : comparison(result)}</section>`;
};

export interface HtmlOptions {
  readonly trailer: string;
}

export const renderHtml = (results: readonly Result[], options: HtmlOptions): string => {
  const sorted = byAttention(results);
  const attention = sorted.filter((result) => result.state !== STATE.unchanged);
  const unchanged = sorted.filter((result) => result.state === STATE.unchanged);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>blinkplate report</title><style>${REPORT_CSS}</style></head>
<body><header><h1>blinkplate report</h1><p class="counts">${escape(countLine(results))}</p></header>
<main>${results.some((result) => result.state === STATE.changed) ? toolbar(options) : ''}
${attention.map(card).join('\n')}
${unchanged.length === 0 ? '' : `<details>\n<summary>${unchanged.length} unchanged</summary>${unchanged.map(card).join('\n')}</details>`}
</main><script>${REPORT_JS}</script></body></html>
`;
};
