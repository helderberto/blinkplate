import { parseState, parseTicks, renderState, tickBoxes } from './state';

const data = { sha: 'abc123', pages: ['home', 'pricing'], broken: [] };

describe('renderState', () => {
  it('lists an Approve and a Reject box per page, then the hidden marker', () => {
    const text = renderState(data);

    expect(text).toContain('- [ ] Approve home\n- [ ] Reject home\n');
    expect(text).toContain('- [ ] Approve pricing\n- [ ] Reject pricing\n');
    expect(text.trimEnd().endsWith('-->')).toBe(true);
  });

  it('round-trips through parseState', () => {
    expect(parseState(`intro\n${renderState(data)}`)).toEqual(data);
  });

  it('keeps a page name that holds the comment terminator inside the marker', () => {
    const tricky = { sha: 'abc', pages: ['a --> b'], broken: [] };

    expect(parseState(renderState(tricky))).toEqual(tricky);
  });
});

describe('named state', () => {
  it('round-trips the name', () => {
    const named = { ...data, name: 'web' };

    expect(parseState(renderState(named))).toEqual(named);
  });

  it('leaves the name out of an unnamed state', () => {
    expect(renderState(data)).not.toContain('name');
    expect(parseState(renderState(data))).not.toHaveProperty('name');
  });
});

describe('parseState', () => {
  it('returns null without a marker or with a malformed one', () => {
    expect(parseState('just a comment')).toBeNull();
    expect(parseState('<!-- blinkplate:state {nope -->')).toBeNull();
    expect(parseState('<!-- blinkplate:state {"sha":1,"pages":[]} -->')).toBeNull();
  });

  it('defaults broken to an empty list', () => {
    expect(parseState('<!-- blinkplate:state {"sha":"a","pages":["x"]} -->')).toEqual({
      sha: 'a',
      pages: ['x'],
      broken: [],
    });
  });
});

describe('parseTicks', () => {
  it('reads ticked boxes, even with CRLF line endings', () => {
    const body = renderState(data)
      .replace('- [ ] Approve home', '- [x] Approve home')
      .replace('- [ ] Reject pricing', '- [X] Reject pricing')
      .replaceAll('\n', '\r\n');

    expect(parseTicks({ body, pages: data.pages })).toEqual({
      approved: ['home'],
      rejected: ['pricing'],
    });
  });

  it('lets Reject win when both boxes are ticked', () => {
    const body = renderState(data)
      .replace('- [ ] Approve home', '- [x] Approve home')
      .replace('- [ ] Reject home', '- [x] Reject home');

    expect(parseTicks({ body, pages: data.pages })).toEqual({
      approved: [],
      rejected: ['home'],
    });
  });
});

describe('tickBoxes', () => {
  it('ticks the chosen boxes and unticks the opposite ones', () => {
    const start = tickBoxes({ body: renderState(data), approve: [], reject: ['home'] });

    const next = tickBoxes({ body: start, approve: ['home', 'pricing'], reject: [] });

    expect(parseTicks({ body: next, pages: data.pages })).toEqual({
      approved: ['home', 'pricing'],
      rejected: [],
    });
  });
});
