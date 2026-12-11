import { STATE, type Result, type State } from '@/shared/types';

export interface Verdict {
  readonly passes: boolean;
  readonly title: string;
  readonly reasons: readonly string[];
}

const IMPACT: Record<State, string> = {
  [STATE.broken]: 'Blocks the merge until the page is fixed.',
  [STATE.changed]: 'Blocks the merge until you approve it.',
  [STATE.approved]: 'Passes the check.',
  [STATE.unchanged]: 'Passes the check.',
};

const pagesIn = (results: readonly Result[], state: State) => [
  ...new Set(results.filter((result) => result.state === state).map((result) => result.page)),
];

export const impactOf = (result: Result): string => IMPACT[result.state];

export const ciVerdict = (results: readonly Result[]): Verdict => {
  const broken = pagesIn(results, STATE.broken);
  const changed = pagesIn(results, STATE.changed);
  const reasons = [
    ...(broken.length === 0
      ? []
      : [
          `Broken: ${broken.join(', ')}. Fix the code and push; approval cannot override a broken page.`,
        ]),
    ...(changed.length === 0
      ? []
      : [
          `Changed: ${changed.join(', ')}. Approve each change you expect, or reject it and fix the code.`,
        ]),
  ];
  const passes = reasons.length === 0;
  return {
    passes,
    title: passes ? 'CI passes. Nothing blocks the merge.' : 'CI fails. The merge is blocked.',
    reasons,
  };
};
