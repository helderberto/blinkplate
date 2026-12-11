import { findProblems } from './health';
import type { Shot } from '@/shared/types';

const healthy: Shot = {
  page: 'home',
  viewport: 'desktop',
  file: 'head/home--desktop.png',
  status: 200,
  pageErrors: [],
  consoleErrors: [],
  error: null,
};

describe('findProblems', () => {
  it('finds none on a healthy page', () => {
    expect(findProblems(healthy, { blank: false, ignoreConsole: [] })).toEqual([]);
  });

  it('reports a navigation error', () => {
    const shot = { ...healthy, file: null, status: null, error: 'Timeout 30000ms exceeded' };

    expect(findProblems(shot, { blank: false, ignoreConsole: [] })).toEqual([
      'Timeout 30000ms exceeded',
    ]);
  });

  it('reports an HTTP error status', () => {
    expect(findProblems({ ...healthy, status: 500 }, { blank: false, ignoreConsole: [] })).toEqual([
      'HTTP 500',
    ]);
  });

  it('reports page errors and console errors', () => {
    const shot = { ...healthy, pageErrors: ['boom'], consoleErrors: ['failed to load'] };

    expect(findProblems(shot, { blank: false, ignoreConsole: [] })).toEqual([
      'Page error: boom',
      'Console error: failed to load',
    ]);
  });

  it('skips console errors the config ignores', () => {
    const shot = { ...healthy, consoleErrors: ['Download the React DevTools', 'real one'] };

    expect(findProblems(shot, { blank: false, ignoreConsole: ['React DevTools'] })).toEqual([
      'Console error: real one',
    ]);
  });

  it('reports a blank page', () => {
    expect(findProblems(healthy, { blank: true, ignoreConsole: [] })).toEqual([
      'Blank page: every pixel is the same colour',
    ]);
  });
});
