import type { Gh, PrRef } from './types';
import { SetupError } from '@/shared/errors';

interface FindOptions {
  readonly ref: PrRef;
  readonly name: string;
  readonly gh: Gh;
}

interface Run {
  readonly id: number;
  readonly status: string;
}

interface Artifact {
  readonly name: string;
  readonly expired: boolean;
}

const api = async (path: string, { ref, gh }: Pick<FindOptions, 'ref' | 'gh'>) =>
  gh(['api', '--hostname', ref.host, path]);

const artifactsOf = async (run: Run, options: FindOptions): Promise<readonly Artifact[]> => {
  const { owner, repo } = options.ref;
  const path = `repos/${owner}/${repo}/actions/runs/${run.id}/artifacts?name=${encodeURIComponent(options.name)}`;
  return (JSON.parse(await api(path, options)) as { artifacts: Artifact[] }).artifacts;
};

export const findReportRun = async (options: FindOptions): Promise<number> => {
  const { ref, name } = options;
  const base = `repos/${ref.owner}/${ref.repo}`;
  const sha = (
    await options.gh([
      'api',
      '--hostname',
      ref.host,
      `${base}/pulls/${ref.pr}`,
      '--jq',
      '.head.sha',
    ])
  ).trim();
  const { workflow_runs: runs } = JSON.parse(
    await api(`${base}/actions/runs?head_sha=${sha}&per_page=50`, options),
  ) as { workflow_runs: Run[] };
  if (runs.length === 0) {
    throw new SetupError(`No workflow run yet for ${sha.slice(0, 7)}: wait for CI to start`);
  }
  const done = runs.filter((run) => run.status === 'completed');
  const found = await Promise.all(done.map((run) => artifactsOf(run, options)));
  const usable = done.find((_, index) => found[index]?.some((artifact) => !artifact.expired));
  if (usable !== undefined) {
    return usable.id;
  }
  if (done.length < runs.length) {
    throw new SetupError(
      `The run for ${sha.slice(0, 7)} is still in progress: try again when it ends`,
    );
  }
  if (found.some((list) => list.length > 0)) {
    throw new SetupError(`The "${name}" artifact expired: re-run the workflow to upload it again`);
  }
  throw new SetupError(
    `No artifact named "${name}" on the run for ${sha.slice(0, 7)}: pass --artifact <name>`,
  );
};
