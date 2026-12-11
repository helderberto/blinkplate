import { renderBar } from './report-bar';
import { STATE, type Result } from '@/shared/types';

const changed: Result = {
  page: 'pricing',
  viewport: 'desktop',
  state: STATE.changed,
  approvedBy: null,
  ratio: 0.05,
  problems: [],
  base: null,
  head: null,
  diff: null,
};

describe('renderBar', () => {
  it('shows the Overlap mark inline and the name', () => {
    const html = renderBar([changed], { trailer: 't' });

    expect(html).toContain('<svg');
    expect(html).toContain('blinkplate');
    expect(html).not.toContain('<img');
  });

  it('blocks the merge with the reasons in a popover', () => {
    const html = renderBar([changed], { trailer: 't' });

    expect(html).toContain('Merge blocked');
    expect(html).toContain('Changed: pricing.');
    expect(html).toContain('exits with code 1');
  });

  it('is ready to merge when nothing blocks', () => {
    const html = renderBar([{ ...changed, state: STATE.unchanged }], { trailer: 't' });

    expect(html).toContain('Ready to merge');
    expect(html).toContain('exits with code 0');
  });

  it('describes the status in status mode', () => {
    const html = renderBar([changed], { trailer: 't', commentUrl: 'https://x.test' });

    expect(html).toContain('The blinkplate status stays pending or red');
  });
});
