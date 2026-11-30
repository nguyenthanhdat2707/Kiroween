import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['e2e/unit/**/*.test.ts'],
    // Full-pipeline property tests (join, pipeline) take 10-15 s each; the 5 s default fails them on CI.
    testTimeout: 60_000,
  },
});
