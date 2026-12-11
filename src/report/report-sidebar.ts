import { escape } from './report-escape';
import { STATE_ORDER } from './summary';
import type { PageGroup } from './types';

const row = (group: PageGroup, index: number) =>
  `<li><a class="row" href="#p-${index}" data-page="${escape(group.page)}" data-state="${group.state}"><i class="dot ${group.state}"></i><span class="nm">${escape(group.page)}</span><span class="pct">${group.state === 'broken' ? '' : `${(group.ratio * 100).toFixed(2)}%`}</span><span class="mk"></span></a></li>`;

const chips = (groups: readonly PageGroup[]) =>
  `<div class="chips" role="group" aria-label="Filter by state">${STATE_ORDER.map(
    (state) =>
      `<label class="chip ${state}"><input type="checkbox" id="f-${state}" checked> <i></i>${groups.filter((group) => group.state === state).length} ${state}</label>`,
  ).join('')}</div>`;

const section = (groups: readonly PageGroup[], state: string) => {
  const own = groups.filter((group) => group.state === state);
  return own.length === 0
    ? ''
    : `<div data-g="${state}"><h3>${state}</h3><ul>${own.map((group) => row(group, groups.indexOf(group))).join('')}</ul></div>`;
};

export const renderSidebar = (groups: readonly PageGroup[]): string =>
  `<nav class="side" aria-label="Pages"><input type="search" id="q" placeholder="Search pages" aria-label="Search pages">${chips(groups)}
<div class="groups">${STATE_ORDER.map((state) => section(groups, state)).join('')}</div></nav>`;
