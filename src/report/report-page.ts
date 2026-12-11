import { escape } from './report-escape';
import { impactOf } from './report-verdict';
import { describeResult } from './summary';
import type { PageGroup } from './types';
import { STATE, type Result } from '@/shared/types';

export interface PageOptions {
  readonly group: PageGroup;
  readonly index: number;
}

const image = (src: string | null, alt: string) =>
  src === null
    ? '<p class="detail">No image</p>'
    : `<img src="${escape(src)}" alt="${alt}" loading="lazy" decoding="async">`;

const figure = (src: string | null, label: string) =>
  `<figure><figcaption>${label}</figcaption>${image(src, label)}</figure>`;

const compare = (result: Result) => `<div class="cmp">
<figure class="fn"><figcaption>New version</figcaption>${image(result.head, 'New version')}</figure>
<figure class="fb"><figcaption>Baseline</figcaption>${image(result.base, 'Baseline')}</figure>
<figure class="fd"><figcaption>Pixels that differ</figcaption>${image(result.diff, 'Pixels that differ')}</figure>
<span class="tag"><b>Baseline</b><b>New</b></span>
<input type="range" min="0" max="100" value="50" aria-label="Baseline width"></div>`;

const problems = (result: Result) =>
  `<ul class="problems">${result.problems.map((problem) => `<li>${escape(problem)}</li>`).join('')}</ul>`;

const body = (result: Result) => {
  if (result.state === STATE.broken) {
    return `${problems(result)}${figure(result.head, 'New version')}`;
  }
  const note = `<p class="detail">${escape(describeResult(result))}</p>`;
  return `${note}${result.state === STATE.unchanged ? figure(result.head, 'Page') : compare(result)}`;
};

interface Slot {
  readonly result: Result;
  readonly id: string;
  readonly first: boolean;
}

const panel = ({ result, id, first }: Slot) =>
  `<div role="tabpanel" id="vp-${id}" data-vp="${escape(result.viewport)}" aria-labelledby="tab-${id}"${first ? '' : ' hidden'}>${body(result)}</div>`;

const tab = ({ result, id, first }: Slot) => {
  const ratio =
    result.state === STATE.broken ? '' : ` <small>${(result.ratio * 100).toFixed(2)}%</small>`;
  return `<button role="tab" id="tab-${id}" aria-controls="vp-${id}" aria-selected="${first}" data-tab="${escape(result.viewport)}">${escape(result.viewport)}${ratio}</button>`;
};

const choice = (
  page: string,
) => `<div class="choice" role="group" aria-label="Decision for ${page}">
<label class="pick" data-k="a"><input type="checkbox" data-page="${page}"> Approve ${page}</label>
<button class="reject" data-page="${page}" data-k="r" aria-pressed="false" aria-label="Reject ${page}">Reject</button></div>`;

export const renderPage = ({ group, index }: PageOptions): string => {
  const page = escape(group.page);
  const decidable = group.results.some((result) => result.state === STATE.changed);
  const slots = group.results.map((result, at) => ({
    result,
    id: `${index}-${at}`,
    first: at === 0,
  }));
  const [first] = group.results as [Result];
  const ratio = group.state === STATE.broken ? '' : `${(group.ratio * 100).toFixed(2)}%`;
  return `<section class="page" id="p-${index}" data-page="${page}" data-state="${group.state}"${index === 0 ? '' : ' hidden'}>
<header class="ph"><span class="badge ${group.state}">${group.state}</span><h2>${page}</h2><span class="detail">${ratio}</span>
<p class="impact">${impactOf(group.results.find((result) => result.state === group.state) ?? first)}</p></header>
<div class="tools"><div role="tablist" aria-label="Viewport">${slots.map(tab).join('')}</div>
${decidable ? choice(page) : ''}</div>
${slots.map(panel).join('\n')}</section>`;
};
