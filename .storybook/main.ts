import type { StorybookConfig } from '@storybook/nextjs';

const config: StorybookConfig = {
  "stories": [
    {
      "directory": "../src/storybook",
      "files": "**/*.stories.@(js|jsx|mjs|ts|tsx)",
      "titlePrefix": "components"
    }
  ],
  "addons": [],
  "framework": {
    "name": "@storybook/nextjs",
    "options": {}
  },
  "staticDirs": [
    "../public"
  ]
};
export default config;