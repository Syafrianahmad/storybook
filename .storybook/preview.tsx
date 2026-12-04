import type { Preview } from '@storybook/react-vite'
import '@fontsource/instrument-sans/400.css'
import '@fontsource/instrument-sans/500.css'
import '@fontsource/instrument-sans/600.css'
import '@fontsource/dm-mono/400.css'
import '@fontsource/dm-mono/500.css'
import '../src/tokens/tokens.css'
import './preview.css'
import { cssVars, PALETTES, PALETTE_TOKENS, type PaletteName } from '../src/tokens/palettes'

type Theme = 'light' | 'dark'

const isPalette = (name: unknown): name is PaletteName => typeof name === 'string' && Object.hasOwn(PALETTES, name)

// The palette's colours for the active theme, as name: value. `default` has none, so tokens.css applies.
const paletteValues = (name: unknown, theme: Theme): Record<string, string> =>
  isPalette(name) ? PALETTES[name][theme] : {}

// Inline on <html> beats tokens.css, dark block included. Clearing first drops the previous palette's colours.
const setRootPalette = (values: Record<string, string>) => {
  const style = document.documentElement.style
  for (const token of PALETTE_TOKENS) style.removeProperty(`--${token}`)
  for (const [name, value] of Object.entries(values)) style.setProperty(`--${name}`, value)
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Colour theme',
      toolbar: { title: 'Theme', icon: 'circlehollow', items: ['light', 'dark'], dynamicTitle: true },
    },
    palette: {
      description: 'Colour palette (docs only, changes colours only)',
      toolbar: {
        title: 'Palette',
        icon: 'paintbrush',
        items: Object.entries(PALETTES).map(([value, palette]) => ({ value, title: palette.label })),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light', palette: 'default' },
  decorators: [
    (Story, { globals, viewMode }) => {
      const theme: Theme = globals.theme === 'dark' ? 'dark' : 'light'
      const values = paletteValues(globals.palette, theme)
      // A docs page renders many stories at once, so the theme goes on a wrapper per story there.
      // On <html> the story rendered last (a dark one) would recolour all the others.
      if (viewMode === 'docs') {
        delete document.documentElement.dataset.theme
        setRootPalette({})
        return (
          <div data-theme={globals.theme} className="docs-theme" style={cssVars(values)}>
            <Story />
          </div>
        )
      }
      document.documentElement.dataset.theme = globals.theme
      setRootPalette(values)
      return <Story />
    },
  ],
  parameters: {
    // Introduction (src/docs/Introduction.mdx) first, then the tokens, the components and the page templates.
    options: { storySort: { order: ['Introduction', 'Foundations', 'Components', 'Templates'] } },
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