import { renderSidebar } from './report-sidebar';
import { STATE, type Result } from '@/shared/types';
import { groupPages } from './report-pages';

const result = (page: string, state: Result['state']): Result => ({
  page,
  viewport: 'desktop',
  state,
  approvedBy: null,
  ratio: page === 'home' ? 0.1 : 0.01,
  problems: [],
  base: null,
  head: null,
  diff: null,
});

describe('renderSidebar', () => {
  const groups = groupPages([
    result('home', STATE.changed),
    result('checkout', STATE.broken),
    result('about', STATE.unchanged),
  ]);

  it('counts each state in a filter chip', () => {
    const html = renderSidebar(groups);

    expect(html).toMatch(/id="f-broken" checked> <i><\/i>1 broken/);
    expect(html).toMatch(/id="f-changed" checked> <i><\/i>1 changed/);
    expect(html).toMatch(/id="f-approved" checked> <i><\/i>0 approved/);
  });

  it('lists pages grouped by state with the max diff percentage', () => {
    const html = renderSidebar(groups);

    expect(html.indexOf('checkout')).toBeLessThan(html.indexOf('>home<'));
    expect(html.indexOf('>home<')).toBeLessThan(html.indexOf('>about<'));
    expect(html).toContain('href="#p-1"');
    expect(html).toContain('10.00%');
  });

  it('has a search box', () => {
    expect(renderSidebar(groups)).toContain('type="search"');
  });

  it('escapes page names', () => {
    const html = renderSidebar(groupPages([result('"><b>x', STATE.changed)]));

    expect(html).not.toContain('<b>x');
  });
});
