import { renderHtml } from './report-html';
import { STATE, type Result } from '@/shared/types';

const changed: Result = {
  page: 'pricing',
  viewport: 'mobile',
  state: STATE.changed,
  approvedBy: null,
  ratio: 0.05,
  problems: [],
  base: 'base/pricing--mobile.png',
  head: 'head/pricing--mobile.png',
  diff: 'diff/pricing--mobile.png',
};

const OPTIONS = { trailer: 'Blinkplate-Approved' };

describe('renderHtml', () => {
  it('shows the baseline, the new version and the diff of a change', () => {
    const html = renderHtml([changed], OPTIONS);

    expect(html).toContain('src="base/pricing--mobile.png"');
    expect(html).toContain('src="head/pricing--mobile.png"');
    expect(html).toContain('src="diff/pricing--mobile.png"');
  });

  it('counts each state in the header', () => {
    const html = renderHtml([changed, { ...changed, page: 'home', state: STATE.broken }], OPTIONS);

    expect(html).toMatch(/<li class="stat broken"><b>1<\/b> broken<small>always fails CI<\/small>/);
    expect(html).toMatch(/<li class="stat changed"><b>1<\/b> changed<small>fails until approved/);
    expect(html).toMatch(/<li class="stat unchanged"><b>0<\/b> unchanged<small>passes/);
  });

  it('opens with the CI verdict and its reasons', () => {
    const html = renderHtml([changed], OPTIONS);

    expect(html).toContain('CI fails. The merge is blocked.');
    expect(html).toContain('Changed: pricing.');
  });

  it('says what each capture does to CI and offers approve or reject on a change', () => {
    const html = renderHtml([changed], OPTIONS);

    expect(html).toContain('Blocks the merge until you approve it.');
    expect(html).toContain(
      '<button type="button" class="reject" data-page="pricing" aria-pressed="false" aria-label="Reject pricing">Reject</button>',
    );
  });

  it('escapes text that comes from the page', () => {
    const html = renderHtml(
      [{ ...changed, state: STATE.broken, problems: ['Page error: <img src=x onerror=alert(1)>'] }],
      OPTIONS,
    );

    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('folds unchanged pages away', () => {
    const html = renderHtml(
      [{ ...changed, page: 'home', state: STATE.unchanged, diff: null }],
      OPTIONS,
    );

    expect(html).toMatch(/<details[^>]*>\s*<summary>1 unchanged<\/summary>/);
  });

  it('gives each changed page a labelled checkbox and an approve action', () => {
    const html = renderHtml([changed], OPTIONS);

    expect(html).toMatch(
      /<label[^>]*><input type="checkbox" data-page="pricing"[^>]*> Approve pricing<\/label>/,
    );
    expect(html).toContain('Approve selected');
    expect(html).toContain('data-trailer="Blinkplate-Approved"');
  });

  it('offers no approval for pages that are broken, approved or unchanged', () => {
    const others = [STATE.broken, STATE.approved, STATE.unchanged].map((state) => ({
      ...changed,
      state,
    }));

    const html = renderHtml(others, OPTIONS);

    expect(html).not.toContain('type="checkbox"');
    expect(html).not.toContain('Approve selected');
  });

  it('escapes the page name in the checkbox and the trailer in the toolbar', () => {
    const html = renderHtml([{ ...changed, page: '"><b>x' }], { trailer: '"><i>' });

    expect(html).not.toContain('<b>x');
    expect(html).not.toContain('<i>');
  });

  describe('in status mode', () => {
    const status = { ...OPTIONS, commentUrl: 'https://github.test/c/5' };

    it('links to the pull request comment instead of building a git command', () => {
      const html = renderHtml([changed], status);

      expect(html).toContain('data-status="true"');
      expect(html).toContain('<a href="https://github.test/c/5">pull request comment</a>');
      expect(html).not.toContain('id="command"');
      expect(html).toContain('Submit decisions');
    });

    it('describes the status, not the exit code', () => {
      const html = renderHtml([changed], status);

      expect(html).toContain('The blinkplate status stays pending or red');
      expect(html).not.toContain('exits with code');
    });

    it('keeps the git command flow without a comment', () => {
      const html = renderHtml([changed], OPTIONS);

      expect(html).toContain('data-status="false"');
      expect(html).toContain('id="command"');
    });
  });
});
