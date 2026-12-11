import { APPROVAL, STATE, type Approval, type Result, type State } from '@/shared/types';

export const STATE_ORDER: readonly State[] = [
  STATE.broken,
  STATE.changed,
  STATE.approved,
  STATE.unchanged,
];

const APPROVAL_LABEL: Record<Approval, string> = {
  [APPROVAL.threshold]: 'under the threshold',
  [APPROVAL.page]: 'page rule',
  [APPROVAL.manual]: 'approved by hand',
};

export const countLine = (results: readonly Result[]): string =>
  STATE_ORDER.map(
    (state) => `${results.filter((result) => result.state === state).length} ${state}`,
  ).join(', ');

export const byAttention = (results: readonly Result[]): readonly Result[] =>
  results.toSorted((a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state));

export const describeResult = (result: Result): string => {
  if (result.state === STATE.broken) {
    return result.problems.join('; ');
  }
  const percent = `${(result.ratio * 100).toFixed(2)}% of pixels`;
  return result.approvedBy === null ? percent : `${percent}, ${APPROVAL_LABEL[result.approvedBy]}`;
};
