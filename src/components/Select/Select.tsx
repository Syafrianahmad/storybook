import type { ComponentPropsWithRef } from 'react'
import { Field } from '../TextField/Field'
import '../TextField/TextField.css'
import './Select.css'

export type SelectProps = ComponentPropsWithRef<'select'> & {
  /** The `<option>` elements (and `<optgroup>`s), as in a native select. */
  children?: ComponentPropsWithRef<'select'>['children']
  /** The value selected first, when `value` is not set. */
  defaultValue?: ComponentPropsWithRef<'select'>['defaultValue']
  /** The visible label. It is the accessible name. */
  label: string
  /** Help text under the label. Read as the description, before the error. */
  hint?: string
  /** Shown under the select and marks it invalid. The consumer decides when, usually after a change or on submit. */
  error?: string
  /** Text read after the label when the select is required. Default '(required)'; translate it here. */
  requiredLabel?: string
  /**
   * true (default): the error is read out when it appears (role="alert"). Set false in a form whose error summary is
   * announced on submit and takes focus, so only the summary speaks. The error stays the control's description either way.
   */
  announceError?: boolean
}

// A native <select>: the browser opens its own list (with the keyboard, type-ahead and the phone's picker), so it is not
// a custom combobox. Only the closed box is styled, with TextField's look and its label, hint and error wiring.
// The options are children: <option> and <optgroup>, as in HTML.
export function Select({
  label,
  hint,
  error,
  requiredLabel = '(required)',
  announceError,
  id,
  className,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...rest
}: SelectProps) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      requiredLabel={requiredLabel}
      announceError={announceError}
      id={id}
      describedBy={describedBy}
      invalid={invalid}
      frameClassName="tf--select"
    >
      {(control) => (
        <div className="select__box">
          <select className={['tf__input', 'select__control', className].filter(Boolean).join(' ')} {...rest} {...control} />
          {/* The arrow is drawn over the box; a click on it reaches the select underneath (pointer-events: none). */}
          <svg className="select__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      )}
    </Field>
  )
}
