import type { Browser, BrowserContext } from 'playwright';

import type { Config } from '@/config/config';

export type Viewport = Config['viewports'][number];
export type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>;

interface ContextOptions {
  readonly viewport: Viewport;
  readonly storageState?: StorageState;
}

// Pinned settings keep both sides rendering the same way: only the code may differ.
export const newContext = (browser: Browser, options: ContextOptions) =>
  browser.newContext({
    viewport: { width: options.viewport.width, height: options.viewport.height },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    ...(options.storageState === undefined ? {} : { storageState: options.storageState }),
  });
