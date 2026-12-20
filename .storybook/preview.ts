
import type { Preview } from '@storybook/nextjs';
// The app's Tailwind theme, so stories look like the app (`src/app/layout.tsx` loads the same file).
import '../src/styles/style.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
  },
};

export default preview;