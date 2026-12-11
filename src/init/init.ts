import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { detect, type PackageJson } from './detect';
import { nextSteps, type Ci } from './next-steps';
import { ignoreReport, renderConfig } from './render';
import { renderBuildkite, renderGithub } from './workflows';
import { SetupError } from '@/shared/errors';

export interface InitOptions {
  readonly cwd: string;
  readonly ci: Ci;
  readonly force: boolean;
  readonly log: (line: string) => boolean;
}

const read = (file: string): Promise<string | undefined> =>
  readFile(file, 'utf8').catch(() => undefined);

const readPackage = async (cwd: string): Promise<PackageJson> => {
  const text = await read(join(cwd, 'package.json'));
  if (text === undefined) {
    return {};
  }
  try {
    return JSON.parse(text) as PackageJson;
  } catch {
    throw new SetupError('package.json is not valid JSON');
  }
};

const write = async ({ cwd, path, content }: { cwd: string; path: string; content: string }) => {
  await mkdir(dirname(join(cwd, path)), { recursive: true });
  await writeFile(join(cwd, path), content);
};

export const initCommand = async (options: InitOptions): Promise<void> => {
  const { cwd, ci, force, log } = options;
  const detection = detect({ files: await readdir(cwd), pkg: await readPackage(cwd) });
  const files = [
    { path: 'blinkplate.config.json', content: renderConfig(detection) },
    ...(ci === 'github'
      ? [{ path: '.github/workflows/blinkplate.yml', content: renderGithub(detection.manager) }]
      : []),
    ...(ci === 'buildkite'
      ? [{ path: '.buildkite/blinkplate.yml', content: renderBuildkite(detection.manager) }]
      : []),
  ];
  for (const { path, content } of files) {
    const exists = (await read(join(cwd, path))) !== undefined;
    if (exists && !force) {
      log(`skipped ${path} (exists)\n`);
    } else {
      await write({ cwd, path, content });
      log(`${exists ? 'overwritten' : 'created'} ${path}\n`);
    }
  }
  const existing = await read(join(cwd, '.gitignore'));
  const ignored = ignoreReport(existing);
  if (ignored === undefined) {
    log('skipped .gitignore (exists)\n');
  } else {
    await write({ cwd, path: '.gitignore', content: ignored });
    log(`${existing === undefined ? 'created' : 'updated'} .gitignore\n`);
  }
  log(
    `\nNext steps:\n${nextSteps({ detection, ci })
      .map((step, i) => `  ${i + 1}. ${step}\n`)
      .join('')}`,
  );
};
