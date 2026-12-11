import { findPr, resolveTarget } from './target';
import { SetupError } from '@/shared/errors';

const env = { GITHUB_TOKEN: 'tok', GITHUB_REPOSITORY: 'acme/web' };

describe('resolveTarget', () => {
  it('reads token, repository and the --pr option', () => {
    expect(resolveTarget({ env, pr: '12', event: null })).toEqual({
      token: 'tok',
      owner: 'acme',
      repo: 'web',
      pr: 12,
      apiUrl: 'https://api.github.com',
    });
  });

  it('falls back to GH_TOKEN', () => {
    const target = resolveTarget({
      env: { GH_TOKEN: 'other', GITHUB_REPOSITORY: 'acme/web' },
      pr: '1',
      event: null,
    });

    expect(target.token).toBe('other');
  });

  it('falls back to the pull request number in the event payload', () => {
    const event = JSON.stringify({ pull_request: { number: 34 } });

    expect(resolveTarget({ env, pr: undefined, event }).pr).toBe(34);
  });

  it('honours GITHUB_API_URL without a trailing slash', () => {
    const target = resolveTarget({
      env: { ...env, GITHUB_API_URL: 'https://ghe.example/api/v3/' },
      pr: '1',
      event: null,
    });

    expect(target.apiUrl).toBe('https://ghe.example/api/v3');
  });

  it.each([
    ['git@github.com:acme/web.git'],
    ['https://github.com/acme/web.git'],
    ['https://github.com/acme/web'],
  ])('reads the Buildkite repository %s and pull request', (url) => {
    const target = resolveTarget({
      env: { GITHUB_TOKEN: 'tok', BUILDKITE_REPO: url, BUILDKITE_PULL_REQUEST: '7' },
      pr: undefined,
      event: null,
    });

    expect(target).toMatchObject({ owner: 'acme', repo: 'web', pr: 7 });
  });

  it('comments on the base repository when the pull request comes from a fork', () => {
    const target = resolveTarget({
      env: {
        GITHUB_TOKEN: 'tok',
        BUILDKITE_REPO: 'git@github.com:acme/web.git',
        BUILDKITE_PULL_REQUEST_REPO: 'git@github.com:fork/web.git',
        BUILDKITE_PULL_REQUEST: '7',
      },
      pr: undefined,
      event: null,
    });

    expect(target.owner).toBe('acme');
  });

  it('fails when the Buildkite build is not a pull request', () => {
    expect(() =>
      resolveTarget({
        env: {
          GITHUB_TOKEN: 'tok',
          BUILDKITE_REPO: 'git@github.com:acme/web.git',
          BUILDKITE_PULL_REQUEST: 'false',
        },
        pr: undefined,
        event: null,
      }),
    ).toThrow('--pr');
  });

  it.each([
    ['token', { GITHUB_REPOSITORY: 'acme/web' }, '1', 'GITHUB_TOKEN'],
    ['repository', { GITHUB_TOKEN: 'tok' }, '1', 'GITHUB_REPOSITORY'],
    ['malformed repository', { ...env, GITHUB_REPOSITORY: 'nope' }, '1', 'owner/repo'],
    ['pull request', env, undefined, '--pr'],
    ['invalid pull request', env, 'abc', '--pr'],
  ])('fails with a setup error when the %s is missing', (_name, vars, pr, hint) => {
    expect(() => resolveTarget({ env: vars, pr, event: null })).toThrow(SetupError);
    expect(() => resolveTarget({ env: vars, pr, event: null })).toThrow(hint);
  });

  it('fails with a setup error on an unreadable event payload', () => {
    expect(() => resolveTarget({ env, pr: undefined, event: 'not json' })).toThrow(SetupError);
  });
});

describe('findPr', () => {
  it('reads --pr, then the event, then Buildkite', () => {
    const event = JSON.stringify({ pull_request: { number: 34 } });

    expect(findPr({ env: {}, pr: '12', event })).toBe(12);
    expect(findPr({ env: {}, pr: undefined, event })).toBe(34);
    expect(findPr({ env: { BUILDKITE_PULL_REQUEST: '9' }, pr: undefined, event: null })).toBe(9);
  });

  it('returns undefined instead of throwing when there is none', () => {
    expect(findPr({ env: {}, pr: undefined, event: null })).toBeUndefined();
    expect(findPr({ env: {}, pr: undefined, event: 'not json' })).toBeUndefined();
  });
});
