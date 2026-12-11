import { chromium } from 'playwright';

import { newContext } from './context';
import { it } from '@/test-support';

const viewport = { name: 'desktop', width: 640, height: 400 };

describe('newContext', () => {
  it('pins locale, time zone and viewport', async () => {
    const browser = await chromium.launch();
    const context = await newContext(browser, { viewport });
    const page = await context.newPage();

    const seen = await page.evaluate<string>(
      'navigator.language + " " + Intl.DateTimeFormat().resolvedOptions().timeZone + " " + innerWidth',
    );
    await browser.close();

    expect(seen).toBe('en-US UTC 640');
  });

  it('starts with the cookies of a storage state', async () => {
    const browser = await chromium.launch();
    const storageState = {
      cookies: [
        {
          name: 'session',
          value: 'abc',
          domain: '127.0.0.1',
          path: '/',
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: 'Lax' as const,
        },
      ],
      origins: [],
    };
    const context = await newContext(browser, { viewport, storageState });

    const cookies = await context.cookies();
    await browser.close();

    expect(cookies.map((cookie) => cookie.name)).toEqual(['session']);
  });
});
