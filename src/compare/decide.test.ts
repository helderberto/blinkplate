import { EXIT } from '@/shared/constants';
import { approvedPages, NOT_APPROVED } from './approval';
import { decide, exitCodeFor } from './decide';
import { APPROVAL, STATE, type Result } from '@/shared/types';

const rules = { maxDiffRatio: 0, pages: [], manual: NOT_APPROVED };
const clean = { page: 'home', problems: [], ratio: 0 };

describe('decide', () => {
  it('marks a page with problems broken, even when approved', () => {
    const verdict = decide(
      { ...clean, problems: ['HTTP 500'], ratio: 0.5 },
      { maxDiffRatio: 1, pages: ['home'], manual: approvedPages(['all']) },
    );

    expect(verdict).toEqual({ state: STATE.broken, approvedBy: null });
  });

  it('marks an identical page unchanged', () => {
    expect(decide(clean, rules)).toEqual({ state: STATE.unchanged, approvedBy: null });
  });

  it('auto-approves a change within the ratio', () => {
    const verdict = decide({ ...clean, ratio: 0.001 }, { ...rules, maxDiffRatio: 0.01 });

    expect(verdict).toEqual({ state: STATE.approved, approvedBy: APPROVAL.threshold });
  });

  it('auto-approves a change on a listed page', () => {
    const verdict = decide({ ...clean, ratio: 0.5 }, { ...rules, pages: ['home'] });

    expect(verdict).toEqual({ state: STATE.approved, approvedBy: APPROVAL.page });
  });

  it('approves a change by hand', () => {
    const verdict = decide({ ...clean, ratio: 0.5 }, { ...rules, manual: approvedPages(['all']) });

    expect(verdict).toEqual({ state: STATE.approved, approvedBy: APPROVAL.manual });
  });

  it('approves by hand only the named page', () => {
    const manual = approvedPages(['pricing']);

    expect(decide({ ...clean, ratio: 0.5 }, { ...rules, manual })).toEqual({
      state: STATE.changed,
      approvedBy: null,
    });
    expect(decide({ ...clean, page: 'pricing', ratio: 0.5 }, { ...rules, manual })).toEqual({
      state: STATE.approved,
      approvedBy: APPROVAL.manual,
    });
  });

  it('leaves an unapproved change changed', () => {
    expect(decide({ ...clean, ratio: 0.5 }, rules)).toEqual({
      state: STATE.changed,
      approvedBy: null,
    });
  });
});

describe('exitCodeFor', () => {
  const result = (state: Result['state']): Result => ({
    page: 'home',
    viewport: 'desktop',
    state,
    approvedBy: null,
    ratio: 0,
    problems: [],
    base: null,
    head: null,
    diff: null,
  });

  it('passes when every page is unchanged or approved', () => {
    expect(exitCodeFor([result(STATE.unchanged), result(STATE.approved)])).toBe(EXIT.ok);
  });

  it('fails on a broken or changed page', () => {
    expect(exitCodeFor([result(STATE.unchanged), result(STATE.broken)])).toBe(EXIT.changed);
    expect(exitCodeFor([result(STATE.changed)])).toBe(EXIT.changed);
  });

  it('lets a changed page through when the status gates the merge', () => {
    expect(exitCodeFor([result(STATE.changed)], { status: true })).toBe(EXIT.ok);
  });

  it('still fails a broken page when the status gates the merge', () => {
    expect(exitCodeFor([result(STATE.changed), result(STATE.broken)], { status: true })).toBe(
      EXIT.changed,
    );
  });
});
