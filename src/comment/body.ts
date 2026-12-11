export const MARKER = '<!-- blinkplate -->';

interface BodyOptions {
  readonly markdown: string;
  readonly token: string;
  readonly state?: string | undefined;
}

export const renderCommentBody = ({ markdown, token, state }: BodyOptions): string =>
  `${MARKER}\n${markdown.replaceAll(token, '***')}${state === undefined ? '' : `\n${state}`}`;
