import { escape } from './report-escape';
import type { HtmlOptions } from './types';
import { APPROVAL_MESSAGE } from '@/shared/constants';

const manual = (options: HtmlOptions) =>
  options.commentUrl === undefined
    ? `<div id="manual" hidden><pre><code id="command" tabindex="0"></code></pre>
<button type="button" id="copy" disabled>Copy command</button></div>`
    : `<div id="manual" hidden><p>Tick Approve or Reject in the <a href="${escape(options.commentUrl)}">pull request comment</a>. The blinkplate check updates within seconds.</p></div>`;

export const renderDock = (options: HtmlOptions): string =>
  `<section class="approve" aria-label="Your decision" data-trailer="${escape(options.trailer)}" data-message="${escape(APPROVAL_MESSAGE)}" data-status="${options.commentUrl !== undefined}">
<p id="progress" class="detail"></p>
<p id="projection" class="projection"></p>
<button type="button" id="approve" hidden disabled>${options.commentUrl === undefined ? 'Approve selected' : 'Submit decisions'}</button>
${manual(options)}
<p id="approve-status" role="status"></p></section>`;
