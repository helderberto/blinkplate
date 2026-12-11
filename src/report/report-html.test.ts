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

const OPTIONS = { trailer: 'Blinkplate-Approved' };

describe('renderHtml', () => {
  it('shows the baseline, the new version and the diff of a change', () => {
    const html = renderHtml([changed], OPTIONS);

    expect(html).toContain('src="base/pricing--mobile.png"');
    expect(html).toContain('src="head/pricing--mobile.png"');
    expect(html).toContain('src="diff/pricing--mobile.png"');
  });

  it('lists one entry per page, not per viewport', () => {
    const html = renderHtml([changed, { ...changed, viewport: 'desktop' }], OPTIONS);

    expect(html.match(/class="page"|class="page" /g)).toHaveLength(1);
    expect(html.match(/<a class="row"/g)).toHaveLength(1);
  });

  it('asks for a decision only when a page changed', () => {
    expect(renderHtml([changed], OPTIONS)).toContain('Approve selected');
    expect(renderHtml([{ ...changed, state: STATE.unchanged }], OPTIONS)).not.toContain(
      'Approve selected',
    );
  });

  it('inlines no image data and loads no external resource', () => {
    const html = renderHtml([changed], OPTIONS);

    expect(html).not.toContain('data:image');
    expect(html).not.toMatch(/(src|href)="https?:/);
    expect(html).not.toContain('@import');
  });

  it('keeps the inline CSS and JS small', () => {
    const html = renderHtml([changed], OPTIONS);

    expect(html.length).toBeLessThan(26_000);
  });

  it('lists unchanged pages too', () => {
    const html = renderHtml([{ ...changed, page: 'home', state: STATE.unchanged }], OPTIONS);

    expect(html).toContain('data-page="home"');
    expect(html).toContain('1 unchanged');
  });
});
