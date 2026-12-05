// Every keyboard and ARIA row on a component's docs page names its proof (componentGuides.ts). This test reads the
// sources and fails when the proof is gone: the story no longer exists, or neither its play nor a helper it uses still
// contains the code; or check-browser.mjs no longer opens the story and does that between opening it and the next page.
// The stories themselves run in `npm test`, and the checks in `npm run check:browser`, so a row with a proof is tested.
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GUIDES, type Proof } from './componentGuides'

const checkBrowser = readFileSync('scripts/check-browser.mjs', 'utf8')
const components = readdirSync('src/components')

// The text of `export const Name: Story = …` up to the next export, plus the top-level helpers it names (one level).
function storySource(file: string, name: string) {
  const source = readFileSync(file, 'utf8')
  const start = source.search(new RegExp(`^export const ${name}: Story = `, 'm'))
  if (start < 0) return undefined
  const next = source.indexOf('\nexport const ', start + 1)
  const body = source.slice(start, next < 0 ? undefined : next)
  const helpers = [...source.matchAll(/^(?:const|function) (\w+)/gm)]
    .filter(([, helper]) => new RegExp(`\\b${helper}\\b`).test(body))
    .map((match) => {
      const end = source.indexOf('\n\n', match.index)
      return source.slice(match.index, end < 0 ? undefined : end)
    })
  return [body, ...helpers].join('\n')
}

// The code of check-browser.mjs from each place it opens the story to the next open( call.
function checkSource(story: string) {
  return [...checkBrowser.matchAll(new RegExp(`'${story}'`, 'g'))].map((match) => {
    const next = checkBrowser.indexOf('open(', match.index + story.length)
    return checkBrowser.slice(match.index, next < 0 ? undefined : next)
  })
}

const found = (title: string, proof: Proof) => {
  if ('story' in proof) {
    const name = title.split('/')[1]
    return storySource(`src/components/${name}/${name}.stories.tsx`, proof.story)?.includes(proof.code) ?? false
  }
  return checkSource(proof.check).some((code) => code.includes(proof.code))
}

describe('component docs guides', () => {
  it('has a guide for every component', () => {
    expect(Object.keys(GUIDES).sort()).toEqual(components.map((name) => `Components/${name}`).sort())
  })

  for (const [title, guide] of Object.entries(GUIDES)) {
    describe(title, () => {
      it('has a lead, uses and things to avoid, and keyboard rows or a note on why there are none', () => {
        expect(guide.lead).toMatch(/\.$/)
        expect(guide.use.length).toBeGreaterThan(0)
        expect(guide.avoid.length).toBeGreaterThan(0)
        expect(guide.keyboard.length > 0 || !!guide.keyboardNote).toBe(true)
        expect(guide.aria.length).toBeGreaterThan(0)
      })
      for (const row of [...guide.keyboard.map((key) => ({ label: `key ${key.keys}`, proof: key.proof })), ...guide.aria.map((aria) => ({ label: `${aria.kind} ${aria.what}`, proof: aria.proof }))]) {
        it(`${row.label} is proved by ${'story' in row.proof ? `story ${row.proof.story}` : `check ${row.proof.check}`}`, () => {
          expect(found(title, row.proof), `"${row.proof.code}" not found`).toBe(true)
        })
      }
    })
  }

  // The finder itself: a code that is not there, and a story that does not exist, are both caught.
  it('fails a proof whose code or story is missing', () => {
    expect(found('Components/Button', { story: 'Keyboard', code: '{Escape}' })).toBe(false)
    expect(found('Components/Button', { story: 'NoSuchStory', code: '{Enter}' })).toBe(false)
    expect(found('Components/Accordion', { check: 'components-accordion--default', code: "press('F13')" })).toBe(false)
  })
})
