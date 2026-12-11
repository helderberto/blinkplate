import { chmod, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ensureGh, ghRunner } from './gh';
import { SetupError } from '@/shared/errors';
import { it } from '@/test-support';

const fakeGh = async (dir: string, script: string) => {
  await writeFile(join(dir, 'gh'), `#!/bin/sh\n${script}\n`);
  await chmod(join(dir, 'gh'), 0o755);
  return { PATH: `${dir}:/usr/bin:/bin` };
};

describe('ghRunner', () => {
  it('returns stdout', async ({ tempDir }) => {
    const gh = ghRunner(await fakeGh(tempDir, 'echo "args: $*"'));

    expect(await gh(['api', 'x'])).toBe('args: api x\n');
  });

  it('turns a failure into a SetupError with the gh message', async ({ tempDir }) => {
    const gh = ghRunner(await fakeGh(tempDir, 'echo boom >&2; exit 1'));

    await expect(gh(['api', 'x'])).rejects.toThrow(/boom/);
  });
});

describe('ensureGh', () => {
  it('errors clearly when gh is missing', async ({ tempDir }) => {
    const gh = ghRunner({ PATH: tempDir });

    await expect(ensureGh({ host: 'github.com', gh })).rejects.toThrow(/gh CLI not found/);
  });

  it('errors clearly when gh is not logged in', async ({ tempDir }) => {
    const gh = ghRunner(await fakeGh(tempDir, '[ "$1" = auth ] && exit 1; exit 0'));
    const error = await ensureGh({ host: 'github.com', gh }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SetupError);
    expect((error as Error).message).toMatch(/gh auth login --hostname github.com/);
  });

  it('passes when gh is logged in', async ({ tempDir }) => {
    const gh = ghRunner(await fakeGh(tempDir, 'exit 0'));

    await expect(ensureGh({ host: 'github.com', gh })).resolves.toBeUndefined();
  });
});
