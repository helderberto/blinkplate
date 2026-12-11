import { escape } from './report-escape';
import { ciVerdict } from './report-verdict';
import type { HtmlOptions } from './types';
import type { Result } from '@/shared/types';

const MARK = `<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><rect x="12" y="12" width="50" height="50" rx="10" class="b"/><rect x="38" y="38" width="50" height="50" rx="10" class="c"/><path d="M38 48 Q38 38 48 38 H62 V52 Q62 62 52 62 H38 Z" class="o"/></svg>`;

const note = (passes: boolean, options: HtmlOptions) => {
  if (options.commentUrl !== undefined) {
    return passes
      ? 'The blinkplate status is green.'
      : 'The blinkplate status stays pending or red until each change is decided, so a required status keeps the pull request from merging.';
  }
  return passes
    ? 'blinkplate exits with code 0, so the check goes green.'
    : 'blinkplate exits with code 1, so a required check keeps the pull request from merging.';
};

export const renderBar = (results: readonly Result[], options: HtmlOptions): string => {
  const { passes, title, reasons } = ciVerdict(results);
  return `<header class="bar">${MARK}<b class="brand">blinkplate</b>
<details class="verdict ${passes ? 'pass' : 'fail'}"><summary>${passes ? 'Ready to merge' : 'Merge blocked'}</summary>
<div class="pop"><p><b>${title}</b></p>${reasons.length === 0 ? '' : `<ul>${reasons.map((reason) => `<li>${escape(reason)}</li>`).join('')}</ul>`}<p class="detail">${note(passes, options)}</p></div></details>
<span class="grow"></span><button type="button" id="help" data-k="?" aria-label="Keyboard shortcuts">Keys</button></header>`;
};
