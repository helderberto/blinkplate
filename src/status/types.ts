export const CONTEXT = 'blinkplate';

export type CheckState = 'success' | 'failure' | 'pending';

export interface CheckOutcome {
  readonly state: CheckState;
  readonly description: string;
}

export interface Decisions {
  readonly pages: readonly string[];
  readonly broken: readonly string[];
  readonly approved: readonly string[];
  readonly rejected: readonly string[];
}

export interface CommentState {
  readonly sha: string;
  readonly pages: readonly string[];
  readonly broken: readonly string[];
}

export interface StatusTarget {
  readonly owner: string;
  readonly repo: string;
  readonly pr: number;
  readonly apiUrl: string;
  readonly commentId: number;
  readonly commentUrl: string;
}

export interface StatusData extends CommentState {
  readonly target: StatusTarget | null;
}
