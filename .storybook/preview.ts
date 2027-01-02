import type { Preview } from '@storybook/nextjs';
import { createElement } from 'react';
import ErrorProvider from '../src/components/providers/ErrorProvider/ErrorProvider';
// The app's Tailwind theme, so stories look like the app (`src/app/layout.tsx` loads the same file).
import '../src/styles/style.css';

const preview: Preview = {
  // The root layout's provider, so components calling `useHandleError()` render.
  decorators: [(Story) => createElement(ErrorProvider, null, createElement(Story))],
  parameters: {
    // ErrorProvider uses the App Router's `next/navigation`.
    nextjs: { appDirectory: true },
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
  },
};

export default preview;
