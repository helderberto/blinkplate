import { approvedPages, NOT_APPROVED } from './approval';

describe('approvedPages', () => {
  it.each(['yes', 'all', '1', 'YES', ' All '])('approves every page for %j', (value) => {
    expect(approvedPages([value])('home')).toBe(true);
    expect(approvedPages([value])('pricing')).toBe(true);
  });

  it('approves only the listed pages', () => {
    const approved = approvedPages(['home, pricing']);

    expect(approved('home')).toBe(true);
    expect(approved('pricing')).toBe(true);
    expect(approved('about')).toBe(false);
  });

  it('unions several values', () => {
    const approved = approvedPages(['home', 'pricing,about']);

    expect(['home', 'pricing', 'about'].every(approved)).toBe(true);
    expect(approved('contact')).toBe(false);
  });

  it('lets one approve-all value cover every page', () => {
    expect(approvedPages(['home', 'yes'])('about')).toBe(true);
  });

  it('approves nothing without values or with empty ones', () => {
    expect(approvedPages([])('home')).toBe(false);
    expect(approvedPages(['', ' , '])('home')).toBe(false);
    expect(NOT_APPROVED('home')).toBe(false);
  });
});
