import { REPORT_CSS } from './report-assets';
import { REPORT_JS } from './report-script';
import { ciVerdict, impactOf } from './report-verdict';
import { STATE_ORDER, byAttention, describeResult } from './summary';
import { APPROVAL_MESSAGE } from '@/shared/constants';
import { STATE, type Result, type State } from '@/shared/types';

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

const MARK = `<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="13" height="13" rx="2"/><rect x="8" y="8" width="13" height="13" rx="2"/></svg>`;

const STAT_NOTE: Record<State, string> = {
  [STATE.broken]: 'always fails CI',
  [STATE.changed]: 'fails until approved',
  [STATE.approved]: 'passes',
  [STATE.unchanged]: 'passes',
};

const stats = (results: readonly Result[]) =>
  `<ul class="stats">${STATE_ORDER.map(
    (state) =>
      `<li class="stat ${state}"><b>${results.filter((result) => result.state === state).length}</b> ${state}<small>${STAT_NOTE[state]}</small></li>`,
  ).join('')}</ul>`;

const verdictNote = (passes: boolean, options: HtmlOptions) => {
  if (options.commentUrl !== undefined) {
    return passes
      ? 'The blinkplate status is green.'
      : 'The blinkplate status stays pending or red until each change is decided, so a required status keeps the pull request from merging.';
  }
  return passes
    ? 'blinkplate exits with code 0, so the check goes green.'
    : 'blinkplate exits with code 1, so a required check keeps the pull request from merging.';
};

const verdict = (results: readonly Result[], options: HtmlOptions) => {
  const { passes, title, reasons } = ciVerdict(results);
  const note = verdictNote(passes, options);
  return `<section class="verdict ${passes ? 'pass' : 'fail'}" aria-label="CI verdict">
<p class="verdict-title"><span class="verdict-icon" aria-hidden="true">${passes ? '✓' : '✕'}</span>${title}</p>
${reasons.length === 0 ? '' : `<ul>${reasons.map((reason) => `<li>${escape(reason)}</li>`).join('')}</ul>`}
<p class="verdict-note">${note}</p></section>`;
};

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

const choice = (result: Result) => {
  const page = escape(result.page);
  return `<div class="choice" role="group" aria-label="Decision for ${page}">
<label class="pick"><input type="checkbox" data-page="${page}"> Approve ${page}</label>
<button type="button" class="reject" data-page="${page}" aria-pressed="false" aria-label="Reject ${page}">Reject</button></div>`;
};

const decide = (result: Result) =>
  `<div class="decide"><p class="impact">${impactOf(result)}</p>${result.state === STATE.changed ? choice(result) : ''}</div>`;

const manual = (options: HtmlOptions) =>
  options.commentUrl === undefined
    ? `<div id="manual" hidden><pre><code id="command" tabindex="0"></code></pre>
<button type="button" id="copy" disabled>Copy command</button></div>`
    : `<div id="manual" hidden><p>Tick Approve or Reject in the <a href="${escape(options.commentUrl)}">pull request comment</a>. The blinkplate check updates within seconds.</p></div>`;

const toolbar = (
  options: HtmlOptions,
) => `<section class="approve" aria-labelledby="approve-title" data-trailer="${escape(options.trailer)}" data-message="${escape(APPROVAL_MESSAGE)}" data-status="${options.commentUrl !== undefined}">
<h2 id="approve-title">Your decision</h2>
<p id="progress" class="detail">Approve or reject each changed page. A decision covers the page at every viewport.</p>
<p id="projection" class="projection"></p>
<button type="button" id="approve" hidden disabled>${options.commentUrl === undefined ? 'Approve selected' : 'Submit decisions'}</button>
${manual(options)}
<p id="approve-status" role="status"></p></section>`;

const card = (result: Result) => {
  const broken = result.state === STATE.broken;
  const unchanged = result.state === STATE.unchanged;
  return `<section class="card" data-state="${result.state}" data-page="${escape(result.page)}"><div class="head">
<span class="badge ${result.state}">${result.state}</span>
<h2>${escape(result.page)} <span class="viewport">${escape(result.viewport)}</span></h2>
<span class="detail">${broken ? '' : escape(describeResult(result))}</span>
${broken || unchanged ? '' : views()}</div>
${decide(result)}
${broken ? problems(result) : ''}${unchanged ? figure(result.head, 'Page') : ''}${broken || unchanged ? '' : comparison(result)}</section>`;
};

export interface HtmlOptions {
  readonly trailer: string;
  readonly commentUrl?: string | undefined;
}

export const renderHtml = (results: readonly Result[], options: HtmlOptions): string => {
  const sorted = byAttention(results);
  const attention = sorted.filter((result) => result.state !== STATE.unchanged);
  const unchanged = sorted.filter((result) => result.state === STATE.unchanged);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>blinkplate report</title><style>${REPORT_CSS}</style></head>
<body><header><div class="brand">${MARK}<h1>blinkplate report</h1></div>
<p class="lede">Baseline against new version, ${results.length} captures.</p>${verdict(results, options)}${stats(results)}</header>
<main>${attention.map(card).join('\n')}
${unchanged.length === 0 ? '' : `<details>\n<summary>${unchanged.length} unchanged</summary>${unchanged.map(card).join('\n')}</details>`}
${results.some((result) => result.state === STATE.changed) ? toolbar(options) : ''}</main><script>${REPORT_JS}</script></body></html>
`;
};
