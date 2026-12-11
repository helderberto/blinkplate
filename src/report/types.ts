export interface ApproveOptions {
  readonly cwd: string;
  readonly dir: string;
  readonly trailer: string;
  readonly body: unknown;
}

export type Outcome =
  | { readonly status: 200; readonly pages: readonly string[]; readonly check?: string }
  | { readonly status: 400; readonly error: string };
