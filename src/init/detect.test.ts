import { detect } from './detect';

const lock = (name: string) => [name];

describe('detect', () => {
  it.each([
    ['pnpm-lock.yaml', 'pnpm', 'pnpm install --frozen-lockfile'],
    ['package-lock.json', 'npm', 'npm ci'],
    ['yarn.lock', 'yarn', 'yarn install --immutable'],
    ['bun.lock', 'bun', 'bun install --frozen-lockfile'],
    ['bun.lockb', 'bun', 'bun install --frozen-lockfile'],
  ])('reads %s as %s', (file, manager, setup) => {
    const result = detect({ files: lock(file), pkg: {} });

    expect(result.manager).toBe(manager);
    expect(result.setup).toBe(setup);
  });

  it('falls back to npm without a lockfile', () => {
    expect(detect({ files: [], pkg: {} }).manager).toBe('npm');
  });

  it.each([
    ['pnpm-lock.yaml', 'pnpm dev'],
    ['package-lock.json', 'npm run dev'],
    ['yarn.lock', 'yarn dev'],
    ['bun.lock', 'bun run dev'],
  ])('uses the run form of the manager for %s', (file, start) => {
    const result = detect({ files: lock(file), pkg: { scripts: { dev: 'x' } } });

    expect(result.start).toBe(start);
    expect(result.startFound).toBe(true);
  });

  it('prefers dev, then start, then preview', () => {
    const scripts = { preview: 'a', start: 'b', dev: 'c' };

    expect(detect({ files: [], pkg: { scripts } }).start).toBe('npm run dev');
    expect(detect({ files: [], pkg: { scripts: { preview: 'a', start: 'b' } } }).start).toBe(
      'npm start',
    );
    expect(detect({ files: [], pkg: { scripts: { preview: 'a' } } }).start).toBe('npm run preview');
  });

  it('leaves a placeholder when no script starts the app', () => {
    const result = detect({ files: [], pkg: { scripts: { build: 'x' } } });

    expect(result.startFound).toBe(false);
    expect(result.start).toContain('replace');
  });

  it.each([
    ['vite --port 4000', 4000],
    ['vite -p 5174', 5174],
    ['PORT=4001 node server.js', 4001],
    ['next dev --port=3100', 3100],
  ])('guesses the port from "%s"', (script, port) => {
    const result = detect({ files: [], pkg: { scripts: { dev: script } } });

    expect(result.url).toBe(`http://localhost:${port}`);
  });

  it.each([
    ['vite', 5173],
    ['next', 3000],
    ['astro', 4321],
  ])('falls back to the %s default port', (dependency, port) => {
    const pkg = { scripts: { dev: dependency }, devDependencies: { [dependency]: '1.0.0' } };

    expect(detect({ files: [], pkg }).url).toBe(`http://localhost:${port}`);
  });

  it('prefers a port in the script over the framework default', () => {
    const pkg = { scripts: { dev: 'vite --port 4000' }, dependencies: { vite: '1.0.0' } };

    expect(detect({ files: [], pkg }).url).toBe('http://localhost:4000');
  });

  it('defaults to port 3000', () => {
    expect(detect({ files: [], pkg: {} }).url).toBe('http://localhost:3000');
  });
});
