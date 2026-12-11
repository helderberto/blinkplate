import { DEFAULT_TRAILER, DEFAULT_VIEWPORTS, parseConfig } from './config';
import { SetupError } from '@/shared/errors';

const minimal = {
  start: 'node server.js',
  url: 'http://127.0.0.1:3000',
  pages: [{ name: 'home', path: '/' }],
};

describe('parseConfig', () => {
  it('fills defaults for a minimal config', () => {
    const config = parseConfig(minimal);

    expect(config.viewports).toEqual(DEFAULT_VIEWPORTS);
    expect(config.pages[0]?.mask).toEqual([]);
    expect(config.approve).toEqual({ maxDiffRatio: 0, pages: [], trailer: DEFAULT_TRAILER });
    expect(config.ignoreConsole).toEqual([]);
  });

  it('keeps approval rules the user sets', () => {
    const config = parseConfig({ ...minimal, approve: { maxDiffRatio: 0.01, pages: ['home'] } });

    expect(config.approve).toEqual({
      maxDiffRatio: 0.01,
      pages: ['home'],
      trailer: DEFAULT_TRAILER,
    });
  });

  it('rejects a config without a start command', () => {
    const rest = { url: minimal.url, pages: minimal.pages };

    expect(() => parseConfig(rest)).toThrow(SetupError);
    expect(() => parseConfig(rest)).toThrow(/start/);
  });

  it('rejects a page path that is not absolute', () => {
    expect(() => parseConfig({ ...minimal, pages: [{ name: 'home', path: 'home' }] })).toThrow(
      /path/,
    );
  });

  it('rejects two pages with the same name', () => {
    const pages = [
      { name: 'home', path: '/' },
      { name: 'home', path: '/other' },
    ];

    expect(() => parseConfig({ ...minimal, pages })).toThrow(/unique/);
  });

  it('rejects unknown keys, so typos fail loudly', () => {
    expect(() => parseConfig({ ...minimal, page: [] })).toThrow(SetupError);
  });
});
