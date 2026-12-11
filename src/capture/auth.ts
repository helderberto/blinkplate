import { pathToFileURL } from 'node:url';

import type { Browser, Page } from 'playwright';

import { newContext, type StorageState } from './context';
import { DEFAULT_VIEWPORTS, type Config } from '@/config/config';
import { SetupError } from '@/shared/errors';
import type { Side } from '@/shared/types';

interface SignInOptions {
  readonly browser: Browser;
  readonly config: Config;
  readonly script: string;
  readonly side: Side;
}

type AuthScript = (args: { page: Page; baseUrl: string }) => Promise<void>;

export const AUTH_TIMEOUT_MS = 60_000;

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

const withTimeout = <T>(work: Promise<T>, ms: number): Promise<T> =>
  new Promise((resolveWork, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
    work.then(resolveWork, reject).finally(() => clearTimeout(timer));
  });

const loadScript = async (file: string): Promise<AuthScript> => {
  const loaded: { default?: unknown } = await import(pathToFileURL(file).href);
  if (typeof loaded.default !== 'function') {
    throw new Error('the default export must be an async function');
  }
  return loaded.default as AuthScript;
};

export const signIn = async (options: SignInOptions): Promise<StorageState> => {
  const { url, viewports } = options.config;
  const { script } = options;
  const context = await newContext(options.browser, {
    viewport: viewports[0] ?? DEFAULT_VIEWPORTS[0],
  });
  try {
    const run = await loadScript(script);
    const page = await context.newPage();
    await withTimeout(run({ page, baseUrl: url }), AUTH_TIMEOUT_MS);
    return await context.storageState();
  } catch (error) {
    throw new SetupError(`${options.side} sign-in failed in ${script}: ${errorText(error)}`);
  } finally {
    await context.close();
  }
};
