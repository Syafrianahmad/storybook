// One list of contrast pairs for tokens.test.ts and the Tokens docs page.
// [foreground, background, minimum ratio]. The policy; it does not depend on the colour values.
type Pair = [fg: string, bg: string, min: number]

export const TEXT = 4.5 // WCAG 1.4.3
const NON_TEXT = 3 // WCAG 1.4.11: control borders, focus ring

export const pairs: Pair[] = [
  ['color-text', 'color-bg', TEXT],
  ['color-text', 'color-surface', TEXT],
  ['color-text-muted', 'color-bg', TEXT],
  ['color-text-muted', 'color-surface', TEXT],
  ['color-text', 'color-accent-soft', TEXT], // hover background of secondary buttons and tabs
  ['color-accent', 'color-bg', TEXT], // links and the focus ring sit on the page
  ['color-accent', 'color-surface', TEXT],
  ['color-accent', 'color-accent-soft', TEXT],
  ['color-on-accent', 'color-accent', TEXT],
  ['color-on-accent', 'color-accent-hover', TEXT],
  ['color-on-danger', 'color-danger', TEXT],
  ['color-on-danger', 'color-danger-hover', TEXT],
  ['color-danger', 'color-surface', TEXT],
  ['color-danger', 'color-bg', TEXT], // error text (.tf__error) sits on the page, outside a card
  ['color-danger', 'color-danger-soft', TEXT],
  ['color-success', 'color-surface', TEXT],
  ['color-border-control', 'color-surface', NON_TEXT],
  ['color-border-control', 'color-bg', NON_TEXT],
  ['color-border-control', 'color-accent-soft', NON_TEXT], // a secondary button's border on its hover fill (audit 2026-12-04)
  // Text on highlight or sun uses on-highlight or on-sun only: other text tokens are not checked there and may fall short.
  ['color-on-highlight', 'color-highlight', TEXT], // Active pill, highlight band
  ['color-on-sun', 'color-sun', TEXT], // Paused pill
  ['color-accent', 'color-highlight', NON_TEXT], // focus ring where it falls on the highlight band (highlight card)
  ['color-chart-1', 'color-surface', NON_TEXT], // chart series sit on the card
  ['color-chart-2', 'color-surface', NON_TEXT],
  ['color-chart-3', 'color-surface', NON_TEXT],
  ['color-chart-4', 'color-surface', NON_TEXT],
  // Series that touch in the Dashboard: bars put 1 beside 2, the donut puts 1 beside 3. They must differ by more than hue.
  ['color-chart-1', 'color-chart-2', NON_TEXT],
  ['color-chart-1', 'color-chart-3', NON_TEXT],
]
