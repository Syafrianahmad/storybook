// The words of the interface, read from the components' and templates' TSX (stories included) with the TypeScript
// parser: button and menu item labels, field labels, hints, errors, status messages and placeholders. The Writing for
// the interface page shows them, and the audit fails on:
//   - a generic button label (OK, Submit, Click here, Yes or No without context, ...), anywhere;
//   - a placeholder on a control with no label of its own;
//   - an error that names no fix (Invalid input, Required, Too short, ...);
//   - a one-word button label in a template (a page people copy) that is not listed in ONE_WORD with its reason.
//
//   node scripts/writing-audit.mjs --write          # writes src/tokens/writing-audit.json
//   node scripts/writing-audit.mjs                  # exits 1 when the file is stale or there is a finding
//   node scripts/writing-audit.mjs --report         # prints { stale, findings } as JSON (foundations.test.ts reads it)
//   node scripts/writing-audit.mjs --file <path>    # prints the findings for one file, as JSON (for the test's fixtures)
//
// ponytail: it reads literal text. A label built at run time ({name}) shows as "…" and is not judged.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'

const OUT = 'src/tokens/writing-audit.json'
const ROOTS = ['src/components', 'src/templates']

// Compared after trimming spaces and end punctuation, in any case.
export const GENERIC = ['ok', 'okay', 'submit', 'click here', 'click', 'here', 'yes', 'no', 'go', 'more', 'read more', 'learn more', 'send', 'confirm']

// Errors that say something is wrong but not what to do. Compared like GENERIC.
export const VAGUE_ERRORS = ['invalid', 'invalid input', 'invalid value', 'error', 'required', 'wrong', 'not valid', 'too short', 'too long', 'incorrect', 'try again']

// One-word button labels a template may keep, with the reason. Any other one-word label in a template is a finding.
const ONE_WORD = {
  Account: 'A menu trigger names the menu it opens (the signed-in account); its items say what each one does.',
}

const BUTTONS = new Set(['Button', 'button', 'MenuButton'])
const FIELDS = new Set(['TextField', 'Textarea', 'Select', 'Combobox', 'Checkbox', 'Switch', 'RadioGroup'])

const tsxFiles = (root) =>
  readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name)
    return entry.isDirectory() ? tsxFiles(path) : entry.name.endsWith('.tsx') ? [path] : []
  })

const clean = (text) => text.replace(/\s+/g, ' ').trim()
const bare = (text) => text.toLowerCase().replace(/[.!?:…]+$/, '').trim()

// The literal text of a JSX child list: text, string literals and the text of nested elements; anything else is "…".
function textOf(children, source) {
  return clean(
    children
      .map((child) => {
        if (ts.isJsxText(child)) return child.getText(source)
        if (ts.isJsxExpression(child)) {
          const expression = child.expression
          if (!expression) return ''
          if (ts.isStringLiteralLike(expression)) return expression.text
          // {shown && <span>Text</span>}: the text that shows.
          if (ts.isBinaryExpression(expression) && ts.isJsxElement(expression.right)) return ` ${textOf(expression.right.children, source)} `
          return '…'
        }
        if (ts.isJsxElement(child)) return ` ${textOf(child.children, source)} `
        return ''
      })
      .join(''),
  )
}

// The text of an expression when it is built from literals: "x", `x ${…}`, a ? 'x' : 'y' (as "x / y"). Holes that are
// not literal show as "…"; anything else is undefined.
function textOfExpression(expression) {
  if (!expression) return undefined
  if (ts.isStringLiteralLike(expression)) return expression.text
  if (ts.isParenthesizedExpression(expression)) return textOfExpression(expression.expression)
  if (ts.isTemplateExpression(expression)) return expression.head.text + expression.templateSpans.map((span) => `${textOfExpression(span.expression) ?? '…'}${span.literal.text}`).join('')
  if (ts.isConditionalExpression(expression)) {
    const parts = [expression.whenTrue, expression.whenFalse].map(textOfExpression).filter(Boolean)
    return parts.length ? parts.join(' / ') : undefined
  }
  return undefined
}

// The value of an attribute when it is literal text.
function literal(attribute) {
  const init = attribute.initializer
  if (!init) return undefined
  if (ts.isStringLiteral(init)) return init.text
  if (ts.isJsxExpression(init)) return textOfExpression(init.expression)
  return undefined
}

const attributesOf = (element) => Object.fromEntries(element.attributes.properties.filter(ts.isJsxAttribute).map((attribute) => [attribute.name.getText(), attribute]))

// A native control inside a <label> element is named by it.
function insideLabel(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (ts.isJsxElement(parent) && parent.openingElement.tagName.getText() === 'label') return true
  }
  return false
}

/** The strings and findings of one TSX file. */
export function auditSource(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const template = file.includes('templates/')
  const strings = { buttons: [], labels: [], hints: [], errors: [], statuses: [], placeholders: [] }
  const findings = []
  // Arrays of { label } objects by variable name, for MenuButton items={accountMenu}.
  const arrays = new Map()
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isArrayLiteralExpression(node.initializer)) arrays.set(node.name.getText(source), node.initializer)
    // Error messages the code returns: string literals in a `check` object (the Settings form's validation).
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'check' && node.initializer) {
      const walk = (inner) => {
        if (ts.isStringLiteral(inner) && /^[A-Z]/.test(inner.text)) {
          strings.errors.push({ text: inner.text, file })
          if (VAGUE_ERRORS.includes(bare(inner.text))) findings.push({ rule: 'vague-error', text: inner.text, where: file })
        }
        ts.forEachChild(inner, walk)
      }
      walk(node.initializer)
    }
    // Status messages set in code: setNotice('...') and announce('...').
    if (ts.isCallExpression(node) && /^(setNotice|announce)$/.test(node.expression.getText(source)) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0]) && node.arguments[0].text) {
      strings.statuses.push({ text: node.arguments[0].text, file })
    }
    const opening = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : undefined
    if (opening) {
      const tag = opening.tagName.getText(source)
      const attributes = attributesOf(opening)
      const line = source.getLineAndCharacterOfPosition(opening.getStart(source)).line + 1
      const where = `${file}:${line}`
      if (BUTTONS.has(tag)) {
        const text = attributes['aria-label'] ? literal(attributes['aria-label']) : ts.isJsxElement(node) ? textOf(node.children, source) : undefined
        if (text && text !== '…') {
          strings.buttons.push({ text, file })
          if (GENERIC.includes(bare(text))) findings.push({ rule: 'generic', text, where })
          else if (template && !/\s/.test(text) && !(text in ONE_WORD)) findings.push({ rule: 'one-word', text, where })
        }
        if (tag === 'MenuButton' && attributes.items) {
          const init = attributes.items.initializer
          const expression = init && ts.isJsxExpression(init) ? init.expression : undefined
          const array = expression && ts.isArrayLiteralExpression(expression) ? expression : expression && ts.isIdentifier(expression) ? arrays.get(expression.text) : undefined
          for (const item of array?.elements ?? []) {
            const labelProperty = ts.isObjectLiteralExpression(item) ? item.properties.find((property) => property.name?.getText(source) === 'label') : undefined
            const value = labelProperty && ts.isPropertyAssignment(labelProperty) && ts.isStringLiteralLike(labelProperty.initializer) ? labelProperty.initializer.text : undefined
            if (!value) continue
            strings.buttons.push({ text: value, file })
            if (GENERIC.includes(bare(value))) findings.push({ rule: 'generic', text: value, where })
          }
        }
      }
      if (FIELDS.has(tag)) {
        for (const [kind, name] of [['labels', 'label'], ['hints', 'hint'], ['errors', 'error']]) {
          const value = attributes[name] ? literal(attributes[name]) : undefined
          if (value) strings[kind].push({ text: value, file })
          if (value && kind === 'errors' && VAGUE_ERRORS.includes(bare(value))) findings.push({ rule: 'vague-error', text: value, where })
        }
      }
      if (tag === 'Alert') {
        const title = attributes.title ? literal(attributes.title) : undefined
        if (title) strings.statuses.push({ text: title, file })
        const body = ts.isJsxElement(node) ? textOf(node.children, source) : ''
        if (body && /[A-Za-z]/.test(body)) strings.statuses.push({ text: body, file })
      }
      if (attributes.placeholder) {
        const text = literal(attributes.placeholder) ?? '…'
        // A field component has its own visible label (the `label` prop); a native control needs a name of its own.
        const labelled = FIELDS.has(tag) ? !!attributes.label : !!(attributes['aria-label'] || attributes['aria-labelledby'] || insideLabel(opening))
        strings.placeholders.push({ text, file, labelled })
        if (!labelled) findings.push({ rule: 'placeholder-without-label', text, where })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { strings, findings }
}

function computeAudit() {
  const strings = { buttons: [], labels: [], hints: [], errors: [], statuses: [], placeholders: [] }
  const findings = []
  for (const path of ROOTS.flatMap(tsxFiles).sort()) {
    const file = relative('src', path)
    const result = auditSource(file, readFileSync(path, 'utf8'))
    for (const kind of Object.keys(strings)) strings[kind].push(...result.strings[kind])
    findings.push(...result.findings)
  }
  // One entry per text, with the files that use it, in order.
  const merged = Object.fromEntries(
    Object.entries(strings).map(([kind, list]) => {
      const byText = new Map()
      for (const { file, ...item } of list) {
        const entry = byText.get(item.text) ?? { ...item, files: [] }
        if (!entry.files.includes(file)) entry.files.push(file)
        byText.set(item.text, entry)
      }
      return [kind, [...byText.values()]]
    }),
  )
  return { strings: merged, findings, generic: GENERIC, vagueErrors: VAGUE_ERRORS, oneWord: ONE_WORD }
}

const serialise = (audit) => `${JSON.stringify({ note: 'Generated by scripts/writing-audit.mjs --write. Do not edit.', ...audit }, null, 2)}\n`

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())
if (isMain) {
  const mode = process.argv[2]
  if (mode === '--write') {
    writeFileSync(OUT, serialise(computeAudit()))
    console.log(`Wrote ${OUT}`)
  } else if (mode === '--file') {
    const path = process.argv[3]
    console.log(JSON.stringify(auditSource(path, readFileSync(path, 'utf8')).findings))
  } else {
    const audit = computeAudit()
    const stale = !existsSync(OUT) || readFileSync(OUT, 'utf8') !== serialise(audit)
    if (mode === '--report') {
      console.log(JSON.stringify({ stale, findings: audit.findings }))
    } else {
      if (stale) console.error(`${OUT} is stale: run node scripts/writing-audit.mjs --write`)
      for (const finding of audit.findings) console.error(`${finding.rule}: "${finding.text}" at ${finding.where}`)
      const ok = !stale && audit.findings.length === 0
      console.log(ok ? 'WRITING AUDIT OK' : 'WRITING AUDIT FAILED')
      process.exit(ok ? 0 : 1)
    }
  }
}
