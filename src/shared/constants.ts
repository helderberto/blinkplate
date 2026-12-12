export const EXIT = {
  ok: 0,
  changed: 1,
  error: 2,
} as const;

export const TOKEN_HEADER = 'x-blinkplate-token';
export const TOKEN_META = 'blinkplate-token';

export const APPROVAL_MESSAGE = 'chore: approve visual changes';

export type ExitCode = (typeof EXIT)[keyof typeof EXIT];

export const USAGE = `Usage: blinkplate <command> [options]

Commands:
  run      Capture the baseline and the new version, then compare them
  comment  Post the report to a GitHub pull request as one sticky comment
  decide   Set the blinkplate commit status from a ticked pull request comment (issue_comment event)
  open     Serve the last report
  review   Serve a report folder or a pull request's CI artifact, and approve from it
  init     Write a config, .gitignore entry and CI file for this project

Options for run:
  --base <ref>       Branch or commit to compare against, such as origin/main (required)
  --config <file>    Config file (default: blinkplate.config.json)
  --out <dir>        Report folder (default: blinkplate-report)
  --report-url <url> Where the report is hosted: report.md links to it and to the images
  --no-manual        Ignore manual approval: the commit trailer and BLINKPLATE_APPROVED
  --comment          Also post the report to the pull request when GITHUB_TOKEN or GH_TOKEN is set
  --images           Push changed pages' images to the blinkplate-images branch, so the comment shows them
  --status           Set the blinkplate commit status instead of failing on unapproved changes; needs GITHUB_TOKEN
  --name <name>      Name this app when a repository holds several: check blinkplate/<name>, its own comment

Options for comment:
  --pr <number>      Pull request number (default: from GITHUB_EVENT_PATH or BUILDKITE_PULL_REQUEST)
  --name <name>      Update the comment of this app (the name given to run)
  --out <dir>        Report folder (default: blinkplate-report)

Options for open:
  --config <file>    Config file (default: blinkplate.config.json)
  --out <dir>        Report folder (default: blinkplate-report)
  --port <port>      Port to serve on, or a free one if taken (default: 4173)

Options for review (<folder> or <GitHub pull request URL>):
  --artifact <name>  Artifact to download for a pull request URL (default: blinkplate-report, or blinkplate-report-<name>)
  --name <name>      The app to review: selects the artifact blinkplate-report-<name>
  --port <port>      Port to serve on, or a free one if taken (default: 4173)
  --no-browser       Print the URL without opening the browser

Options for init:
  --ci <name>        github, buildkite or none (default: github)
  --force            Overwrite files that already exist

Exit codes:
  0  no change, or every change approved
  1  a page is broken, or a change is not approved
  2  setup error
`;
