import { MANAGERS, type ManagerName } from './managers';

const CHECKOUT = 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1';
const PNPM = 'pnpm/action-setup@ea17c68df8912ef543352723c149a84f56e3d413 # v6.1.0';
const NODE = 'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0';
const BUN = 'oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.2.0';
const UPLOAD = 'actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2';

const setupSteps = (manager: ManagerName): string => {
  if (manager === 'bun') {
    return `      - uses: ${BUN}\n`;
  }
  const pnpm = manager === 'pnpm' ? `      - uses: ${PNPM}\n` : '';
  return `${pnpm}      - uses: ${NODE}
        with:
          node-version: lts/*
          cache: ${manager}
`;
};

export const renderGithub = (manager: ManagerName): string => {
  const { install, exec, bin } = MANAGERS[manager];
  return `name: blinkplate

on:
  pull_request:
    types: [opened, synchronize, reopened, labeled, unlabeled]

permissions:
  contents: read

jobs:
  blinkplate:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: ${CHECKOUT}
        with:
          fetch-depth: 0
          persist-credentials: false
${setupSteps(manager)}      - run: ${install}
      - run: ${exec} playwright install --with-deps chromium
      - run: ${bin} blinkplate run --base "origin/$GITHUB_BASE_REF"
        env:
          BLINKPLATE_APPROVED: \${{ contains(github.event.pull_request.labels.*.name, 'blinkplate-approved') && '1' || '' }}
      - if: always()
        run: cat blinkplate-report/report.md >> "$GITHUB_STEP_SUMMARY"
      - if: always()
        uses: ${UPLOAD}
        with:
          name: blinkplate-report
          path: blinkplate-report
`;
};

export const renderBuildkite = (manager: ManagerName): string => {
  const { install, exec, bin } = MANAGERS[manager];
  return `steps:
  - label: blinkplate
    command:
      - ${install}
      - ${exec} playwright install --with-deps chromium
      - git fetch origin "$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
      - ${bin} blinkplate run --base "origin/$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
    artifact_paths: blinkplate-report/**/*
`;
};
