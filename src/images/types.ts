import type { Target } from '@/comment/target';
import type { Result } from '@/shared/types';

export interface PublishImagesOptions {
  readonly target: Target;
  readonly outDir: string;
  readonly results: readonly Result[];
  readonly name?: string | undefined;
}

export interface Ref {
  readonly ref: string;
  readonly object: { readonly sha: string };
}

export interface TreeEntry {
  readonly path: string;
  readonly mode: '100644';
  readonly type: 'blob';
  readonly sha: string;
}

export interface AutoImagesOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly pr?: string | undefined;
  readonly outDir: string;
  readonly results: readonly Result[];
  readonly name?: string | undefined;
  readonly log: (line: string) => boolean;
}
