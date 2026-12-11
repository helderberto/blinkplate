import { renderPage } from './report-page';
import { STATE, type Result } from '@/shared/types';
import type { PageGroup } from './types';

const result = (viewport: string, state: Result['state'] = STATE.changed): Result => ({
  page: 'pricing',
  viewport,
  state,
  approvedBy: null,
  ratio: 0.05,
  problems: state === STATE.broken ? ['Page error: boom'] : [],
  base: `base/pricing--${viewport}.png`,
  head: `head/pricing--${viewport}.png`,
  diff: `diff/pricing--${viewport}.png`,
});

const group = (state: Result['state'], viewports = ['desktop', 'mobile']): PageGroup => ({
  page: 'pricing',
  state,
  ratio: 0.05,
  results: viewports.map((viewport) => result(viewport, state)),
});

describe('renderPage', () => {
  it('has one entry with a tab for each viewport', () => {
    const html = renderPage({ group: group(STATE.changed), index: 0 });

    expect(html.match(/role="tab"/g)).toHaveLength(2);
    expect(html).toContain('role="tablist" aria-label="Viewport"');
    expect(html.match(/role="tabpanel"/g)).toHaveLength(2);
    expect(html).toMatch(/data-vp="mobile"[^>]*hidden/);
  });

  it('lazy-loads every image', () => {
    const html = renderPage({ group: group(STATE.changed), index: 0 });
    const images = html.match(/<img [^>]*>/g) ?? [];

    expect(images.length).toBeGreaterThan(0);
    expect(images.every((img) => img.includes('loading="lazy" decoding="async"'))).toBe(true);
  });

  it('gives a changed page approve and reject controls', () => {
    const html = renderPage({ group: group(STATE.changed), index: 0 });

    expect(html).toContain('<input type="checkbox" data-page="pricing">');
    expect(html).toContain('class="reject"');
    expect(html).toContain('Blocks the merge until you approve it.');
  });

  it('shows errors and the new screenshot on a broken page, with no decision', () => {
    const html = renderPage({ group: group(STATE.broken), index: 0 });

    expect(html).toContain('Page error: boom');
    expect(html).toContain('src="head/pricing--desktop.png"');
    expect(html).not.toContain('type="checkbox"');
    expect(html).not.toContain('data-mode-btn');
  });

  it('shows only the page for an unchanged page', () => {
    const html = renderPage({ group: group(STATE.unchanged), index: 0 });

    expect(html).not.toContain('base/pricing');
    expect(html).toContain('src="head/pricing--desktop.png"');
  });

  it('escapes the page name and problems', () => {
    const html = renderPage({
      group: {
        ...group(STATE.broken),
        page: '"><b>x',
        results: [{ ...result('d', STATE.broken), problems: ['<i>'] }],
      },
      index: 0,
    });

    expect(html).not.toContain('<b>x');
    expect(html).not.toContain('<i>');
  });
});
