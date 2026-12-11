import { fetchReport } from './fetch';
import type { Gh } from './types';
import { it } from '@/test-support';

const ref = { host: 'ghe.acme.test', owner: 'acme', repo: 'web', pr: 5 };

describe('fetchReport', () => {
  it('checks gh, finds the run and downloads the artifact into a temp dir', async () => {
    const calls: string[][] = [];
    const gh: Gh = async (args) => {
      calls.push([...args]);
      const path = args.find((arg) => arg.startsWith('repos/')) ?? '';
      if (path.endsWith('/pulls/5')) {
        return 'abc123';
      }
      if (path.includes('/runs?head_sha=')) {
        return JSON.stringify({ workflow_runs: [{ id: 9, status: 'completed' }] });
      }
      return JSON.stringify({ artifacts: [{ name: 'blinkplate-report', expired: false }] });
    };

    const dir = await fetchReport({ ref, name: 'blinkplate-report', gh });

    const download = calls.find((args) => args[0] === 'run');
    expect(download).toEqual([
      'run',
      'download',
      '9',
      '-n',
      'blinkplate-report',
      '-D',
      dir,
      '-R',
      'ghe.acme.test/acme/web',
    ]);
    expect(calls[0]).toEqual(['--version']);
  });
});
