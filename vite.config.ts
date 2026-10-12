/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const dirname = import.meta.dirname;

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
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
      test: { name: 'tokens', include: ['src/tokens/**/*.test.ts'], environment: 'node' },
    }, {
      extends: true,
      plugins: [
      // The plugin will run tests for the stories defined in your Storybook config
      // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
      storybookTest({
        configDir: path.join(dirname, '.storybook')
      })],
      test: {
        name: 'storybook',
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