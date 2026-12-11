import { COMPARE_CSS } from './report-compare-css';
import { REPORT_CSS } from './report-assets';

describe('report styles', () => {
  it('follow the colour scheme with the Overlap palette', () => {
    expect(REPORT_CSS).toContain('color-scheme:light dark');
    expect(REPORT_CSS).toContain('#3A55E8');
    expect(REPORT_CSS).toContain('#FF6A4D');
  });

  it('load no fonts or remote files', () => {
    expect(REPORT_CSS + COMPARE_CSS).not.toMatch(/@font-face|@import|url\(/);
  });

  it('respect reduced motion by not blinking', () => {
    expect(COMPARE_CSS).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*animation:none/);
  });

  it('keep the small screen usable', () => {
    expect(REPORT_CSS).toContain('max-width:900px');
  });
});
