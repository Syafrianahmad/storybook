import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming'
import '@fontsource/instrument-sans/400.css'
import '@fontsource/instrument-sans/600.css'

// The manager does not load tokens.css, so these values are copied by hand from the light block of
// src/tokens/tokens.css. When a light colour changes there, change it here too.
const BG = '#F4F3F0' // --cl-color-bg
const SURFACE = '#FFFFFF' // --cl-color-surface
const TEXT = '#1B1A17' // --cl-color-text
const MUTED = '#56524A' // --cl-color-text-muted
const DIVIDER = '#E2DFD8' // --cl-color-divider
const BORDER = '#77726A' // --cl-color-border-control
const ACCENT = '#0E5C4C' // --cl-color-accent

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Component Library',
    colorPrimary: ACCENT,
    colorSecondary: ACCENT,
    appBg: BG,
    appContentBg: SURFACE,
    appBorderColor: DIVIDER,
    appBorderRadius: 12, // --cl-radius-control
    fontBase: "'Instrument Sans', system-ui, sans-serif",
    // The manager does not load DM Mono: importing it adds ~58 KB of inline fonts here, so it uses the system mono. The docs pages use --cl-font-mono.
    fontCode: 'ui-monospace, monospace',
    textColor: TEXT,
    textMutedColor: MUTED,
    barBg: SURFACE,
    barTextColor: MUTED,
    barSelectedColor: ACCENT,
    inputBg: SURFACE,
    inputBorder: BORDER,
    inputTextColor: TEXT,
  }),
})
