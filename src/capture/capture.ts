import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { chromium, type Browser } from 'playwright';

import type { Config } from '@/config/config';
import type { Shot, Side } from '@/shared/types';

interface CaptureOptions {
  readonly config: Config;
  readonly outDir: string;
  readonly side: Side;
}

type Page = Config['pages'][number];
type Viewport = Config['viewports'][number];

interface Target {
  readonly page: Page;
  readonly viewport: Viewport;
}

const NAVIGATION_TIMEOUT_MS = 30_000;

const shotFile = (side: Side, target: Target) =>
  `${side}/${target.page.name}--${target.viewport.name}.png`;

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Pinned settings keep both sides rendering the same way: only the code may differ.
const newContext = (browser: Browser, viewport: Viewport) =>
  browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });

const shoot = async (browser: Browser, run: CaptureOptions & { target: Target }): Promise<Shot> => {
  const { page: target, viewport } = run.target;
  const context = await newContext(browser, viewport);
  const page = await context.newPage();
  const base = { page: target.name, viewport: viewport.name };
  try {
    if (run.config.fixedTime !== undefined) {
      await page.clock.setFixedTime(new Date(run.config.fixedTime));
    }
    const response = await page.goto(new URL(target.path, run.config.url).href, {
      waitUntil: 'load',
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    await page.evaluate('document.fonts.ready.then(() => true)');
    if (target.waitFor !== undefined) {
      await page.locator(target.waitFor).first().waitFor({ state: 'visible' });
    }
    const file = shotFile(run.side, run.target);
    await page.screenshot({
      path: join(run.outDir, file),
      fullPage: true,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      mask: target.mask.map((selector) => page.locator(selector)),
    });
    const messages = await page.consoleMessages();
    const errors = await page.pageErrors();
    return {
      ...base,
      file,
      status: response?.status() ?? null,
      consoleErrors: messages.filter((message) => message.type() === 'error').map((m) => m.text()),
      pageErrors: errors.map((error) => error.message),
      error: null,
    };
  } catch (error) {
    return {
      ...base,
      file: null,
      status: null,
      consoleErrors: [],
      pageErrors: [],
      error: errorText(error),
    };
  } finally {
    await context.close();
  }
};

const targetsOf = (config: Config): readonly Target[] =>
  config.pages.flatMap((page) => config.viewports.map((viewport) => ({ page, viewport })));

export const captureShots = async (options: CaptureOptions): Promise<readonly Shot[]> => {
  await mkdir(join(options.outDir, options.side), { recursive: true });
  const browser = await chromium.launch();
  try {
    return await targetsOf(options.config).reduce<Promise<readonly Shot[]>>(
      async (done, target) => [...(await done), await shoot(browser, { ...options, target })],
      Promise.resolve([]),
    );
  } finally {
    await browser.close();
  }
};
