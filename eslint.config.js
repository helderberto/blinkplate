import { nodeBundledApp } from '@helderberto/eslint-config/node-bundled-app';

export default [
  { ignores: ['node_modules/', 'dist/', 'coverage/', '.sandwright/worktrees/', '.claude/'] },
  ...nodeBundledApp,
  {
    // Integration tests take `it` from the tempDir fixture in @/test-support, not from Vitest.
    files: ['**/*.integration.test.ts'],
    rules: {
      'vitest/no-standalone-expect': ['error', { additionalTestBlockFunctions: ['it'] }],
    },
  },
];
