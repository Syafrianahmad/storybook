import type { Preview } from '@storybook/react-vite'
import '@fontsource/instrument-sans/400.css'
import '@fontsource/instrument-sans/500.css'
import '@fontsource/instrument-sans/600.css'
import '@fontsource/dm-mono/400.css'
import '@fontsource/dm-mono/500.css'
import '../src/tokens/tokens.css'
import './preview.css'

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Colour theme',
      toolbar: { title: 'Theme', icon: 'circlehollow', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, { globals, viewMode }) => {
      // A docs page renders many stories at once, so the theme goes on a wrapper per story there.
      // On <html> the story rendered last (a dark one) would recolour all the others.
      if (viewMode === 'docs') {
        delete document.documentElement.dataset.theme
        return (
          <div data-theme={globals.theme} className="docs-theme">
            <Story />
          </div>
        )
      }
      document.documentElement.dataset.theme = globals.theme
      return <Story />
    },
  ],
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },

    a11y: {
      // axe covers only part of WCAG; manual keyboard/screen-reader checks still apply.
      test: 'error'
    }
  },
};

export default preview;