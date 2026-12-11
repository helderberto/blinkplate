import { publishComment, type CommentOptions } from './comment';
import type { PostedComment } from './github';

interface AutoCommentOptions extends CommentOptions {
  readonly log: (line: string) => boolean;
}

export const autoComment = async ({
  log,
  ...options
}: AutoCommentOptions): Promise<PostedComment | null> => {
  if (!options.env['GITHUB_TOKEN'] && !options.env['GH_TOKEN']) {
    log('Comment skipped: set GITHUB_TOKEN or GH_TOKEN to post the report on the pull request\n');
    return null;
  }
  try {
    const posted = await publishComment(options);
    log('Comment posted on the pull request\n');
    return posted;
  } catch (error) {
    log(`Comment failed: ${(error as Error).message}\n`);
    return null;
  }
};
