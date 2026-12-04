---
'storybookui': minor
---

**Breaking:** removed two tokens that no component used, from `tokens.css` and every theme:

- `--cl-color-chart-4` (a spare fourth chart series, light and dark).
- `--cl-space-16` (4rem). The largest spacing step is now `--cl-space-12` (3rem).

If your CSS reads either one, copy its old value into your own custom property: `--cl-color-chart-4` was `#6185B4` in light and `#6285B4` in dark, and `--cl-space-16` was `4rem`.

A minor bump, not major: the package is still 0.x, where a minor release may break the API (semver 2.0.0, rule 4), and every change so far has been released as minor. A major bump would turn 0.0.0 into 1.0.0.
