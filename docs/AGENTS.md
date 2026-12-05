# Rules for AI agents and contributors

An accessible React component library (Button, TextField, Tabs, Dialog, Checkbox, RadioGroup, Accordion, MenuButton, Badge, Table, Alert, VisuallyHidden, Select, Textarea, Switch, Combobox), documented in Storybook. Read [CONTEXT.md](../CONTEXT.md) for the vocabulary, then [ARCHITECTURE.md](ARCHITECTURE.md) and [TESTING.md](TESTING.md) before changing code.

## Commands

| Command | What it does |
| --- | --- |
| `npm run storybook` | Docs and sandbox on :6006. This is the dev loop. |
| `npm test` | Token tests, plus every story as a test in a real browser (with axe). |
| `npm run lint` | ESLint. Delete `storybook-static/` first; see Gotchas. |
| `npm run check:tokens` | Fails when CSS or non-story TSX in `src/components` or `src/templates` holds a literal colour (hex, `rgb()`, `hsl()`, `oklch()` and similar) instead of a `var(--cl-*)` token. `mask` declarations and the reasoned entries in `ALLOWED` (`scripts/check-tokens.mjs`) are exempt. Reads files only. |
| `npm run build` | Typecheck `src` and `.storybook/`, library bundle, type declarations, copy `tokens.css` into `dist/`. |
| `npm run lint:package` | publint on the built package. |
| `npm run check:package` | Packs the tarball, installs it into an empty project, and checks types and runtime from there. It also compiles the README `tsx` examples against that install. Needs `dist/` and network access. |
| `npm run build-storybook` | Static Storybook in `storybook-static/`. |
| `npm run check:browser` | Real-browser checks with trusted key presses. Needs `storybook-static/`. Takes about a minute. |
| `npm run check:coverage` | Fails when a component folder is not named in the exports, stories (with a dark twin), README, `manual-checks.md`, `check-browser`'s focus list, a `check-browser` scenario or the PRD. It also fails when `src/index.ts` or a non-story file in `src/components/**` imports from a `templates` path. It checks names, not behaviour. Needs `storybook-static/`; reads files only. |
| `npm run verify` | Every CI gate, in CI's order, starting by deleting `storybook-static/`. Stops at the first failure. About 2 minutes when green. Linux and macOS only. Does not run `npm ci` or `playwright install`; both must already be done. Leaves `storybook-static/` behind. |
| `npm run changeset` | Describe a user-visible change for the changelog. |

There is no `dev` or `preview` script. Storybook is the dev loop, and page templates live there too.

## Rules

1. **Smallest change that works.** No abstraction without a second use. No new dependency for what a few lines or a native feature can do.
2. **Behaviour changes are test-first.** Agree the seam (what is tested, through which public surface), write a failing test, make it pass. Test through roles and names, not class names.
3. **`tokens.css` is the source of colour for the package.** Colours live in `src/tokens/tokens.css`. The Storybook-only palettes (Ink, Brick) keep a second copy of their values in `src/tokens/palettes.ts`; the default palette is `tokens.css` itself. The Storybook manager keeps a hand-copied set of light values (see Gotchas). Component CSS uses `var(--cl-*)`, and `npm run check:tokens` fails on a literal colour. Never add a hex to get around it: use or add a token, or, for a case no token can cover (like the `::backdrop` scrim), add one reasoned entry to `ALLOWED`. A new colour pairing gets a row in `src/tokens/pairs.ts`, which `tokens.test.ts` checks in both themes. A new palette must pass `palettes.test.ts` (DESIGN-SYSTEM, Palettes). The `forced-colors` blocks are the exception: they use system colours (DESIGN-SYSTEM rule 2).
4. **Native elements first.** `button`, `input`, `dialog`. ARIA only where no native element does the job.
5. **Never use `disabled` to mean busy.** It throws keyboard focus to `<body>`. See Button `loading`.
6. **New component:** a checklist:
   - Folder `src/components/<Name>/` with `.tsx`, `.css`, `.stories.tsx`; export the component and its props type from `src/index.ts`.
   - Stories for each state, with a `...Dark` twin for the states that show colour (not every story has one; see TESTING).
   - Keep 5 to 8 stories visible: the states a reader needs (default, variants, sizes, disabled, loading, error, long text, one dark). A story that tests a regression or an internal detail gets `tags: ['!dev', '!autodocs']`: hidden from the sidebar and the docs page, still run by `npm test`, still in `index.json` for `check:browser` and `check:coverage`. Write the array literally: Storybook's indexer reads tags statically and fails the build on a variable ("CSF: Expected tags array").
   - README: a section with a compiled `tsx` example, and a row in the Components table.
   - `docs/PRD.md`: a row in the Components table, and the count in Goal 1.
   - `docs/manual-checks.md`: a row in the screen reader table.
   - `scripts/check-browser.mjs`: the component's story id must appear in a scenario (`check:coverage` checks only the name), and a real-key scenario if the component has keyboard behaviour. Reflow reads `index.json`, so it is automatic. The first-control focus ring uses a hard-coded list (`FIRST_STOP`) for interactive components; non-interactive components (`NON_INTERACTIVE` in `check-coverage.mjs`) are omitted from `FIRST_STOP`.
7. **User-visible change:** add a changeset.
8. **Docs move with code.** If an API, token, command or behaviour changes, update the matching file in `docs/` and the README in the same change.
9. **Every audit starts with the graphify skill.** Run it from a scratch directory, never the repo root, on a copy of `src`, `scripts` and `.storybook`. Keep its `GRAPH_REPORT.md` and `graph.json` with the audit notes, dated, and record the node, edge and community counts, so audits can be compared over time. Graphify's call graph is incomplete (it missed `scenario()`), so never use it as dead-code evidence; check with `grep`.
10. **New template:** a page example, for Storybook only.
   - Folder `src/templates/<Name>/` with `.tsx`, `.css`, `.stories.tsx`. Story title `Templates/<Name>`, and no `autodocs` tag, so there is no docs page.
   - Use only our components, semantic markup and tokens. No new dependency. The exception is a `forced-colors` block, which uses system colours (DESIGN-SYSTEM rule 2).
   - Heading levels: one `h1`, an `h2` for each section (Workspace's `h2` is visually hidden), and `h3` for the Tabs panels and the card titles.
   - Never import it from `src/index.ts` or from a non-story file in `src/components/**`. `check:coverage` fails when either one imports or re-exports from a path with a `templates` segment. Comments are ignored. It does not read `dist/`, so when you add a template, run `npm run build` and `grep` `dist/` for its name by hand.
   - Stories `Overview` and `OverviewDark` (starting data, no `play`), and `Default` and `DefaultDark` (the dark twin). `Default` has a `play` that runs one journey; the 320 px real-key check uses it.
   - Reflow at 320 and 640 px runs by itself in `check:browser`.

## Git and secrets

- Do not run git commands that change the repository (commit, push, branch, merge, rebase, reset, tag, stash). Give the commands to the owner to run. Read-only git (`status`, `log`, `diff`, `show`) is fine.
- No `Co-Authored-By` trailer for AI tools in commits or pull requests.
- Never write tokens, API keys, passwords or IP addresses into code, docs or output. There is no npm token: publishing uses trusted publishing.
- Ask before anything hard to undo (deleting files, rewriting history, publishing).

## Gotchas (each one cost time here)

- Story `tags` must be a literal array in each story file. A shared constant (`tags: TEST_ONLY`) makes `build-storybook` fail with "CSF: Expected tags array". Tag each copy made with a spread (`{ ...LongText, globals }`) too, rather than relying on the spread: the indexer reads each story object as written.

- Vitest blanks CSS imports in Node, even `?raw`. Tests read `tokens.css` with `node:fs`.
- `parseBlock` (`src/tokens/parse.ts`) stops at the first `}` after a block's selector, and it matches any `--name: value;`, comments included. Keep braces and such lines out of comments inside a theme block in `tokens.css`.
- `.storybook/manager.ts` copies the light colours from `tokens.css` by hand, because the manager does not load it. Change both when a light colour changes. It also copies `appBorderRadius` (the control radius), and it uses the system mono (`fontCode`) instead of DM Mono, because importing DM Mono there adds inline font data. The docs pages use `--cl-font-mono`.
- Never keep two files in one folder whose names differ only by case (`Tokens.css` and `tokens.css`). macOS and Windows treat them as one file. `src/tokens/` had that pair, so the Foundations frame is `TokenDocs.css` now. No check catches a new pair: `check:coverage` does not look for them.
- `user-event` sends synthetic events. A synthetic Escape or Tab does not drive a native `<dialog>`, so `Dialog` handles those keys itself. Real behaviour is covered by `check:browser`.
- Do not assert `toBeVisible()` on something that animates in: it starts at opacity 0. Use the `open` attribute.
- `eslint .` also scans `storybook-static/` (the config ignores only `dist`) and reports false errors. `npm run verify` deletes that folder first. Before a bare `npm run lint`, delete it yourself.
- `eslint.config.js` may be protected by a hook. If you need to change it, ask the owner.
- On Arch-based systems use `npx playwright install chromium` (no `--with-deps`, which needs root). CI uses `--with-deps`.
- Do not `pkill -f` a pattern that appears in your own command line; it kills your shell.
- The first write of each new file may be blocked by a fact-forcing hook. State the facts, then repeat the call.
- A shell command that contains `rm` is refused by a hook, even after the facts are stated. Move files with `mv` instead.
- `user-event` cannot toggle a native `<details>`. Accordion's Enter and Space are proven only by `check:browser`.
- Chrome makes a scrollable element the initial focus of `showModal()`. Keep the scrolling on the dialog itself.
- `check:browser` uses Storybook's internal `window.__STORYBOOK_PREVIEW__` API. If that changes, its scenarios fail at a 20-second timeout.
- `npm run build` typechecks `.storybook/` too. A type error there fails the build.

## Definition of done

Lint, `check:tokens`, build, `lint:package`, `check:package`, `npm test`, `build-storybook`, `check:coverage` and `check:browser` pass (CI runs all nine). `npm run verify` runs all nine, in CI's order. New behaviour has a test that failed first. Docs are updated. No secrets in the diff.
