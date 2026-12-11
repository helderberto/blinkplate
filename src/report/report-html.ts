import { renderBar } from './report-bar';
import { COMPARE_CSS } from './report-compare-css';
import { REPORT_CSS } from './report-assets';
import { renderDock } from './report-dock';
import { renderModes } from './report-modes';
import { renderPage } from './report-page';
import { groupPages } from './report-pages';
import { REPORT_JS } from './report-script';
import { renderSidebar } from './report-sidebar';
import type { HtmlOptions } from './types';
import { STATE, type Result } from '@/shared/types';

export type { HtmlOptions } from './types';

const SHORTCUTS = [
  ['j / k, left / right', 'Next / previous page'],
  ['a / r', 'Approve / reject page'],
  ['1-6', 'Diff, New, Baseline, Side by side, Slider, Blink'],
  ['v', 'Next viewport'],
  ['?', 'This sheet'],
];

const keys = () =>
  `<dialog id="keys" aria-label="Keyboard shortcuts"><h2>Keyboard shortcuts</h2><dl>${SHORTCUTS.map(([key, text]) => `<dt>${key}</dt><dd>${text}</dd>`).join('')}</dl><form method="dialog"><button>Close</button></form></dialog>`;

export const renderHtml = (results: readonly Result[], options: HtmlOptions): string => {
  const groups = groupPages(results);
  const decidable = results.some((result) => result.state === STATE.changed);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>blinkplate report</title><style>${REPORT_CSS}${COMPARE_CSS}</style></head>
<body data-mode="pair">${renderBar(results, options)}
<div class="app">${renderSidebar(groups)}
<main class="col">${renderModes()}<div class="pages">${groups.map((group, index) => renderPage({ group, index })).join('\n')}</div>
${decidable ? renderDock(options) : ''}</main></div>${keys()}<script>${REPORT_JS}</script></body></html>
`;
};
