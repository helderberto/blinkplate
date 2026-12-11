import type { ApprovedPage } from './approval';
import { EXIT, type ExitCode } from '@/shared/constants';
import { APPROVAL, STATE, type Approval, type Result, type State } from '@/shared/types';

interface Observed {
  readonly page: string;
  readonly problems: readonly string[];
  readonly ratio: number;
}

interface Rules {
  readonly maxDiffRatio: number;
  readonly pages: readonly string[];
  readonly manual: ApprovedPage;
}

interface Verdict {
  readonly state: State;
  readonly approvedBy: Approval | null;
}

const approvalFor = (observed: Observed, rules: Rules): Approval | null => {
  if (observed.ratio <= rules.maxDiffRatio) {
    return APPROVAL.threshold;
  }
  if (rules.pages.includes(observed.page)) {
    return APPROVAL.page;
  }
  return rules.manual(observed.page) ? APPROVAL.manual : null;
};

export const decide = (observed: Observed, rules: Rules): Verdict => {
  if (observed.problems.length > 0) {
    return { state: STATE.broken, approvedBy: null };
  }
  if (observed.ratio === 0) {
    return { state: STATE.unchanged, approvedBy: null };
  }
  const approvedBy = approvalFor(observed, rules);
  return { state: approvedBy === null ? STATE.changed : STATE.approved, approvedBy };
};

interface ExitOptions {
  readonly status: boolean;
}

export const exitCodeFor = (
  results: readonly Result[],
  { status }: ExitOptions = { status: false },
): ExitCode => {
  const failing: readonly State[] = status ? [STATE.broken] : [STATE.broken, STATE.changed];
  return results.some((result) => failing.includes(result.state)) ? EXIT.changed : EXIT.ok;
};
