import { findReportRun } from './find-run';
import type { Gh, PrRef } from './types';
import { SetupError } from '@/shared/errors';

const ref: PrRef = { host: 'github.com', owner: 'acme', repo: 'web', pr: 5 };

interface FakeRun {
  readonly id: number;
  readonly status: string;
  readonly artifacts?: readonly { name: string; expired: boolean }[];
}

const fakeGh =
  (runs: readonly FakeRun[]): Gh =>
  async (args) => {
    const path = args.find((arg) => arg.startsWith('repos/')) ?? '';
    if (path === 'repos/acme/web/pulls/5') {
      return 'abc123\n';
    }
    if (path.startsWith('repos/acme/web/actions/runs?head_sha=abc123')) {
      return JSON.stringify({
        workflow_runs: runs.map(({ id, status }) => ({ id, status })),
      });
    }
    const run = runs.find((candidate) =>
      path.startsWith(`repos/acme/web/actions/runs/${candidate.id}/artifacts`),
    );
    return JSON.stringify({ artifacts: run?.artifacts ?? [] });
  };

const find = (runs: readonly FakeRun[], name = 'blinkplate-report') =>
  findReportRun({ ref, name, gh: fakeGh(runs) });

const fresh = [{ name: 'blinkplate-report', expired: false }];

describe('findReportRun', () => {
  it('picks the newest completed run that has the artifact', async () => {
    const id = await find([
      { id: 3, status: 'completed' },
      { id: 2, status: 'completed', artifacts: fresh },
      { id: 1, status: 'completed', artifacts: fresh },
    ]);

    expect(id).toBe(2);
  });

  it('says when there is no run for the commit yet', async () => {
    await expect(find([])).rejects.toThrow(/No workflow run yet for abc123/);
  });

  it('says when the run is still in progress', async () => {
    await expect(find([{ id: 1, status: 'in_progress' }])).rejects.toThrow(/still in progress/);
  });

  it('says when the artifact expired', async () => {
    await expect(
      find([
        { id: 1, status: 'completed', artifacts: [{ name: 'blinkplate-report', expired: true }] },
      ]),
    ).rejects.toThrow(/expired/);
  });

  it('names the artifact it looked for', async () => {
    const error = await find([{ id: 1, status: 'completed' }], 'custom').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SetupError);
    expect((error as Error).message).toMatch(/No artifact named "custom"/);
  });
});
