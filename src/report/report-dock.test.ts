import { renderDock } from './report-dock';

describe('renderDock', () => {
  it('builds the git command flow for a static report', () => {
    const html = renderDock({ trailer: 'Blinkplate-Approved' });

    expect(html).toContain('data-trailer="Blinkplate-Approved"');
    expect(html).toContain('data-status="false"');
    expect(html).toContain('id="command"');
    expect(html).toContain('Approve selected');
    expect(html).toContain('id="projection"');
  });

  it('links the comment in status mode', () => {
    const html = renderDock({ trailer: 't', commentUrl: 'https://github.test/c/5' });

    expect(html).toContain('data-status="true"');
    expect(html).toContain('<a href="https://github.test/c/5">pull request comment</a>');
    expect(html).toContain('Submit decisions');
    expect(html).not.toContain('id="command"');
  });

  it('escapes the trailer', () => {
    expect(renderDock({ trailer: '"><i>' })).not.toContain('<i>');
  });
});
