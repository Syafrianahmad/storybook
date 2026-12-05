---
'storybookui': minor
---

**Breaking:** removed the token `--cl-font-display` from `tokens.css`. No component or template used it: since the previous release every `h1` is `--cl-font-sans` at weight 600.

If your CSS reads it, copy its old value into your own custom property: `--cl-font-display` was `ui-serif, Georgia, 'Times New Roman', serif` (one value, in both themes).

A minor bump, not major: the package is still 0.x, where a minor release may break the API (semver 2.0.0, rule 4), as with `remove-unused-tokens`.
