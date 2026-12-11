import { groupPages } from './report-pages';
import { STATE, type Result } from '@/shared/types';

const result = (page: string, state: Result['state']): Result => ({
  page,
  viewport: 'desktop',
  state,
  approvedBy: null,
  ratio: 0,
  problems: [],
  base: null,
  head: null,
  diff: null,
});

describe('groupPages', () => {
  it('makes one entry per page with its viewports', () => {
    const groups = groupPages([
      { ...result('home', STATE.changed), ratio: 0.1 },
      { ...result('home', STATE.changed), viewport: 'mobile', ratio: 0.3 },
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.results).toHaveLength(2);
    expect(groups[0]?.ratio).toBe(0.3);
  });

  it('takes the worst state across viewports', () => {
    const [group] = groupPages([
      result('home', STATE.unchanged),
      { ...result('home', STATE.changed), viewport: 'mobile' },
    ]);

    expect(group?.state).toBe(STATE.changed);
  });

  it('orders pages broken, changed, approved, unchanged', () => {
    const groups = groupPages([
      result('a', STATE.unchanged),
      result('b', STATE.approved),
      result('c', STATE.broken),
      result('d', STATE.changed),
    ]);

    expect(groups.map((group) => group.page)).toEqual(['c', 'd', 'b', 'a']);
  });
});
