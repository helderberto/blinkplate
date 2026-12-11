import { byAttention, countLine, describeResult } from './summary';
import { APPROVAL, STATE, type Result } from '@/shared/types';

const result: Result = {
  page: 'home',
  viewport: 'desktop',
  state: STATE.unchanged,
  approvedBy: null,
  ratio: 0,
  problems: [],
  base: null,
  head: null,
  diff: null,
};

describe('countLine', () => {
  it('counts every state, zeros included', () => {
    expect(countLine([result, { ...result, state: STATE.changed }])).toBe(
      '0 broken, 1 changed, 0 approved, 1 unchanged',
    );
  });
});

describe('byAttention', () => {
  it('puts broken first and unchanged last', () => {
    const sorted = byAttention([
      result,
      { ...result, state: STATE.approved },
      { ...result, state: STATE.broken },
    ]);

    expect(sorted.map((item) => item.state)).toEqual([
      STATE.broken,
      STATE.approved,
      STATE.unchanged,
    ]);
  });
});

describe('describeResult', () => {
  it('names how a change was approved', () => {
    const approved = {
      ...result,
      state: STATE.approved,
      approvedBy: APPROVAL.manual,
      ratio: 0.5,
    };

    expect(describeResult(approved)).toBe('50.00% of pixels, approved by hand');
  });
});
