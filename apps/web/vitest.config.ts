import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@seo-platform/db': path.resolve(__dirname, '../../packages/db/src'),
      '@seo-platform/config': path.resolve(__dirname, '../../packages/config/src'),
      '@seo-platform/ui': path.resolve(__dirname, '../../packages/ui/src'),
    },
  },
});
