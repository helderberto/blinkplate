import { escape } from './report-escape';

describe('escape', () => {
  it('escapes markup characters', () => {
    expect(escape(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
