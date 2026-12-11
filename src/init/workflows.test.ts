import { renderBuildkite, renderGithub } from './workflows';
import type { ManagerName } from './managers';

describe('renderGithub', () => {
  it('sets up pnpm with the pnpm action and cache', () => {
    const yaml = renderGithub('pnpm');

    expect(yaml).toContain('pnpm/action-setup@');
    expect(yaml).toContain('cache: pnpm');
    expect(yaml).toContain('- run: pnpm install --frozen-lockfile');
    expect(yaml).toContain('- run: pnpm exec playwright install --with-deps chromium');
    expect(yaml).toContain('- run: pnpm blinkplate run --base "origin/$GITHUB_BASE_REF"');
  });

  it.each([
    ['npm', 'npm ci', 'npx playwright install', 'npx blinkplate run'],
    ['yarn', 'yarn install --immutable', 'yarn playwright install', 'yarn blinkplate run'],
  ] as const)('adapts to %s without the pnpm action', (manager, install, playwright, run) => {
    const yaml = renderGithub(manager);

    expect(yaml).not.toContain('pnpm/action-setup');
    expect(yaml).toContain(`cache: ${manager}`);
    expect(yaml).toContain(`- run: ${install}`);
    expect(yaml).toContain(playwright);
    expect(yaml).toContain(run);
  });

  it('sets up bun with the bun action and no node cache', () => {
    const yaml = renderGithub('bun');

    expect(yaml).toContain('oven-sh/setup-bun@');
    expect(yaml).not.toContain('cache:');
    expect(yaml).toContain('- run: bun install --frozen-lockfile');
  });

  it.each(['pnpm', 'npm', 'yarn', 'bun'] satisfies ManagerName[])(
    'keeps the approval label, summary and artifact for %s',
    (manager) => {
      const yaml = renderGithub(manager);

      expect(yaml).toContain('fetch-depth: 0');
      expect(yaml).toContain("'blinkplate-approved'");
      expect(yaml).toContain('GITHUB_STEP_SUMMARY');
      expect(yaml).toContain('actions/upload-artifact@');
    },
  );
});

describe('renderBuildkite', () => {
  it('matches the documented pipeline', () => {
    expect(renderBuildkite('pnpm')).toBe(`steps:
  - label: blinkplate
    command:
      - pnpm install --frozen-lockfile
      - pnpm exec playwright install --with-deps chromium
      - git fetch origin "$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
      - pnpm blinkplate run --base "origin/$BUILDKITE_PULL_REQUEST_BASE_BRANCH"
    artifact_paths: blinkplate-report/**/*
`);
  });

  it('uses npm commands for npm', () => {
    const yaml = renderBuildkite('npm');

    expect(yaml).toContain('- npm ci');
    expect(yaml).toContain('- npx blinkplate run --base');
  });
});
