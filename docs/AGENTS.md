# Rules for AI agents and contributors

An accessible React component library (Button, TextField, Tabs, Dialog, Checkbox, RadioGroup, Accordion, MenuButton), documented in Storybook. Read [CONTEXT.md](../CONTEXT.md) for the vocabulary, then [ARCHITECTURE.md](ARCHITECTURE.md) and [TESTING.md](TESTING.md) before changing code.

## Commands

| Command | What it does |
| --- | --- |
| `npm run storybook` | Docs and sandbox on :6006. This is the dev loop. |
| `npm test` | Token tests, plus every story as a test in a real browser (with axe). |
| `npm run lint` | ESLint. Delete `storybook-static/` first; see Gotchas. |
| `npm run build` | Typecheck, library bundle, type declarations, copy `tokens.css` into `dist/`. |
| `npm run lint:package` | publint on the built package. |
| `npm run check:package` | Packs the tarball, installs it into an empty project, and checks types and runtime from there. It also compiles the README `tsx` examples against that install. Needs `dist/` and network access. |
| `npm run build-storybook` | Static Storybook in `storybook-static/`. |
| `npm run check:browser` | Real-browser checks with trusted key presses. Needs `storybook-static/`. |
| `npm run changeset` | Describe a user-visible change for the changelog. |

There is no `dev` or `preview` script and no demo app: Storybook is the dev loop.

## Rules

1. **Smallest change that works.** No abstraction without a second use. No new dependency for what a few lines or a native feature can do.
2. **Behaviour changes are test-first.** Agree the seam (what is tested, through which public surface), write a failing test, make it pass. Test through roles and names, not class names.
3. **Tokens are the only source of colour.** Colours live in `src/tokens/tokens.css`. Component CSS uses `var(--cl-*)`. A new colour pairing gets a row in `tokens.test.ts` for both themes.
4. **Native elements first.** `button`, `input`, `dialog`. ARIA only where no native element does the job.
5. **Never use `disabled` to mean busy.** It throws keyboard focus to `<body>`. See Button `loading`.
6. **New component:** folder `src/components/<Name>/` with `.tsx`, `.css`, `.stories.tsx`; export the component and its props type from `src/index.ts`; add stories for each state in light and dark.
7. **User-visible change:** add a changeset.
8. **Docs move with code.** If an API, token, command or behaviour changes, update the matching file in `docs/` and the README in the same change.

## Git and secrets

- Do not run git commands that change the repository (commit, push, branch, merge, rebase, reset, tag, stash). Give the commands to the owner to run. Read-only git (`status`, `log`, `diff`, `show`) is fine.
- No `Co-Authored-By` trailer for AI tools in commits or pull requests.
- Never write tokens, API keys, passwords or IP addresses into code, docs or output. There is no npm token: publishing uses trusted publishing.
- Ask before anything hard to undo (deleting files, rewriting history, publishing).

## Gotchas (each one cost time here)

- Vitest blanks CSS imports in Node, even `?raw`. Tests read `tokens.css` with `node:fs`.
- `user-event` sends synthetic events. A synthetic Escape or Tab does not drive a native `<dialog>`, so `Dialog` handles those keys itself. Real behaviour is covered by `check:browser`.
- Do not assert `toBeVisible()` on something that animates in: it starts at opacity 0. Use the `open` attribute.
- `eslint .` also scans `storybook-static/` (the config ignores only `dist`) and reports false errors. Delete that folder before linting.
- `eslint.config.js` may be protected by a hook. If you need to change it, ask the owner.
- On Arch-based systems use `npx playwright install chromium` (no `--with-deps`, which needs root). CI uses `--with-deps`.
- Do not `pkill -f` a pattern that appears in your own command line; it kills your shell.
- `npm run build` uses `cp`: Linux and macOS only.
- The first write of each new file may be blocked by a fact-forcing hook. State the facts, then repeat the call.

## Definition of done

Lint, build, `lint:package`, `check:package`, `npm test`, `build-storybook` and `check:browser` pass (CI runs all seven). New behaviour has a test that failed first. Docs are updated. No secrets in the diff.
