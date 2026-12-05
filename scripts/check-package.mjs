// Installs the packed tarball into a throwaway consumer project and checks what a real user would hit:
// the files that ship, the type declarations, the ESM entry at runtime, and the two CSS files.
// publint checks package.json; this checks that the package actually works once installed.
//
//   npm run build && npm run check:package
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const dev = pkg.devDependencies
// Both consumer compiles below use these options; only the files they include differ.
const compilerOptions = {
  strict: true, jsx: 'react-jsx', module: 'esnext', moduleResolution: 'bundler',
  target: 'es2022', lib: ['es2022', 'dom'], types: [], noEmit: true, skipLibCheck: false,
}

if (!existsSync('dist/index.js')) {
  console.error('dist/ not found. Run "npm run build" first.')
  process.exit(2)
}

let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`)
}

const run = (command, args, cwd) => execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

// A step that throws (install failed, tsc found errors) is a failure with its output, not a crash.
function step(title, action) {
  console.log(`== ${title}`)
  try {
    return action()
  } catch (error) {
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}` || String(error.message)
    check(`${title} ran to the end`, false, output.trim().split('\n').slice(0, 6).join(' | '))
  }
}

const work = mkdtempSync(join(tmpdir(), 'check-package-'))
try {
  const packed = step('Tarball', () => {
    // npm 10 prints an array, npm 12 an object keyed by package name.
    const json = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', work], process.cwd()))
    const info = Array.isArray(json) ? json[0] : Object.values(json)[0]
    const stray = info.files.map((file) => file.path).filter((path) => !/^(dist\/|package\.json$|README\.md$|LICENSE$)/.test(path))
    check('tarball holds only dist, package.json, README and LICENSE', stray.length === 0, stray.join(', ') || `${info.files.length} files`)
    return info
  })

  if (packed) {
    const consumer = join(work, 'consumer')
    mkdirSync(consumer)
    const installed = step('Install into an empty project', () => {
      writeFileSync(join(consumer, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }))
      run(
        'npm',
        [
          'install', '--no-audit', '--no-fund',
          join(work, packed.filename),
          `react@${dev.react}`, `react-dom@${dev['react-dom']}`, `typescript@${dev.typescript}`,
          `@types/react@${dev['@types/react']}`, `@types/react-dom@${dev['@types/react-dom']}`,
        ],
        consumer,
      )
      check('the tarball installs next to React 19', true)
      return true
    })

    if (installed) {
      step('Types (strict, declarations fully checked)', () => {
        writeFileSync(
          join(consumer, 'consumer.tsx'),
          `import { createRef } from 'react'
import { Accordion, Alert, Badge, Button, Checkbox, Combobox, Dialog, MenuButton, RadioGroup, Select, Switch, Table, Tabs, Textarea, TextField, VisuallyHidden } from '${pkg.name}'
import type { ComboboxOption, ComboboxProps, SelectProps, SwitchProps, TextareaProps } from '${pkg.name}'
import type { AlertProps, TableColumn, TableProps, TableSort, VisuallyHiddenProps } from '${pkg.name}'
import type { AccordionItem, BadgeProps, ButtonProps, CheckboxProps, DialogProps, MenuItem, RadioGroupProps, RadioItem, TabItem, TabsProps, TextFieldProps } from '${pkg.name}'

const items: TabItem[] = [{ id: 'a', label: 'A', content: 'Tab A' }]
const badge: BadgeProps = { variant: 'success', variantLabel: 'Sukses', children: 'Published' }
const button: ButtonProps = { variant: 'danger', size: 'lg', loading: true }
const field: TextFieldProps = { label: 'Email', hint: 'hint', error: 'error', required: true, requiredLabel: '(mandatory)' }
const tabs: TabsProps = { label: 'Demo', items, value: 'a', onChange: (id: string) => id }
const dialog: DialogProps = { open: true, onClose: () => {}, title: 'Title', closeLabel: 'Tutup' }
const box: CheckboxProps = { label: 'Box', defaultChecked: true, hint: 'hint', error: 'error', required: true, requiredLabel: '(mandatory)' }
const radios: RadioItem[] = [{ value: 'x', label: 'X' }]
const group: RadioGroupProps = { label: 'Pick', items: radios, name: 'pick', disabled: false, required: true, requiredLabel: '(mandatory)', hint: 'hint', error: 'error' }
const sections: AccordionItem[] = [{ id: 'a', title: 'A', content: 'Body' }]
const menu: MenuItem[] = [{ id: 'a', label: 'A' }]
type Row = { id: string; name: string; size: number }
const rowColumns: TableColumn<Row>[] = [{ id: 'name', header: 'Name', cell: (row) => row.name, rowHeader: true, sortValue: (row) => row.name }]
const sortBy: TableSort = { column: 'name', direction: 'descending' }
const table: TableProps<Row> = { caption: 'Files', columns: rowColumns, rows: [{ id: 'a', name: 'A', size: 1 }], rowKey: (row) => row.id, sort: sortBy, narrow: 'stack' }
const alert: AlertProps = { role: 'alert', variant: 'warning', title: 'Low storage', variantLabel: 'Peringatan' }
const hidden: VisuallyHiddenProps = { children: 'Close' }
const select: SelectProps = { label: 'Day', hint: 'hint', error: 'error', required: true, requiredLabel: '(wajib)', defaultValue: 'mon' }
const textarea: TextareaProps = { label: 'Note', rows: 3, maxLength: 80, showCount: true, countLabel: (n: number) => n + ' left', error: 'error' }
const zones: ComboboxOption[] = [{ value: 'Asia/Jakarta', label: 'Jakarta' }, { value: 'Asia/Tokyo', label: 'Tokyo', disabled: true }]
const combobox: ComboboxProps = { label: 'Time zone', options: zones, hint: 'hint', error: 'error', required: true, requiredLabel: '(wajib)', name: 'zone', value: 'Asia/Jakarta', onChange: (value: string) => value, resultsLabel: (n: number) => n + ' hasil' }
const toggle: SwitchProps = { label: 'Weekly summary', hint: 'hint', defaultChecked: true }
// ref is a plain prop in React 19. If the typings dropped it, these lines would stop compiling.
const badgeRef = createRef<HTMLSpanElement>()
const buttonRef = createRef<HTMLButtonElement>()
const fieldRef = createRef<HTMLInputElement>()
const boxRef = createRef<HTMLInputElement>()

export const tree = (
  <>
    <Badge {...badge} ref={badgeRef} />
    <Badge role="status" aria-label="Beta status">Beta</Badge>
    <Button {...button} ref={buttonRef}>Save</Button>
    <TextField {...field} ref={fieldRef} />
    <Tabs {...tabs} />
    <Dialog {...dialog} />
    <Checkbox {...box} ref={boxRef} />
    <RadioGroup {...group} onChange={(value: string) => value} />
    <Accordion items={sections} />
    <MenuButton items={menu} onSelect={(id: string) => id}>Actions</MenuButton>
    <Table {...table} onSortChange={(next: TableSort) => next} />
    <Alert {...alert}>92% used</Alert>
    <VisuallyHidden {...hidden} ref={createRef<HTMLSpanElement>()} />
    <Select {...select} ref={createRef<HTMLSelectElement>()}><option value="mon">Monday</option></Select>
    <Textarea {...textarea} ref={createRef<HTMLTextAreaElement>()} />
    <Switch {...toggle} ref={createRef<HTMLInputElement>()} />
    <Combobox {...combobox} />
  </>
)

// If the declarations were empty or "any", this line would compile and the directive would be an error.
// @ts-expect-error variant is a union of three names, so "nope" must not compile
export const badBadge = <Badge variant="nope">x</Badge>
// @ts-expect-error children is required so a badge cannot render without text
export const badBadgeNoChildren = <Badge variant="danger" />
// @ts-expect-error aria-label requires an explicit naming role on span
export const badBadgeAriaLabel = <Badge aria-label="Beta release">Beta</Badge>
// @ts-expect-error variant is a union of three names, so "nope" must not compile
export const bad = <Button variant="nope">x</Button>
// closeLabel is a string, so a number must not compile: the prop is typed, not any.
// @ts-expect-error closeLabel is a string
export const badLabel = <Dialog open onClose={() => {}} title="T" closeLabel={1} />
// @ts-expect-error caption is required, so a table cannot be left without a name
export const badTable = <Table columns={rowColumns} rows={[]} rowKey={(row: Row) => row.id} />
// @ts-expect-error a Switch is always a switch: its role cannot be changed
export const badSwitch = <Switch label="x" role="checkbox" />
// @ts-expect-error Select needs a visible label
export const badSelect = <Select><option>x</option></Select>
// @ts-expect-error countLabel takes the number left and returns text
export const badCount = <Textarea label="x" countLabel="left" />
// @ts-expect-error role is status or alert only
export const badAlert = <Alert role="banner">x</Alert>
`,
        )
        writeFileSync(
          join(consumer, 'tsconfig.json'),
          JSON.stringify({ compilerOptions, include: ['consumer.tsx'] }),
        )
        run('node', [join(consumer, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'], consumer)
        check('a consumer type-checks, and a wrong variant is rejected', true)
      })

      // Every ```tsx block in the README is a promise to readers. Compiling them here, against the installed
      // tarball, keeps the examples honest when the API changes.
      step('README examples (compiled against the installed package)', () => {
        const readme = readFileSync('README.md', 'utf8')
        const examples = [...readme.matchAll(/```tsx\n([\s\S]*?)```/g)].map((match) => match[1])
        if (examples.length === 0) throw new Error('README has no tsx examples to compile')
        examples.forEach((code, index) => writeFileSync(join(consumer, `example-${index + 1}.tsx`), code))
        // The examples call the app's own saveChanges(), and import CSS, which TypeScript 6 checks by default.
        // Declare both the way an app would (vite/client does the CSS part), so only the library is being checked.
        writeFileSync(
          join(consumer, 'examples-globals.d.ts'),
          "declare function saveChanges(): Promise<void>\ndeclare module '*.css'\n",
        )
        writeFileSync(
          join(consumer, 'examples.tsconfig.json'),
          JSON.stringify({ compilerOptions, include: ['example-*.tsx', 'examples-globals.d.ts'] }),
        )
        run('node', [join(consumer, 'node_modules/typescript/bin/tsc'), '-p', 'examples.tsconfig.json'], consumer)
        check(`${examples.length} README examples compile against the installed package`, true)
      })

      step('Runtime (ESM import, server render, CSS exports)', () => {
        writeFileSync(
          join(consumer, 'runtime.mjs'),
          `import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { Accordion, Alert, Badge, Button, Checkbox, Combobox, Dialog, MenuButton, RadioGroup, Select, Switch, Table, Tabs, Textarea, TextField, VisuallyHidden } from '${pkg.name}'

const css = (path) => readFileSync(fileURLToPath(import.meta.resolve('${pkg.name}/' + path)), 'utf8')
let hidden = false
try {
  import.meta.resolve('${pkg.name}/dist/index.js')
} catch {
  hidden = true
}

console.log(JSON.stringify({
  badge: renderToString(h(Badge, { variant: 'danger' }, 'Failed')),
  button: renderToString(h(Button, null, 'Save')),
  field: renderToString(h(TextField, { label: 'Email', error: 'Bad' })),
  tabs: renderToString(h(Tabs, { label: 'Demo', items: [{ id: 'a', label: 'A', content: 'x' }] })),
  dialog: renderToString(h(Dialog, { open: false, onClose() {}, title: 'T' })),
  checkbox: renderToString(h(Checkbox, { label: 'Box' })),
  radios: renderToString(h(RadioGroup, { label: 'Pick', items: [{ value: 'x', label: 'X' }] })),
  accordion: renderToString(h(Accordion, { items: [{ id: 'a', title: 'A', content: 'Body' }] })),
  menu: renderToString(h(MenuButton, { items: [{ id: 'a', label: 'A' }], onSelect() {} }, 'Actions')),
  table: renderToString(h(Table, { caption: 'Files', columns: [{ id: 'n', header: 'Name', cell: (row) => row.n, rowHeader: true, sortValue: (row) => row.n }], rows: [{ n: 'b' }, { n: 'a' }], rowKey: (row) => row.n, defaultSort: { column: 'n', direction: 'ascending' } })),
  alert: renderToString(h(Alert, { role: 'alert', variant: 'error' })),
  vh: renderToString(h(VisuallyHidden, null, 'Close')),
  select: renderToString(h(Select, { label: 'Day', error: 'Pick one', defaultValue: 'b' }, h('option', { value: 'a' }, 'A'), h('option', { value: 'b' }, 'B'))),
  textarea: renderToString(h(Textarea, { label: 'Note', maxLength: 20, showCount: true, defaultValue: 'Hello' })),
  combobox: renderToString(h(Combobox, { label: 'Time zone', name: 'zone', defaultValue: 'b', options: [{ value: 'a', label: 'Amsterdam' }, { value: 'b', label: 'Berlin' }] })),
  toggle: renderToString(h(Switch, { label: 'Weekly summary', defaultChecked: true })),
  tokens: css('tokens.css'),
  styles: css('index.css'),
  hidden,
}))
`,
        )
        const out = JSON.parse(run('node', ['runtime.mjs'], consumer))
        check('Badge renders a native span with an aria-hidden icon and status text', out.badge.includes('<span') && out.badge.includes('aria-hidden="true"') && out.badge.includes('Danger') && out.badge.includes('Failed'))
        check('Button renders a native button that does not submit by default', out.button.includes('<button') && out.button.includes('type="button"'))
        check('TextField ties its error to the input', out.field.includes('<label') && out.field.includes('aria-invalid="true"') && out.field.includes('role="alert"'))
        check('Tabs renders a tab list', out.tabs.includes('role="tablist"'))
        check('Dialog renders a native dialog with a named close button', out.dialog.includes('<dialog') && out.dialog.includes('aria-label="Close"'))
        check('Checkbox renders a native checkbox', out.checkbox.includes('type="checkbox"'))
        check('RadioGroup renders a fieldset of native radios', out.radios.includes('<fieldset') && out.radios.includes('type="radio"'))
        check('Accordion renders native details', out.accordion.includes('<details'))
        check('MenuButton renders a trigger that says it opens a menu', out.menu.includes('aria-haspopup="menu"'))
        check('Table renders a native table with a caption, scoped headers and a sorted column', out.table.includes('<table') && out.table.includes('<caption') && out.table.includes('scope="col"') && out.table.includes('aria-sort="ascending"') && out.table.indexOf('>a<') < out.table.indexOf('>b<'))
        check('Alert renders its live region even with no message', out.alert.includes('role="alert"') && !out.alert.includes('class="alert '))
        check('VisuallyHidden renders a span with the visually-hidden class', out.vh.includes('<span class="visually-hidden">Close</span>'))
        check('Select renders a labelled native select, marked invalid, with its options', out.select.includes('<select') && out.select.includes('<label') && out.select.includes('aria-invalid="true"') && out.select.includes('<option value="b" selected=""'))
        check('Textarea renders a native textarea with maxlength, its count and an empty polite status', out.textarea.includes('<textarea') && out.textarea.includes('maxLength="20"') && out.textarea.includes('15 characters left') && out.textarea.includes('role="status"></span>'))
        check('Switch renders a native checkbox with role switch, checked, named by its label', out.toggle.includes('type="checkbox"') && out.toggle.includes('role="switch"') && out.toggle.includes('checked=""') && out.toggle.includes('Weekly summary') && !/>\s*(On|Off)\s*</.test(out.toggle))
        check('Combobox renders a labelled text field with role combobox, a closed listbox it controls, and the chosen value for the form', out.combobox.includes('role="combobox"') && out.combobox.includes('aria-autocomplete="list"') && out.combobox.includes('aria-expanded="false"') && out.combobox.includes('role="listbox"') && out.combobox.includes('value="Berlin"') && out.combobox.includes('type="hidden" name="zone" value="b"'))
        check('index.css holds the visually-hidden class', out.styles.includes('.visually-hidden'))
        check('tokens.css resolves through exports and holds the tokens', out.tokens.includes('--cl-color-accent'))
        check('index.css resolves through exports and holds the component styles', out.styles.includes('.btn'))
        check('files outside exports cannot be imported', out.hidden === true)
      })
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}

console.log(failed === 0 ? '\nPACKAGE OK' : `\n${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)
