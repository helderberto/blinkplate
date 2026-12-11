import type { Shot } from '@/shared/types';

interface HealthOptions {
  readonly blank: boolean;
  readonly ignoreConsole: readonly string[];
}

export const BLANK_PAGE = 'Blank page: every pixel is the same colour';

const isIgnored = (text: string, patterns: readonly string[]) =>
  patterns.some((pattern) => new RegExp(pattern).test(text));

export const findProblems = (shot: Shot, options: HealthOptions): readonly string[] => {
  if (shot.error !== null) {
    return [shot.error];
  }
  return [
    ...(shot.status !== null && shot.status >= 400 ? [`HTTP ${shot.status}`] : []),
    ...shot.pageErrors.map((message) => `Page error: ${message}`),
    ...shot.consoleErrors
      .filter((text) => !isIgnored(text, options.ignoreConsole))
      .map((text) => `Console error: ${text}`),
    ...(options.blank ? [BLANK_PAGE] : []),
  ];
};
