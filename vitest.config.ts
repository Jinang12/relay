import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/**/*.test.tsx', 'src/features/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'crypto',
          environment: 'node',
          testTimeout: 15000,
          include: ['src/lib/crypto/**/*.test.ts', 'tests/api/**/*.test.ts'],
        },
      },
    ],
  },
});
