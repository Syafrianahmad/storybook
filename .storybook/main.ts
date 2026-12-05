import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  "stories": [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  "addons": [
    "@storybook/addon-vitest",
    "@storybook/addon-a11y",
    "@storybook/addon-docs"
  ],
  "framework": "@storybook/react-vite",
  // The brand files (logo, mark, favicon). Storybook takes favicon.svg at the root as the tab icon.
  "staticDirs": [{ "from": "./brand", "to": "/" }],
  // The tab icon: favicon.svg is the mark drawn for 16 px (a 2 px ring, a 1 px gap, an 8 px fill, on whole pixels) and
  // turns light on a dark tab strip (prefers-color-scheme inside the SVG). PNGs at 16 and 32 px for browsers that do not
  // take an SVG icon; the 32 px one is the full mark.
  "managerHead": (head?: string) =>
    `${head ?? ""}<link rel="icon" type="image/svg+xml" href="./favicon.svg"><link rel="icon" type="image/png" sizes="16x16" href="./favicon-16.png"><link rel="icon" type="image/png" sizes="32x32" href="./favicon-32.png">`,
  // The "Level up" onboarding checklist in the sidebar is for people new to Storybook, not for readers of these docs.
  "features": { "sidebarOnboardingChecklist": false },
  // Storybook sends anonymous usage data from the CLI by default. This project opts out.
  "core": { "disableTelemetry": true }
};
export default config;