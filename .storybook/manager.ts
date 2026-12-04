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

// Brand mark: a rounded square in the accent with a lower-case "sb", and the name beside it. Drawn as SVG text in the
// system sans, because an <img> cannot load Instrument Sans; textLength keeps the name the same width on every system.
const BRAND_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="168" height="32" viewBox="0 0 168 32">
<rect width="32" height="32" rx="8" fill="${ACCENT}"/>
<text x="16" y="21.5" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="${SURFACE}">sb</text>
<text x="42" y="22" font-family="system-ui, sans-serif" font-size="17" font-weight="600" fill="${TEXT}" textLength="124" lengthAdjust="spacingAndGlyphs">StorybookUI</text>
</svg>`

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'StorybookUI', // the image's alt text and the browser tab title
    brandUrl: 'https://github.com/Syafrianahmad/storybook',
    brandImage: `data:image/svg+xml,${encodeURIComponent(BRAND_SVG)}`,
    brandTarget: '_blank',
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
