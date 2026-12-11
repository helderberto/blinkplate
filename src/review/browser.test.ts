import { openerFor } from './browser';

describe('openerFor', () => {
  it('uses open on macOS', () => {
    expect(openerFor({ platform: 'darwin', url: 'http://x/' })).toEqual({
      command: 'open',
      args: ['http://x/'],
    });
  });

  it('uses start on Windows', () => {
    expect(openerFor({ platform: 'win32', url: 'http://x/' })).toEqual({
      command: 'cmd',
      args: ['/c', 'start', '""', 'http://x/'],
    });
  });

  it('uses xdg-open elsewhere', () => {
    expect(openerFor({ platform: 'linux', url: 'http://x/' })).toEqual({
      command: 'xdg-open',
      args: ['http://x/'],
    });
  });
});
