import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { StatusData } from './types';

const FILE = 'status.json';

interface WriteOptions {
  readonly dir: string;
  readonly data: StatusData;
}

export const writeStatusData = async ({ dir, data }: WriteOptions): Promise<void> => {
  await writeFile(join(dir, FILE), `${JSON.stringify(data, null, 2)}\n`);
};

export const readStatusData = async (dir: string): Promise<StatusData | null> => {
  const text = await readFile(join(dir, FILE), 'utf8').catch(() => null);
  return text === null ? null : (JSON.parse(text) as StatusData);
};
