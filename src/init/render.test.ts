import { detect } from './detect';
import { ignoreReport, renderConfig } from './render';
import { parseConfig } from '@/config/config';

describe('renderConfig', () => {
  it('passes parseConfig with one home page', () => {
    const detection = detect({
      files: ['pnpm-lock.yaml'],
      pkg: { scripts: { dev: 'vite' }, devDependencies: { vite: '1' } },
    });
    const config = parseConfig(JSON.parse(renderConfig(detection)));

    expect(config.setup).toBe('pnpm install --frozen-lockfile');
    expect(config.start).toBe('pnpm dev');
    expect(config.url).toBe('http://localhost:5173');
    expect(config.pages).toEqual([{ name: 'home', path: '/', mask: [], auth: true }]);
  });

  it('passes parseConfig with the start placeholder', () => {
    expect(() =>
      parseConfig(JSON.parse(renderConfig(detect({ files: [], pkg: {} })))),
    ).not.toThrow();
  });

  it('ends with a newline', () => {
    expect(renderConfig(detect({ files: [], pkg: {} })).endsWith('}\n')).toBe(true);
  });
});

describe('ignoreReport', () => {
  it('creates the file content when missing', () => {
    expect(ignoreReport(undefined)).toBe('blinkplate-report/\n');
  });

  it('appends on its own line', () => {
    expect(ignoreReport('node_modules/')).toBe('node_modules/\nblinkplate-report/\n');
    expect(ignoreReport('node_modules/\n')).toBe('node_modules/\nblinkplate-report/\n');
  });

  it('returns undefined when already listed', () => {
    expect(ignoreReport('a\nblinkplate-report/\n')).toBeUndefined();
    expect(ignoreReport('a\n/blinkplate-report\n')).toBeUndefined();
  });
});
