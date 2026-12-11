import { readStatusData, writeStatusData } from './data';
import type { StatusData } from './types';
import { it } from '@/test-support';

const data: StatusData = {
  sha: 'abc',
  pages: ['home'],
  broken: [],
  target: {
    owner: 'acme',
    repo: 'web',
    pr: 7,
    apiUrl: 'https://api.github.com',
    commentId: 5,
    commentUrl: 'https://github.test/c/5',
  },
};

describe('status data', () => {
  it('round-trips through status.json', async ({ tempDir }) => {
    await writeStatusData({ dir: tempDir, data });

    expect(await readStatusData(tempDir)).toEqual(data);
  });

  it('reads null when the report was not made with --status', async ({ tempDir }) => {
    expect(await readStatusData(tempDir)).toBeNull();
  });

  it('never stores a token', async ({ tempDir }) => {
    await writeStatusData({ dir: tempDir, data });

    const { readFile } = await import('node:fs/promises');
    expect(await readFile(`${tempDir}/status.json`, 'utf8')).not.toMatch(/token/i);
  });
});
