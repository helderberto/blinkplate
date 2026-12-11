import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { initCommand } from './init';
import { it } from '@/test-support';
import { parseConfig } from '@/config/config';

const read = (dir: string, file: string) => readFile(join(dir, file), 'utf8');

const run = (options: { dir: string; ci?: 'github' | 'buildkite' | 'none'; force?: boolean }) => {
  const lines: string[] = [];
  const done = initCommand({
    cwd: options.dir,
    ci: options.ci ?? 'github',
    force: options.force ?? false,
    log: (line) => lines.push(line) > 0,
  }).then(() => lines);
  return done;
};

describe('initCommand', () => {
  it('writes config, gitignore and the github workflow', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'pnpm-lock.yaml'), '');
    await writeFile(
      join(tempDir, 'package.json'),
      JSON.stringify({ scripts: { dev: 'vite' }, devDependencies: { vite: '1' } }),
    );

    const lines = await run({ dir: tempDir });

    const config = parseConfig(JSON.parse(await read(tempDir, 'blinkplate.config.json')));
    expect(config.start).toBe('pnpm dev');
    expect(await read(tempDir, '.gitignore')).toBe('blinkplate-report/\n');
    expect(await read(tempDir, '.github/workflows/blinkplate.yml')).toContain('pnpm/action-setup');
    expect(lines.join('')).toContain('created blinkplate.config.json');
    expect(lines.join('')).toContain('created .github/workflows/blinkplate.yml');
    expect(lines.join('')).toContain('gh label create blinkplate-approved');
  });

  it('writes the buildkite pipeline for --ci buildkite', async ({ tempDir }) => {
    await run({ dir: tempDir, ci: 'buildkite' });

    expect(await read(tempDir, '.buildkite/blinkplate.yml')).toContain('BUILDKITE_PULL_REQUEST');
  });

  it('writes no pipeline for --ci none', async ({ tempDir }) => {
    await run({ dir: tempDir, ci: 'none' });

    await expect(read(tempDir, '.github/workflows/blinkplate.yml')).rejects.toThrow();
    await expect(read(tempDir, '.buildkite/blinkplate.yml')).rejects.toThrow();
  });

  it('appends to an existing gitignore once', async ({ tempDir }) => {
    await writeFile(join(tempDir, '.gitignore'), 'node_modules/\n');

    await run({ dir: tempDir });
    const lines = await run({ dir: tempDir });

    expect(await read(tempDir, '.gitignore')).toBe('node_modules/\nblinkplate-report/\n');
    expect(lines.join('')).toContain('skipped .gitignore (exists)');
  });

  it('skips existing files without --force', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'blinkplate.config.json'), 'mine');
    await mkdir(join(tempDir, '.github/workflows'), { recursive: true });
    await writeFile(join(tempDir, '.github/workflows/blinkplate.yml'), 'mine');

    const lines = await run({ dir: tempDir });

    expect(await read(tempDir, 'blinkplate.config.json')).toBe('mine');
    expect(await read(tempDir, '.github/workflows/blinkplate.yml')).toBe('mine');
    expect(lines.join('')).toContain('skipped blinkplate.config.json (exists)');
  });

  it('overwrites existing files with --force', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'blinkplate.config.json'), 'mine');

    const lines = await run({ dir: tempDir, force: true });

    expect(await read(tempDir, 'blinkplate.config.json')).not.toBe('mine');
    expect(lines.join('')).toContain('overwritten blinkplate.config.json');
  });

  it('says so when no start script exists', async ({ tempDir }) => {
    const lines = await run({ dir: tempDir });

    expect(lines.join('')).toContain('no dev, start or preview');
  });
});
