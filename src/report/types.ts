import type { Result, State } from '@/shared/types';

export interface ApproveOptions {
  readonly cwd: string;
  readonly dir: string;
  readonly trailer: string;
  readonly body: unknown;
}

export type Outcome =
  | { readonly status: 200; readonly pages: readonly string[]; readonly check?: string }
  | { readonly status: 400; readonly error: string };

export interface PageGroup {
  readonly page: string;
  readonly state: State;
  readonly ratio: number;
  readonly results: readonly Result[];
}

export interface HtmlOptions {
  readonly trailer: string;
  readonly commentUrl?: string | undefined;
}
