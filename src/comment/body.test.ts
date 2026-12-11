import { MARKER, renderCommentBody } from './body';

describe('renderCommentBody', () => {
  it('starts with the hidden marker followed by the report', () => {
    expect(renderCommentBody({ markdown: '## blinkplate\n', token: 'tok' })).toBe(
      `${MARKER}\n## blinkplate\n`,
    );
  });

  it('never carries the token', () => {
    const body = renderCommentBody({ markdown: 'url https://x?t=ghp_secret', token: 'ghp_secret' });

    expect(body).not.toContain('ghp_secret');
    expect(body).toContain('***');
  });

  it('puts the decision checklist after the report', () => {
    expect(
      renderCommentBody({
        markdown: '## blinkplate\n',
        token: 'tok',
        state: '- [ ] Approve home\n',
      }),
    ).toBe(`${MARKER}\n## blinkplate\n\n- [ ] Approve home\n`);
  });
});
