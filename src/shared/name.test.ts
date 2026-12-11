import { artifactFor, contextFor, markerFor, parseName } from './name';

describe('parseName', () => {
  it('keeps no name as undefined', () => {
    expect(parseName(undefined)).toBeUndefined();
  });

  it('accepts letters, digits, dashes and underscores', () => {
    expect(parseName('web-2_a')).toBe('web-2_a');
  });

  it.each(['', 'a b', 'a/b', 'a:b', '-->'])('rejects %j', (value) => {
    expect(() => parseName(value)).toThrow(/--name/);
  });
});

describe('names', () => {
  it('keeps the defaults without a name', () => {
    expect(contextFor(undefined)).toBe('blinkplate');
    expect(markerFor(undefined)).toBe('<!-- blinkplate -->');
    expect(artifactFor(undefined)).toBe('blinkplate-report');
  });

  it('follows the name', () => {
    expect(contextFor('web')).toBe('blinkplate/web');
    expect(markerFor('web')).toBe('<!-- blinkplate:web -->');
    expect(artifactFor('web')).toBe('blinkplate-report-web');
  });
});
