import { headSha } from './sha';

describe('headSha', () => {
  const event = JSON.stringify({ pull_request: { head: { sha: 'head1' } } });

  it('uses the pull request head, not the merge commit GITHUB_SHA', () => {
    expect(headSha({ env: { GITHUB_SHA: 'merge1' }, event })).toBe('head1');
  });

  it('uses BUILDKITE_COMMIT on Buildkite', () => {
    expect(headSha({ env: { BUILDKITE_COMMIT: 'bk1', GITHUB_SHA: 'x' }, event: null })).toBe('bk1');
  });

  it('falls back to GITHUB_SHA for other events', () => {
    expect(headSha({ env: { GITHUB_SHA: 'push1' }, event: '{}' })).toBe('push1');
  });

  it('asks for a commit when none is known', () => {
    expect(() => headSha({ env: {}, event: null })).toThrow(/Commit not found/);
  });
});
