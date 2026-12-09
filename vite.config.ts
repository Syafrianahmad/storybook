/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const dirname = import.meta.dirname;

export default defineConfig({
  plugins: [react()],
  // Library mode: ESM bundle of src/index.ts; React stays a peer, not bundled.
  build: {
    copyPublicDir: false,
    lib: { entry: path.join(dirname, 'src/index.ts'), formats: ['es'], fileName: 'index' },
    rolldownOptions: { external: ['react', 'react/jsx-runtime', 'react-dom'] },
  },
  test: {
    projects: [{
      extends: true,
      test: { name: 'tokens', include: ['src/tokens/**/*.test.ts', 'src/docs/**/*.test.ts'], environment: 'node' },
    }, {
      extends: true,
      plugins: [
      storybookTest({
        configDir: path.join(dirname, '.storybook')
      })],
      test: {
        name: 'storybook',
        // The Dashboard story hit the 15 s default on a busy machine (normally 3.6-6.3 s).
        testTimeout: 30000,
        browser: {
          enabled: true,
          headless: true,
          provider: playwright({}),
          instances: [{
            browser: 'chromium'
          }]
        }
      }
    }]
  }
});