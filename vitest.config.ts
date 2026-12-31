import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts', 'src/commands/types.ts', 'src/scaffolder/types.ts'],
      reporter: ['text', 'lcov', 'html'],
      thresholds: {
        lines: 85,
        statements: 85,
        functions: 90,
        branches: 75,
      },
    },
  },
})
