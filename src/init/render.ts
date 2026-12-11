import type { Detection } from './detect';

const REPORT_DIR = 'blinkplate-report';

export const renderConfig = (detection: Detection): string =>
  `${JSON.stringify(
    {
      setup: detection.setup,
      start: detection.start,
      url: detection.url,
      pages: [{ name: 'home', path: '/' }],
    },
    null,
    2,
  )}\n`;

export const ignoreReport = (existing: string | undefined): string | undefined => {
  if (existing === undefined) {
    return `${REPORT_DIR}/\n`;
  }
  const listed = existing
    .split('\n')
    .map((line) => line.trim().replace(/^\//, '').replace(/\/$/, ''))
    .includes(REPORT_DIR);
  if (listed) {
    return undefined;
  }
  const base = existing.endsWith('\n') || existing === '' ? existing : `${existing}\n`;
  return `${base}${REPORT_DIR}/\n`;
};
