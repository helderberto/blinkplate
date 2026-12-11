import { SetupError } from '@/shared/errors';

export interface Target {
  readonly token: string;
  readonly owner: string;
  readonly repo: string;
  readonly pr: number;
  readonly apiUrl: string;
}

interface TargetOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly pr: string | undefined;
  readonly event: string | null;
}

const DEFAULT_API_URL = 'https://api.github.com';

const prFromEvent = (event: string | null): string | undefined => {
  if (event === null) {
    return undefined;
  }
  try {
    const number = (JSON.parse(event) as { pull_request?: { number?: unknown } }).pull_request
      ?.number;
    return typeof number === 'number' ? String(number) : undefined;
  } catch {
    throw new SetupError('GITHUB_EVENT_PATH does not hold valid JSON: pass --pr <number>');
  }
};

const parsePr = (value: string | undefined): number => {
  const pr = Number(value);
  if (value === undefined || !Number.isInteger(pr) || pr < 1) {
    throw new SetupError(
      'Pull request number not found: pass --pr <number>, or run on a pull_request event so GITHUB_EVENT_PATH has it',
    );
  }
  return pr;
};

const GITHUB_URL = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/;

const repositoryFrom = (env: NodeJS.ProcessEnv): string | undefined =>
  env['GITHUB_REPOSITORY'] || GITHUB_URL.exec(env['BUILDKITE_REPO'] ?? '')?.[1];

const buildkitePr = (env: NodeJS.ProcessEnv): string | undefined => {
  const pr = env['BUILDKITE_PULL_REQUEST'];
  return pr && pr !== 'false' ? pr : undefined;
};

export const findPr = ({ env, pr, event }: TargetOptions): number | undefined => {
  try {
    const found = Number(pr ?? prFromEvent(event) ?? buildkitePr(env));
    return Number.isInteger(found) && found > 0 ? found : undefined;
  } catch {
    return undefined;
  }
};

export const resolveTarget = ({ env, pr, event }: TargetOptions): Target => {
  const token = env['GITHUB_TOKEN'] || env['GH_TOKEN'];
  if (!token) {
    throw new SetupError('Set GITHUB_TOKEN (or GH_TOKEN) so blinkplate can post the comment');
  }
  const repository = repositoryFrom(env);
  if (!repository) {
    throw new SetupError(
      'Set GITHUB_REPOSITORY to owner/repo, or run on Buildkite with a GitHub repo',
    );
  }
  const [owner, repo, ...rest] = repository.split('/');
  if (!owner || !repo || rest.length > 0) {
    throw new SetupError(`GITHUB_REPOSITORY must be owner/repo, got "${repository}"`);
  }
  return {
    token,
    owner,
    repo,
    pr: parsePr(pr ?? prFromEvent(event) ?? buildkitePr(env)),
    apiUrl: (env['GITHUB_API_URL'] || DEFAULT_API_URL).replace(/\/+$/, ''),
  };
};
