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
  it('names the app in the heading', () => {
    expect(renderMarkdown(results, { name: 'web' })).toMatch(/^## blinkplate: web\n/);
    expect(renderMarkdown(results)).toMatch(/^## blinkplate\n/);
  });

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

  it('shows the baseline, new and diff images of each change when given a report url', () => {
    const md = renderMarkdown(results, { reportUrl: 'https://example.com/pr-1/' });

    expect(md).toContain('<details open><summary>pricing · desktop · changed</summary>');
    expect(md).toContain(
      '| <img src="https://example.com/pr-1/base/home--desktop.png" width="300"> | <img src="https://example.com/pr-1/head/home--desktop.png" width="300"> | <img src="https://example.com/pr-1/diff/pricing.png" width="300"> |',
    );
    expect(md).toContain('<details open><summary>cart · desktop · broken</summary>');
    expect(md).not.toContain('<summary>legal');
  });

  it('links the run artifacts when the report is not hosted', () => {
    const md = renderMarkdown(results, {
      runUrl: 'https://github.com/acme/web/actions/runs/7#artifacts',
    });

    expect(md).toContain(
      '[Download the report](https://github.com/acme/web/actions/runs/7#artifacts) from the run, then open `index.html` to compare the baseline with the new version.',
    );
  });

  it('adds the review command after the run link', () => {
    const md = renderMarkdown(results, {
      runUrl: 'https://github.com/acme/web/actions/runs/7#artifacts',
      review: 'Or review it locally: `npx blinkplate review https://github.com/acme/web/pull/3`',
    });

    expect(md).toContain(
      'with the new version.\n\nOr review it locally: `npx blinkplate review https://github.com/acme/web/pull/3`\n',
    );
  });

  it('leaves the review command out when the report is hosted', () => {
    const md = renderMarkdown(results, { reportUrl: 'https://r.test', review: 'Or review it' });

    expect(md).not.toContain('Or review it');
  });

  it('shows images from a published images url and keeps the run link', () => {
    const md = renderMarkdown(results, {
      imagesUrl: 'https://github.com/acme/web/raw/c1/7/web',
      runUrl: 'https://github.com/acme/web/actions/runs/9#artifacts',
    });

    expect(md).toContain(
      '<img src="https://github.com/acme/web/raw/c1/7/web/diff/pricing.png" width="300">',
    );
    expect(md).toContain(
      '[Download the report](https://github.com/acme/web/actions/runs/9#artifacts)',
    );
  });
});
