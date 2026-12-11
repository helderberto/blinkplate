import { renderModes } from './report-modes';

describe('renderModes', () => {
  it('offers the compare modes in Playwright order, side by side first selected', () => {
    const html = renderModes();
    const names = [...html.matchAll(/data-mode-btn="[^"]+"[^>]*>([^<]+)</g)].map((m) => m[1]);

    expect(names).toEqual(['Diff', 'New', 'Baseline', 'Side by side', 'Slider', 'Blink']);
    expect(html).toMatch(/data-mode-btn="pair"[^>]*aria-pressed="true"/);
    expect(html).toContain('role="group" aria-label="Compare mode"');
  });

  it('has blink controls and a zoom toggle', () => {
    const html = renderModes();

    expect(html).toContain('>Pause<');
    expect(html).toContain('>Hold to compare<');
    expect(html).toContain('class="zoom" aria-pressed="false">100%');
  });
});
