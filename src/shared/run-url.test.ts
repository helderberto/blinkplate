import { runUrlFrom } from './run-url';

describe('runUrlFrom', () => {
  it('links the artifacts of the GitHub Actions run', () => {
    expect(
      runUrlFrom({
        GITHUB_SERVER_URL: 'https://github.com',
        GITHUB_REPOSITORY: 'acme/web',
        GITHUB_RUN_ID: '7',
      }),
    ).toBe('https://github.com/acme/web/actions/runs/7#artifacts');
  });

  it('uses the Buildkite build url', () => {
    expect(runUrlFrom({ BUILDKITE_BUILD_URL: 'https://buildkite.com/acme/web/builds/3' })).toBe(
      'https://buildkite.com/acme/web/builds/3',
    );
  });

  it('returns undefined outside CI', () => {
    expect(runUrlFrom({})).toBeUndefined();
  });
});
