import { outcomeOf } from './outcome';

const none = { pages: [], broken: [], approved: [], rejected: [] };

describe('outcomeOf', () => {
  it('fails on a broken page before anything else', () => {
    expect(outcomeOf({ ...none, pages: ['home'], broken: ['cart'], approved: ['home'] })).toEqual({
      state: 'failure',
      description: 'Broken: cart',
    });
  });

  it('fails when a page is rejected', () => {
    expect(outcomeOf({ ...none, pages: ['home', 'pricing'], rejected: ['pricing'] })).toEqual({
      state: 'failure',
      description: 'Rejected: pricing',
    });
  });

  it('waits while changes are undecided', () => {
    expect(outcomeOf({ ...none, pages: ['home', 'pricing'] })).toEqual({
      state: 'pending',
      description: '2 changes await review',
    });
    expect(outcomeOf({ ...none, pages: ['home', 'pricing'], approved: ['home'] })).toEqual({
      state: 'pending',
      description: '1 change awaits review',
    });
  });

  it('passes when every changed page is approved', () => {
    expect(outcomeOf({ ...none, pages: ['home'], approved: ['home'] })).toEqual({
      state: 'success',
      description: 'All changes approved',
    });
  });

  it('passes when nothing changed', () => {
    expect(outcomeOf(none)).toEqual({ state: 'success', description: 'No changes to review' });
  });
});
