# Docs

Project documentation for the accessible React component library. For installing and using the components, see the [root README](../README.md).

| Document | Read it to |
| --- | --- |
| [PRD.md](PRD.md) | Know what is being built, for whom, and what counts as done. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | See how the code, tokens, build and release fit together, and why. |
| [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) | Look up tokens, contrast rules and component patterns. |
| [CODE-STYLE.md](CODE-STYLE.md) | Match the code conventions before you write code. |
| [TESTING.md](TESTING.md) | Understand the four test layers and how to add a test. |
| [AGENTS.md](AGENTS.md) | Rules for AI agents and contributors: commands, rules, gotchas. |
| [manual-checks.md](manual-checks.md) | Run the by-hand keyboard and screen reader checks. |
| [../CONTEXT.md](../CONTEXT.md) | Learn the vocabulary: Token, Theme, Pairing, Contrast floor. |

Page templates live in `src/templates/`. They are Storybook-only examples, not part of the package. The Dashboard template (`Templates/Dashboard`, id `templates-dashboard--default`) is a full page built from our components. It has no docs page, so open it in Storybook. The rules for templates are in [AGENTS.md](AGENTS.md), rule 10.

## Suggested order

New contributor: PRD, then ARCHITECTURE, then CODE-STYLE and TESTING. AI agent: AGENTS first.

## Keeping the docs true

Docs change in the same change as the code. A new token updates DESIGN-SYSTEM. A new command or rule updates AGENTS. A new component or limit updates PRD and ARCHITECTURE. These pages were written against the code of 2026-10-15; if you find one wrong, fix the document rather than work around it.
