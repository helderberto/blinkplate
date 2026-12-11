export interface PrRef {
  readonly host: string;
  readonly owner: string;
  readonly repo: string;
  readonly pr: number;
}

export type Gh = (args: readonly string[]) => Promise<string>;
