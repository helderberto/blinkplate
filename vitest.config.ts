import { nodeBundledApp } from '@helderberto/vitest-config/node-bundled-app';
import { defineConfig, mergeConfig } from 'vitest/config';

export default mergeConfig(
  nodeBundledApp,
  defineConfig({
    resolve: { tsconfigPaths: true },
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'unit',
            include: ['src/**/*.test.ts'],
            exclude: ['src/**/*.integration.test.ts'],
          },
        },
        {
          // These start real git, servers and Chromium.
          extends: true,
          test: {
            name: 'integration',
            include: ['src/**/*.integration.test.ts'],
            testTimeout: 60_000,
            hookTimeout: 60_000,
          },
        },
      ],
    },
  }),
);
