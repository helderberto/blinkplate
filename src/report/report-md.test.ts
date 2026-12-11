import { renderMarkdown } from './report-md';
import { APPROVAL, STATE, type Result } from '@/shared/types';

const base: Result = {
  page: 'home',
  viewport: 'desktop',
  state: STATE.unchanged,
  approvedBy: null,
  ratio: 0,
  problems: [],
  base: 'base/home--desktop.png',
  head: 'head/home--desktop.png',
  diff: null,
};

const results: readonly Result[] = [
  base,
  { ...base, page: 'pricing', state: STATE.changed, ratio: 0.0234, diff: 'diff/pricing.png' },
  { ...base, page: 'legal', state: STATE.approved, approvedBy: APPROVAL.page, ratio: 0.1 },
  { ...base, page: 'cart', state: STATE.broken, problems: ['HTTP 500', 'Page error: boom'] },
];

describe('renderMarkdown', () => {
  it('counts each state in the heading', () => {
    expect(renderMarkdown(results)).toContain('1 broken, 1 changed, 1 approved, 1 unchanged');
  });

  it('lists pages that need attention first, with their problems and diff', () => {
    const md = renderMarkdown(results);

    expect(md.indexOf('| cart |')).toBeLessThan(md.indexOf('| pricing |'));
    expect(md).toContain('| cart | desktop | broken | HTTP 500; Page error: boom |');
    expect(md).toContain('| pricing | desktop | changed | 2.34% of pixels |');
    expect(md).toContain('| legal | desktop | approved | 10.00% of pixels, page rule |');
  });

  it('leaves unchanged pages out of the table', () => {
    expect(renderMarkdown(results)).not.toContain('| home |');
  });

  it('escapes pipes so a problem cannot break the table', () => {
    const md = renderMarkdown([{ ...base, state: STATE.broken, problems: ['a | b'] }]);

    expect(md).toContain('a \\| b');
  });

  it('links the hosted report and each row to its images when given a report url', () => {
    const md = renderMarkdown(results, { reportUrl: 'https://example.com/pr-1/' });

    expect(md).toContain('[Open the report](https://example.com/pr-1/index.html)');
    expect(md).toContain(
      '| pricing | desktop | changed | 2.34% of pixels ([head](https://example.com/pr-1/head/home--desktop.png), [diff](https://example.com/pr-1/diff/pricing.png)) |',
    );
    expect(md).toContain('| cart | desktop | broken | HTTP 500; Page error: boom ([head](');
  });

  it('keeps the plain instruction without a report url', () => {
    const md = renderMarkdown(results, {});

    expect(md).toContain('Open `index.html` in the report folder');
    expect(md).not.toContain('](');
  });
});
