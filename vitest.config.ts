import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '~': fileURLToPath(new URL('./app', import.meta.url)) },
  },
  test: {
    include: ['app/**/*.spec.ts', 'scripts/**/*.spec.ts', 'server/**/*.spec.ts'],
    environment: 'node',
  },
});
