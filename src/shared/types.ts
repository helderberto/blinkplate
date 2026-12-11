export const STATE = {
  broken: 'broken',
  changed: 'changed',
  approved: 'approved',
  unchanged: 'unchanged',
} as const;

export type State = (typeof STATE)[keyof typeof STATE];

export const APPROVAL = {
  threshold: 'threshold',
  page: 'page',
  manual: 'manual',
} as const;

export type Approval = (typeof APPROVAL)[keyof typeof APPROVAL];

export const SIDE = {
  base: 'base',
  head: 'head',
} as const;

export type Side = (typeof SIDE)[keyof typeof SIDE];

export interface Shot {
  readonly page: string;
  readonly viewport: string;
  readonly file: string | null;
  readonly status: number | null;
  readonly pageErrors: readonly string[];
  readonly consoleErrors: readonly string[];
  readonly error: string | null;
}

export interface Result {
  readonly page: string;
  readonly viewport: string;
  readonly state: State;
  readonly approvedBy: Approval | null;
  readonly ratio: number;
  readonly problems: readonly string[];
  readonly base: string | null;
  readonly head: string | null;
  readonly diff: string | null;
}
