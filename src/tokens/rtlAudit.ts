// Physical left/right CSS in the component and template style sheets. Right-to-left text needs logical properties
// (margin-inline-start, inset-inline-end, text-align: start), which flip with `dir`; left and right do not.
// The Right-to-left page shows the result, and foundations.test.ts fails on a physical property that has no entry in
// ALLOWED_PHYSICAL, or on an entry nothing matches any more.
import { declarations } from './cssRules'
import type { Rule } from './cssRules'

// A property that names a side, whatever its value.
const SIDE_PROPERTY = /^(left|right|(margin|padding|scroll-margin|scroll-padding)-(left|right)|border-(left|right)(-(width|style|color))?|border-(top|bottom)-(left|right)-radius)$/
// A property that is physical only with a left or right value.
const SIDE_VALUE_PROPERTY = /^(text-align|float|clear|caption-side|resize)$/
const SIDE_VALUE = /\b(left|right)\b/

// The logical properties the sheets use instead, counted for the page.
export const LOGICAL = /^((margin|padding|border|inset|scroll-margin|scroll-padding)-inline(-(start|end))?(-(width|style|color))?|inset-inline|border-(start|end)-(start|end)-radius)$/

export type Physical = { key: string; file: string; selector: string; at: string[]; property: string; value: string }

/** Every physical left/right declaration. key = "File.css selector property", the allow-list key. */
export function physicalDeclarations(rules: Rule[]): Physical[] {
  return rules.flatMap((rule) =>
    declarations(rule)
      .filter(([property, value]) => SIDE_PROPERTY.test(property) || (SIDE_VALUE_PROPERTY.test(property) && SIDE_VALUE.test(value)))
      .map(([property, value]) => ({ key: `${rule.file} ${rule.selector} ${property}`, file: rule.file, selector: rule.selector, at: rule.at, property, value })),
  )
}

export const logicalDeclarations = (rules: Rule[]) => rules.flatMap((rule) => declarations(rule).filter(([property]) => LOGICAL.test(property)))

// Each physical declaration that is right in both directions, with the reason. A new one fails the test until it is
// changed to a logical property or listed here with a reason someone can check.
export const ALLOWED_PHYSICAL: Record<string, string> = {
  'Tabs.css .tabs__list[data-indicator]::after left':
    'The underline is moved by --tabs-x, the tab’s offsetLeft, which is measured from the left edge in both directions. check:browser proves it sits under the selected tab in right-to-left text.',
  'Checkbox.css .checkbox:has(.checkbox__input:disabled:checked)::after border-right':
    'Draws the tick of a disabled, checked box: two borders turned 45 degrees. A tick is not directional, so it is the same in both directions.',
  'Accordion.css .accordion__summary::after border-right':
    'Draws the chevron: two borders turned to point down (up when open). Up and down do not flip.',
  'Button.css .btn__spinner border-right-color':
    'The gap in the spinning ring of a busy button. It turns all the way round, so its side carries no direction.',
  'Dashboard.css .dash__account .btn::after border-right': 'The Account menu’s chevron, turned to point down. Up and down do not flip.',
  'Dashboard.css .dash__data summary::after border-right': 'The “Show data as a table” chevron, turned to point down (up when open). Up and down do not flip.',
}

export function auditPhysical(rules: Rule[]) {
  const found = physicalDeclarations(rules)
  return {
    found,
    unlisted: found.filter((item) => !(item.key in ALLOWED_PHYSICAL)),
    stale: Object.keys(ALLOWED_PHYSICAL).filter((key) => !found.some((item) => item.key === key)),
  }
}
