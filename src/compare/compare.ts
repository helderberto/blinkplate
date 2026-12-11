import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { PNG } from 'pngjs';

import type { Config } from '@/config/config';
import type { ApprovedPage } from './approval';
import { decide } from './decide';
import { findProblems } from './health';
import { comparePngs, isBlank } from './image';
import type { Result, Shot } from '@/shared/types';

interface CompareOptions {
  readonly outDir: string;
  readonly base: readonly Shot[];
  readonly head: readonly Shot[];
  readonly config: Config;
  readonly manual: ApprovedPage;
}

const readPng = async (outDir: string, file: string | null) =>
  file === null ? null : PNG.sync.read(await readFile(join(outDir, file)));

const writeDiff = async (outDir: string, shot: { file: string; png: PNG }) => {
  await mkdir(join(outDir, 'diff'), { recursive: true });
  await writeFile(join(outDir, shot.file), PNG.sync.write(shot.png));
  return shot.file;
};

const compareOne = async (head: Shot, options: CompareOptions): Promise<Result> => {
  const base = options.base.find(
    (shot) => shot.page === head.page && shot.viewport === head.viewport,
  );
  const headPng = await readPng(options.outDir, head.file);
  const basePng = await readPng(options.outDir, base?.file ?? null);
  const problems = findProblems(head, {
    blank: headPng !== null && isBlank(headPng),
    ignoreConsole: options.config.ignoreConsole,
  });
  const comparison = headPng !== null && basePng !== null ? comparePngs(basePng, headPng) : null;
  const ratio = comparison?.ratio ?? (headPng === null ? 0 : 1);
  const diff =
    comparison !== null && ratio > 0
      ? await writeDiff(options.outDir, {
          file: `diff/${head.page}--${head.viewport}.png`,
          png: comparison.diff,
        })
      : null;
  const verdict = decide(
    { page: head.page, problems, ratio },
    { ...options.config.approve, manual: options.manual },
  );
  return {
    page: head.page,
    viewport: head.viewport,
    ...verdict,
    ratio,
    problems,
    base: base?.file ?? null,
    head: head.file,
    diff,
  };
};

export const compareSides = (options: CompareOptions): Promise<readonly Result[]> =>
  Promise.all(options.head.map((head) => compareOne(head, options)));
