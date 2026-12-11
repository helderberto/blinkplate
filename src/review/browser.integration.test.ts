import { openBrowser } from './browser';

describe('openBrowser', () => {
  it('does not throw when the opener is missing', () => {
    expect(() => {
      openBrowser({ url: 'http://127.0.0.1:1/', env: { PATH: '' }, platform: 'linux' });
    }).not.toThrow();
  });
});
