import { githubToken } from './token';

describe('githubToken', () => {
  it('prefers GITHUB_TOKEN, then GH_TOKEN', () => {
    expect(githubToken({ GITHUB_TOKEN: 'a', GH_TOKEN: 'b' })).toBe('a');
    expect(githubToken({ GH_TOKEN: 'b' })).toBe('b');
  });

  it('asks for a token when none is set and gh is not available', () => {
    expect(() => githubToken({ PATH: '' })).toThrow(/GITHUB_TOKEN/);
  });
});
