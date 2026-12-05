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
  // The tab icon: the mark as SVG, and a 32 px PNG for browsers that do not take an SVG icon.
  "managerHead": (head?: string) =>
    `${head ?? ""}<link rel="icon" type="image/svg+xml" href="./favicon.svg"><link rel="icon" type="image/png" sizes="32x32" href="./favicon-32.png">`,
  // The "Level up" onboarding checklist in the sidebar is for people new to Storybook, not for readers of these docs.
  "features": { "sidebarOnboardingChecklist": false },
  // Storybook sends anonymous usage data from the CLI by default. This project opts out.
  "core": { "disableTelemetry": true }
};
export default config;