import { renderHtml } from './report-html';
import { STATE, type Result } from '@/shared/types';

const changed: Result = {
  page: 'pricing',
  viewport: 'mobile',
  state: STATE.changed,
  approvedBy: null,
  ratio: 0.05,
  problems: [],
  base: 'base/pricing--mobile.png',
  head: 'head/pricing--mobile.png',
  diff: 'diff/pricing--mobile.png',
};

describe('renderHtml', () => {
  it('shows the baseline, the new version and the diff of a change', () => {
    const html = renderHtml([changed]);

    expect(html).toContain('src="base/pricing--mobile.png"');
    expect(html).toContain('src="head/pricing--mobile.png"');
    expect(html).toContain('src="diff/pricing--mobile.png"');
  });

  it('escapes text that comes from the page', () => {
    const html = renderHtml([
      { ...changed, state: STATE.broken, problems: ['Page error: <img src=x onerror=alert(1)>'] },
    ]);

    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('folds unchanged pages away', () => {
    const html = renderHtml([{ ...changed, page: 'home', state: STATE.unchanged, diff: null }]);

    expect(html).toMatch(/<details[^>]*>\s*<summary>1 unchanged<\/summary>/);
  });
});
