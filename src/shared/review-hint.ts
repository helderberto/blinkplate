interface HintOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly pr: number | undefined;
  readonly name?: string | undefined;
}

export const reviewHintFrom = ({ env, pr, name }: HintOptions): string | undefined => {
  const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, BUILDKITE_BUILD_URL } = env;
  if (GITHUB_SERVER_URL && GITHUB_REPOSITORY && GITHUB_RUN_ID) {
    return pr === undefined
      ? undefined
      : `Or review it locally: \`npx blinkplate review ${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/pull/${pr}${name === undefined ? '' : ` --name ${name}`}\``;
  }
  return BUILDKITE_BUILD_URL
    ? 'Or review it locally: `npx blinkplate review ./blinkplate-report` after downloading the artifact'
    : undefined;
};
