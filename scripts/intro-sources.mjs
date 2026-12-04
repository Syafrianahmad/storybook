// The files the Dashboard screenshots on the Introduction page depend on, and one hash over them.
// shots-intro.mjs stores the hash next to the images; check-intro.mjs fails when the sources have moved on since.
// Stories and tests are left out: they do not change how the Dashboard looks.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const SHOTS_FILE = 'src/docs/dashboard-shots.json'

export function dashboardSources() {
  const files = ['src/templates/Dashboard/Dashboard.tsx', 'src/templates/Dashboard/Dashboard.css', 'src/tokens/tokens.css', '.storybook/preview.css']
  for (const folder of readdirSync('src/components')) {
    for (const name of readdirSync(join('src/components', folder))) {
      if (/\.(tsx|css)$/.test(name) && !/\.(stories|test)\.tsx$/.test(name)) files.push(`src/components/${folder}/${name}`)
    }
  }
  return files.sort()
}

// Line endings are normalised, so a Windows checkout gives the same hash.
export function dashboardSourceHash() {
  const hash = createHash('sha256')
  for (const file of dashboardSources()) hash.update(`${file}\n${readFileSync(file, 'utf8').replace(/\r\n/g, '\n')}\n`)
  return hash.digest('hex')
}
