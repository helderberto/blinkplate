import type { CommentState } from './types';

const MARKER = /<!-- blinkplate:state (.*?) -->/s;

const lines = (body: string) => body.split(/\r?\n/);

const box = (action: 'Approve' | 'Reject', page: string) => `${action} ${page}`;

const isTicked = (line: string, label: string) =>
  line.trim().toLowerCase() === `- [x] ${label}`.toLowerCase();

const isLabel = (line: string, label: string) =>
  line
    .trim()
    .toLowerCase()
    .replace(/^- \[[ x]\] /, '') === label.toLowerCase();

const strings = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

export const renderState = ({ sha, pages, broken, name }: CommentState): string => {
  const checklist = pages.flatMap((page) => [
    `- [ ] ${box('Approve', page)}`,
    `- [ ] ${box('Reject', page)}`,
  ]);
  const json = JSON.stringify({
    sha,
    pages,
    broken,
    ...(name === undefined ? {} : { name }),
  }).replaceAll('>', '\\u003e');
  const heading =
    pages.length === 0
      ? []
      : [
          '### Your decision',
          '',
          'Tick one box per changed page. The blinkplate check updates within seconds.',
          '',
        ];
  return [...heading, ...checklist, '', `<!-- blinkplate:state ${json} -->`, ''].join('\n');
};

export const parseState = (body: string): CommentState | null => {
  const json = MARKER.exec(body)?.[1];
  if (json === undefined) {
    return null;
  }
  try {
    const { sha, pages, broken = [], name } = JSON.parse(json) as Record<string, unknown>;
    return typeof sha === 'string' && strings(pages) && strings(broken)
      ? { sha, pages, broken, ...(typeof name === 'string' ? { name } : {}) }
      : null;
  } catch {
    return null;
  }
};

interface TickOptions {
  readonly body: string;
  readonly pages: readonly string[];
}

export const parseTicks = ({ body, pages }: TickOptions) => {
  const all = lines(body);
  const ticked = (action: 'Approve' | 'Reject', page: string) =>
    all.some((line) => isTicked(line, box(action, page)));
  const rejected = pages.filter((page) => ticked('Reject', page));
  const approved = pages.filter((page) => ticked('Approve', page) && !rejected.includes(page));
  return { approved, rejected };
};

interface TickBoxesOptions {
  readonly body: string;
  readonly approve: readonly string[];
  readonly reject: readonly string[];
}

interface Mark {
  readonly action: 'Approve' | 'Reject';
  readonly ticked: readonly string[];
  readonly cleared: readonly string[];
}

export const tickBoxes = ({ body, approve, reject }: TickBoxesOptions): string =>
  lines(body)
    .map((line) => {
      const mark = ({ action, ticked, cleared }: Mark) => {
        const on = ticked.find((page) => isLabel(line, box(action, page)));
        const off = cleared.find((page) => isLabel(line, box(action, page)));
        if (on !== undefined) {
          return `- [x] ${box(action, on)}`;
        }
        return off === undefined ? null : `- [ ] ${box(action, off)}`;
      };
      return (
        mark({ action: 'Approve', ticked: approve, cleared: reject }) ??
        mark({ action: 'Reject', ticked: reject, cleared: approve }) ??
        line
      );
    })
    .join('\n');
