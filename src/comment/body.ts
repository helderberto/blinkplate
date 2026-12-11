import { markerFor } from '@/shared/name';

interface BodyOptions {
  readonly markdown: string;
  readonly token: string;
  readonly state?: string | undefined;
  readonly name?: string | undefined;
}

export const renderCommentBody = ({ markdown, token, state, name }: BodyOptions): string =>
  `${markerFor(name)}\n${markdown.replaceAll(token, '***')}${state === undefined ? '' : `\n${state}`}`;
