import { SetupError } from '@/shared/errors';

interface ShaOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly event: string | null;
}

const prHead = (event: string | null): string | undefined => {
  try {
    const sha = (JSON.parse(event ?? '{}') as { pull_request?: { head?: { sha?: unknown } } })
      .pull_request?.head?.sha;
    return typeof sha === 'string' ? sha : undefined;
  } catch {
    return undefined;
  }
};

export const headSha = ({ env, event }: ShaOptions): string => {
  const sha = prHead(event) || env['BUILDKITE_COMMIT'] || env['GITHUB_SHA'];
  if (!sha) {
    throw new SetupError('Commit not found: run on a pull_request event or on Buildkite');
  }
  return sha;
};
