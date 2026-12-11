export const MARKER = '<!-- blinkplate -->';

interface BodyOptions {
  readonly markdown: string;
  readonly token: string;
}

export const renderCommentBody = ({ markdown, token }: BodyOptions): string =>
  `${MARKER}\n${markdown.replaceAll(token, '***')}`;
