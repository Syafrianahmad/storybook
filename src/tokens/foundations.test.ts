import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readRules, rulesOf } from './cssRules'
import { SIMULATIONS, simulate } from './colourVision'
import { contrastRatio } from './contrast'
import { ALLOWED_PHYSICAL, auditPhysical } from './rtlAudit'
import { minimum } from './targetSize'

// The audits behind the Foundations pages, run on the real files. Vitest blanks `?raw` CSS in Node, so the files are
// read with node:fs here; the pages read the same files with import.meta.glob.
const root = fileURLToPath(new URL('../', import.meta.url))
const sheets = Object.fromEntries(
  ['components', 'templates'].flatMap((kind) =>
    readdirSync(join(root, kind)).flatMap((folder) =>
      readdirSync(join(root, kind, folder))
        .filter((name) => name.endsWith('.css'))
        .map((name) => [`../${kind}/${folder}/${name}`, readFileSync(join(root, kind, folder, name), 'utf8')]),
    ),
  ),
)

describe('Right-to-left: physical left and right in the component and template CSS', () => {
  it('reads every sheet', () => {
    expect(Object.keys(sheets).length).toBeGreaterThan(15)
  })

  it('has no physical property without an allow-list entry and its reason', () => {
    const { unlisted } = auditPhysical(rulesOf(sheets))
    expect(unlisted.map((item) => `${item.key}: ${item.value}`)).toEqual([])
  })

  it('has no allow-list entry that nothing matches any more', () => {
    expect(auditPhysical(rulesOf(sheets)).stale).toEqual([])
  })

  it('gives every entry a reason', () => {
    for (const reason of Object.values(ALLOWED_PHYSICAL)) expect(reason.length).toBeGreaterThan(30)
  })

  // The guard itself: a sheet that gains a margin-left, a right, a text-align: left or a float: right fails.
  it.each([
    ['.x { margin-left: 4px; }', 'margin-left'],
    ['.x { right: 0; }', 'right'],
    ['.x { text-align: left; }', 'text-align'],
    ['.x { float: right; }', 'float'],
    ['@media (width > 10em) { .x { padding-right: 1rem; } }', 'padding-right'],
    ['.x { border-left-color: red; }', 'border-left-color'],
  ])('catches %s', (css, property) => {
    const { unlisted } = auditPhysical(readRules('New.css', css))
    expect(unlisted.map((item) => item.property)).toEqual([property])
  })

  it.each(['.x { margin-inline-start: 4px; }', '.x { text-align: start; }', '.x { inset-inline-end: 0; }', '.x { top: 0; }'])('lets %s through', (css) => {
    expect(auditPhysical(readRules('New.css', css)).unlisted).toEqual([])
  })
})

describe('Target size: the 2.5.8 judge', () => {
  it('passes a 24 by 24 target by its size', () => {
    expect(minimum({ left: 0, top: 0, width: 24, height: 24 }, [])).toBe('size')
  })
  it('fails a 20 px tall link whose neighbour sits 2 px below (the circles overlap)', () => {
    expect(minimum({ left: 0, top: 0, width: 120, height: 20 }, [{ left: 0, top: 22, width: 120, height: 20 }])).toBe('fails')
  })
  it('passes the same link by spacing when the next one is 24 px further on (centre to centre)', () => {
    expect(minimum({ left: 0, top: 0, width: 120, height: 20 }, [{ left: 0, top: 24, width: 120, height: 20 }])).toBe('spacing')
  })
  it('fails a small target whose circle reaches into a big one', () => {
    expect(minimum({ left: 0, top: 0, width: 16, height: 16 }, [{ left: 18, top: 0, width: 44, height: 44 }])).toBe('fails')
  })
})

describe('Colour vision simulation', () => {
  it.each(SIMULATIONS.map((simulation) => [simulation.name, simulation]))('%s keeps black black and white white', (_name, simulation) => {
    expect(simulate('#000000', simulation.matrix)).toBe('#000000')
    expect(simulate('#FFFFFF', simulation.matrix)).toMatch(/^#F[A-F0-9]F[A-F0-9]F[A-F0-9]$/)
  })
  it('turns a colour into the grey of its own luminance under achromatopsia (contrast with white kept)', () => {
    const achromatopsia = SIMULATIONS.find((simulation) => simulation.id === 'achromatopsia')!
    const grey = simulate('#0E5C4C', achromatopsia.matrix)
    expect(grey.slice(1, 3)).toBe(grey.slice(3, 5))
    expect(contrastRatio(grey, '#FFFFFF')).toBeCloseTo(contrastRatio('#0E5C4C', '#FFFFFF'), 1)
  })
  it('makes red and green alike under deuteranopia (the reason charts carry shapes)', () => {
    const deuteranopia = SIMULATIONS.find((simulation) => simulation.id === 'deuteranopia')!
    expect(contrastRatio(simulate('#D62728', deuteranopia.matrix), simulate('#2CA02C', deuteranopia.matrix))).toBeLessThan(1.5)
  })
})

// The words of the interface (scripts/writing-audit.mjs): the generated file is current, there is no finding, and each
// rule catches what it is for.
describe('Writing for the interface', () => {
  const report = JSON.parse(execFileSync('node', ['scripts/writing-audit.mjs', '--report'], { encoding: 'utf8' })) as {
    stale: boolean
    findings: { rule: string; text: string; where: string }[]
  }
  it('writing-audit.json matches the sources (node scripts/writing-audit.mjs --write writes it)', () => {
    expect(report.stale).toBe(false)
  })
  it('has no generic button label, vague error, unlabelled placeholder or unlisted one-word template button', () => {
    expect(report.findings).toEqual([])
  })

  // A fixture file at dir/<file>: the template rule reads "templates/" in the path.
  const findingsOf = (file: string, text: string) => {
    const dir = mkdtempSync(join(tmpdir(), 'writing-'))
    const path = join(dir, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
    const findings = JSON.parse(execFileSync('node', ['scripts/writing-audit.mjs', '--file', path], { encoding: 'utf8' })) as { rule: string; text: string }[]
    rmSync(dir, { recursive: true })
    return findings.map((finding) => `${finding.rule}: ${finding.text}`)
  }
  it.each([
    ['<Button>OK</Button>', 'generic: OK'],
    ['<Button variant="secondary">Submit</Button>', 'generic: Submit'],
    ['<button type="button">Click here</button>', 'generic: Click here'],
    ['<Button>Yes</Button>', 'generic: Yes'],
    ['<MenuButton items={[{ id: "a", label: "More" }]}>Actions</MenuButton>', 'generic: More'],
    ['<input placeholder="Search" />', 'placeholder-without-label: Search'],
    ['<TextField placeholder="you@example.com" />', 'placeholder-without-label: you@example.com'],
    ['<TextField label="Email" error="Invalid input" />', 'vague-error: Invalid input'],
  ])('catches %s', (jsx, expected) => {
    expect(findingsOf('components/X.tsx', `export const X = () => (${jsx})`)).toEqual([expected])
  })
  it.each(['<Button>Save settings</Button>', '<TextField label="Email" placeholder="you@example.com" />', '<label>Search <input placeholder="Projects" /></label>', '<input aria-label="Search" placeholder="Projects" />'])(
    'lets %s through',
    (jsx) => {
      expect(findingsOf('components/X.tsx', `export const X = () => (${jsx})`)).toEqual([])
    },
  )
  it('asks a template for a verb and an object: a one-word button fails there', () => {
    expect(findingsOf('templates/X.tsx', 'export const X = () => (<Button>Reset</Button>)')).toEqual(['one-word: Reset'])
  })
})
