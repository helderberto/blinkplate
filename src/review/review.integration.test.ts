import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { reviewReport } from './review';
import type { Gh } from './types';
import { writeStatusData } from '@/status/data';
import { freePort, it } from '@/test-support';

const report = async (dir: string, target: boolean) => {
  const folder = join(dir, 'blinkplate-report');
  await mkdir(folder);
  await writeFile(join(folder, 'index.html'), '<html><head></head><body>hi</body></html>');
  if (target) {
    const apiUrl = 'https://api.github.com';
    const data = {
      sha: 'a',
      pages: [],
      broken: [],
      target: { owner: 'acme', repo: 'web', pr: 7, apiUrl, commentId: 1, commentUrl: 'u' },
    };
    await writeStatusData({ dir: folder, data });
  }
};

const start = async ({ tempDir, target, gh }: { tempDir: string; target: string; gh?: Gh }) => {
  const lines: string[] = [];
  const port = await freePort();
  const server = await reviewReport({
    target,
    artifact: 'blinkplate-report',
    port,
    browser: false,
    cwd: tempDir,
    env: {},
    log: (line) => lines.push(line) > 0,
    ...(gh === undefined ? {} : { gh }),
  });
  return { server, lines, url: `http://127.0.0.1:${port}/` };
};

describe('reviewReport', () => {
  it('serves a report folder and says approvals commit to the branch', async ({ tempDir }) => {
    await report(tempDir, false);
    const { server, lines, url } = await start({ tempDir, target: 'blinkplate-report' });

    const body = await (await fetch(url)).text();
    server.close();

    expect(body).toContain('blinkplate-token');
    expect(lines.join('')).toContain(`Report: ${url}`);
    expect(lines.join('')).toContain('Approvals commit to the current branch');
  });

  it('says decisions update the check in status mode', async ({ tempDir }) => {
    await report(tempDir, true);
    const { server, lines } = await start({ tempDir, target: 'blinkplate-report' });
    server.close();

    expect(lines.join('')).toContain('Decisions update the blinkplate check on acme/web#7');
  });

  it('rejects a folder without a report', async ({ tempDir }) => {
    await expect(start({ tempDir, target: 'missing' })).rejects.toThrow(/No report found in/);
  });

  it('downloads the artifact for a pull request url', async ({ tempDir }) => {
    const gh: Gh = async (args) => {
      if (args[0] === 'run') {
        await mkdir(args[6] ?? '', { recursive: true });
        await writeFile(join(args[6] ?? '', 'index.html'), '<html><head></head></html>');
        return '';
      }
      const path = args.find((arg) => arg.startsWith('repos/')) ?? '';
      if (path.endsWith('/pulls/7')) {
        return 'abc';
      }
      if (path.includes('/runs?head_sha=')) {
        return JSON.stringify({ workflow_runs: [{ id: 2, status: 'completed' }] });
      }
      return JSON.stringify({ artifacts: [{ name: 'blinkplate-report', expired: false }] });
    };
    const { server, lines, url } = await start({
      tempDir,
      target: 'https://github.com/acme/web/pull/7',
      gh,
    });

    const response = await fetch(url);
    server.close();

    expect(response.status).toBe(200);
    expect(lines.join('')).toContain(`Report: ${url}`);
  });
});
