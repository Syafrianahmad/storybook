import type { Preview } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { DocsContainer } from '@storybook/addon-docs/blocks'
import type { DocsContainerProps } from '@storybook/addon-docs/blocks'
import { create } from 'storybook/theming'
import { ComponentDocs } from '../src/docs/ComponentDocs'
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

// Storybook's docs theme in both themes, copied from tokens.css (as manager.ts is, since this is not CSS).
const DOCS_COMMON = {
  fontBase: "'Instrument Sans', system-ui, sans-serif",
  fontCode: "'DM Mono', ui-monospace, monospace",
  appBorderRadius: 12, // --cl-radius-control
}
const DOCS_LIGHT = create({
  ...DOCS_COMMON,
  base: 'light',
  appBg: '#F4F3F0', // --cl-color-bg
  appContentBg: '#F4F3F0', // --cl-color-bg
  appPreviewBg: '#FFFFFF', // --cl-color-surface
  appBorderColor: '#E2DFD8', // --cl-color-divider
  colorPrimary: '#0E5C4C', // --cl-color-accent
  colorSecondary: '#0E5C4C',
  textColor: '#1B1A17', // --cl-color-text
  textMutedColor: '#56524A', // --cl-color-text-muted
  barBg: '#FFFFFF', // --cl-color-surface
  inputBg: '#FFFFFF',
  inputBorder: '#77726A', // --cl-color-border-control
  inputTextColor: '#1B1A17',
})
const DOCS_DARK = create({
  ...DOCS_COMMON,
  base: 'dark',
  appBg: '#161512', // --cl-color-bg (dark)
  appContentBg: '#161512',
  appPreviewBg: '#1F1E1A', // --cl-color-surface (dark)
  appBorderColor: '#33312B', // --cl-color-divider (dark)
  colorPrimary: '#7FD1B9', // --cl-color-accent (dark)
  colorSecondary: '#7FD1B9',
  textColor: '#F0EEE8', // --cl-color-text (dark)
  textMutedColor: '#AAA599', // --cl-color-text-muted (dark)
  barBg: '#1F1E1A',
  inputBg: '#1F1E1A',
  inputBorder: '#86817A', // --cl-color-border-control (dark)
  inputTextColor: '#F0EEE8',
})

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
        // A short name in the toolbar, so it fits a narrow screen; the colours it stands for at the right of its menu item.
        items: Object.entries(PALETTES).map(([value, palette]) => {
          const [name, colours] = palette.label.split(' (')
          return { value, title: name, right: colours?.replace(/\)$/, '') }
        }),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light', palette: 'default' },
  decorators: [
    (Story, { globals, storyGlobals, viewMode }) => {
      const theme: Theme = globals.theme === 'dark' ? 'dark' : 'light'
      const values = paletteValues(globals.palette, theme)
      // A docs page renders many stories at once, so each story's theme goes on a wrapper of its own.
      if (viewMode === 'docs') {
        // The page around the stories (headings, text, the props table) takes the toolbar's theme: a story with a theme
        // of its own (a ...Dark twin) does not set it, so a dark twin does not turn the whole page dark.
        if (storyGlobals?.theme === undefined) document.documentElement.dataset.theme = theme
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
    options: { storySort: { order: ['Introduction', 'Changelog', 'Foundations', 'Components', 'Templates'] } },
    // The docs pages in the library's own type and colours, in the toolbar's theme: Storybook's own parts (the props
    // table, the story frames' toolbar, the controls) take the light or dark docs theme below; preview.css puts the
    // headings and text on the tokens.
    docs: {
      // Every component's docs page in one order: lead, example, variants, when to use, keyboard, ARIA, props.
      page: ComponentDocs,
      container: ({ children, context }: DocsContainerProps & { children: ReactNode }) => {
        const dark = (context as unknown as { store: { userGlobals: { globals: { theme?: string } } } }).store.userGlobals.globals.theme === 'dark'
        return (
          <DocsContainer context={context} theme={dark ? DOCS_DARK : DOCS_LIGHT}>
            {children}
          </DocsContainer>
        )
      },
    },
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