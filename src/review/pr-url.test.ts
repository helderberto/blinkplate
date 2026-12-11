import { parsePrUrl } from './pr-url';

describe('parsePrUrl', () => {
  it('parses a github.com pull request url', () => {
    expect(parsePrUrl('https://github.com/acme/web/pull/12')).toEqual({
      host: 'github.com',
      owner: 'acme',
      repo: 'web',
      pr: 12,
    });
  });

  it('accepts an enterprise host, a trailing slash and a files tab', () => {
    expect(parsePrUrl('https://ghe.acme.test/acme/web/pull/3/files')).toEqual({
      host: 'ghe.acme.test',
      owner: 'acme',
      repo: 'web',
      pr: 3,
    });
  });

  it('returns null for a folder or another url', () => {
    expect(parsePrUrl('./blinkplate-report')).toBeNull();
    expect(parsePrUrl('https://github.com/acme/web/issues/3')).toBeNull();
    expect(parsePrUrl('https://github.com/acme/web/pull/x')).toBeNull();
  });
});
