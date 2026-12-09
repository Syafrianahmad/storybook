# Code style

There is no formatter configured. The rules below describe what `src/` already does and what ESLint and `tsc` enforce. Match the surrounding code.

## Enforced by tools

- **ESLint** (flat config): `@eslint/js` recommended, `typescript-eslint` recommended, `react-hooks`, `react-refresh` (Vite). Run `npm run lint`.
- **TypeScript** (`tsconfig.app.json`): `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `moduleResolution: bundler`.
  - `verbatimModuleSyntax`: type-only imports use `import type`.
  - `erasableSyntaxOnly`: no `enum`, `namespace` or constructor parameter properties. Use string unions and plain objects.

## TypeScript

- `type` aliases for props, not `interface`. Components that forward native props use `ComponentPropsWithRef<'button'>` (or `'input'`) intersected with their own props, so `ref` is typed: Button, TextField, Checkbox. The others take only their own props.
- Variants are string literal unions: `'primary' | 'secondary' | 'danger'`.
- Components are named function declarations with destructured props. Named exports only, no default exports.
- Export the props type next to the component and re-export both from `src/index.ts`.
- Avoid `any` and non-null `!` unless a comment says why.
- Document a prop with a `/** ... */` comment when its meaning is not obvious. Storybook reads it.

## React

- Hooks follow the lint rules. Use `useId` for ids that link elements (label and input, tab and panel).
- Controlled by the consumer where the state is theirs (`Dialog` `open`, `TextField` `error`). Where the choice can be either, take `value` and `defaultValue` (`Tabs`, `RadioGroup`): with `value` the app owns it, without it the component does. Own state only where the component owns the behaviour (`MenuButton` open state).
- Spread remaining props onto the native element so consumers can pass any attribute.
- Do not store derived values in state.

## Files and names

- One folder per component: `src/components/<Name>/<Name>.tsx`, `.css`, `.stories.tsx`.
- One folder per template: `src/templates/<Name>/`, with the same three files. Templates are Storybook-only pages, never exported from `src/index.ts`. Their CSS classes use a short prefix from the name, BEM-style: `dash`, `dash__header` for Dashboard.
- Components in PascalCase. Helpers and token tools in camelCase files.
- CSS classes: a short prefix for the component, BEM-style: `btn`, `btn--primary`, `btn__label`; `tf`, `tf__error`; `tabs__tab`; `dialog__actions`.

## CSS

- Plain CSS file imported by the component.
- Values come from `var(--cl-*)`. See [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md#rules-for-component-css).
- Use logical properties where natural (`padding-inline`).
- Focus uses `outline`. Animate only `transform` and `opacity`. Add a `prefers-reduced-motion` block for anything animated.

## Accessibility rules in code

- Real `<button>`, `<input>`, `<label>`, `<dialog>`. Never a clickable `div`.
- Every control has a visible label. `aria-describedby` links hints and errors. A consumer's `aria-describedby` and `aria-invalid` are merged with ours, never replace them; our error wins over `aria-invalid`.
- Text that becomes an accessible name (`closeLabel`, `requiredLabel`) is a prop with an English default, so the app can translate it.
- Busy is `aria-busy`, not `disabled`.
- Information is never only a colour.
- Do not remove the focus outline.

## Comments

Short, English, and about why, not what. The existing comments explain a decision or a trap ("Loading is not `disabled`: focus stays on the button"). Do not narrate the code. Mark a deliberate shortcut with its limit, for example `// ponytail: <ceiling and upgrade path>`.

## Formatting (what `src/` does)

2 spaces, single quotes, no semicolons, trailing commas in multi-line literals, `const` over `let`. If a formatter is added later (Prettier, for example), adopt these settings so the diff stays small.

## Commits and changes

- Describe user-visible changes with `npx changeset` (patch, minor or major).
- Commit messages are short and say why. No AI co-author trailer. See [AGENTS.md](AGENTS.md).
