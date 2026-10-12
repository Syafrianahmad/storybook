// tsc keeps side-effect imports in declaration files, so every component's .d.ts carries
// `import './Button.css'`. The CSS ships separately as index.css, and a consumer's compiler cannot
// resolve those lines (error TS2882 unless skipLibCheck hides it). No type depends on them: drop them.
// scripts/check-package.mjs fails if one comes back.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

for (const file of readdirSync('dist', { recursive: true })) {
  if (!file.endsWith('.d.ts')) continue
  const path = join('dist', file)
  const text = readFileSync(path, 'utf8')
  const stripped = text.replace(/^import ['"][^'"]+\.css['"];?\r?\n/gm, '')
  if (stripped !== text) writeFileSync(path, stripped)
}
