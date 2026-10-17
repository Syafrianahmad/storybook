# Component Library

An accessible React component library documented in Storybook and meant to be published to npm (not published yet: `private` in `package.json`). Accessibility is the product, so the language below names the things that keep it accessible.

## Language

**Token**:
A named design value exposed as a CSS custom property with the `--cl-` prefix, such as `--cl-color-accent`.
_Avoid_: design variable, CSS variable, theme variable

**Theme**:
The full set of colour Token values for one appearance, either light or dark, selected by `data-theme` on any ancestor of a component.
_Avoid_: mode, skin

**Palette**:
A named set of colour Token values that the Storybook toolbar applies over the Theme. It changes colours only, and it is docs only: not in the package. `default` is `tokens.css`; the other palettes are in `src/tokens/palettes.ts`.
_Avoid_: theme, colour scheme

**Pairing**:
A foreground colour Token drawn on a background colour Token, with a minimum contrast ratio it must meet in every Theme. The list lives in `src/tokens/pairs.ts`; `tokens.test.ts` checks it.
_Avoid_: combination, colour match

**Contrast floor**:
The minimum ratio a Pairing must reach: 4.5 for text, 3 for control borders, the focus ring and chart colours.
_Avoid_: contrast target, contrast level

**Template**:
A page example built from our components, shown in Storybook only (for example `Templates/Dashboard`), not part of the package.
_Avoid_: demo app, page kit
