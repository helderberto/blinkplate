import { readFile } from 'node:fs/promises';

import { publishImages } from './publish';
import type { AutoImagesOptions } from './types';
import { resolveTarget } from '@/comment/target';

export const autoImages = async (options: AutoImagesOptions): Promise<string | undefined> => {
  try {
    const eventPath = options.env['GITHUB_EVENT_PATH'];
    const event = eventPath ? await readFile(eventPath, 'utf8').catch(() => null) : null;
    const target = resolveTarget({ env: options.env, pr: options.pr, event });
    const url = await publishImages({ target, ...options });
    options.log('Images published for the pull request comment\n');
    return url;
  } catch (error) {
    options.log(`Images not published: ${(error as Error).message}\n`);
    return undefined;
  }
};
