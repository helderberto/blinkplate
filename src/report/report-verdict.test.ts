import { ciVerdict, impactOf } from './report-verdict';
import { STATE, type Result, type State } from '@/shared/types';

const result = (page: string, state: State): Result => ({
  page,
  viewport: 'desktop',
  state,
  approvedBy: null,
  ratio: 0.01,
  problems: [],
  base: null,
  head: null,
  diff: null,
});

describe('ciVerdict', () => {
  it('passes when nothing is broken or waiting for a decision', () => {
    const verdict = ciVerdict([result('home', STATE.unchanged), result('docs', STATE.approved)]);

    expect(verdict).toEqual({
      passes: true,
      title: 'CI passes. Nothing blocks the merge.',
      reasons: [],
    });
  });

  it('fails on broken pages and names the changed pages waiting for a decision', () => {
    const verdict = ciVerdict([
      result('checkout', STATE.broken),
      { ...result('checkout', STATE.broken), viewport: 'mobile' },
      result('home', STATE.changed),
      result('pricing', STATE.changed),
    ]);

    expect(verdict).toEqual({
      passes: false,
      title: 'CI fails. The merge is blocked.',
      reasons: [
        'Broken: checkout. Fix the code and push; approval cannot override a broken page.',
        'Changed: home, pricing. Approve each change you expect, or reject it and fix the code.',
      ],
    });
  });
});

describe('impactOf', () => {
  it.each([
    [STATE.broken, 'Blocks the merge until the page is fixed.'],
    [STATE.changed, 'Blocks the merge until you approve it.'],
    [STATE.approved, 'Passes the check.'],
    [STATE.unchanged, 'Passes the check.'],
  ])('says what a %s capture does to CI', (state, text) => {
    expect(impactOf(result('home', state))).toBe(text);
  });
});
