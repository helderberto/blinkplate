import { commentCommand, type CommentOptions } from './comment';

interface AutoCommentOptions extends CommentOptions {
  readonly log: (line: string) => boolean;
}

export const autoComment = async ({ log, ...options }: AutoCommentOptions): Promise<void> => {
  if (!options.env['GITHUB_TOKEN'] && !options.env['GH_TOKEN']) {
    log('Comment skipped: set GITHUB_TOKEN or GH_TOKEN to post the report on the pull request\n');
    return;
  }
  try {
    await commentCommand(options);
    log('Comment posted on the pull request\n');
  } catch (error) {
    log(`Comment failed: ${(error as Error).message}\n`);
  }
};
