import { reviewHintFrom } from './review-hint';

describe('reviewHintFrom', () => {
  it('gives the pull request url command on GitHub', () => {
    expect(
      reviewHintFrom({
        env: {
          GITHUB_SERVER_URL: 'https://github.com',
          GITHUB_REPOSITORY: 'acme/web',
          GITHUB_RUN_ID: '7',
        },
        pr: 12,
      }),
    ).toBe('Or review it locally: `npx blinkplate review https://github.com/acme/web/pull/12`');
  });

  it('adds --name for a named run', () => {
    expect(
      reviewHintFrom({
        env: {
          GITHUB_SERVER_URL: 'https://github.com',
          GITHUB_REPOSITORY: 'acme/web',
          GITHUB_RUN_ID: '7',
        },
        pr: 12,
        name: 'web',
      }),
    ).toBe(
      'Or review it locally: `npx blinkplate review https://github.com/acme/web/pull/12 --name web`',
    );
  });

  it('gives no hint on GitHub without a pull request', () => {
    expect(
      reviewHintFrom({
        env: {
          GITHUB_SERVER_URL: 'https://github.com',
          GITHUB_REPOSITORY: 'acme/web',
          GITHUB_RUN_ID: '7',
        },
        pr: undefined,
      }),
    ).toBeUndefined();
  });

  it('gives the folder command on Buildkite', () => {
    expect(
      reviewHintFrom({ env: { BUILDKITE_BUILD_URL: 'https://buildkite.com/a/b/builds/1' }, pr: 3 }),
    ).toBe(
      'Or review it locally: `npx blinkplate review ./blinkplate-report` after downloading the artifact',
    );
  });

  it('gives no hint outside CI', () => {
    expect(reviewHintFrom({ env: {}, pr: 3 })).toBeUndefined();
  });
});
