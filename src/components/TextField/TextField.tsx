import type { ComponentPropsWithRef } from 'react'
import { Field } from './Field'
import './TextField.css'

export type TextFieldProps = ComponentPropsWithRef<'input'> & {
  /** The visible label. It is the accessible name. */
  label: string
  /** Help text under the label. Read as the description, before the error. */
  hint?: string
  /** Shown under the field and marks it invalid. The consumer decides when, usually after blur. */
  error?: string
  /** Text read after the label when the field is required. Default '(required)'; translate it here. */
  requiredLabel?: string
  /**
   * true (default): the error is read out when it appears (role="alert"). Set false in a form whose error summary is
   * announced on submit and takes focus, so only the summary speaks. The error stays the control's description either way.
   */
  announceError?: boolean
}

// The consumer decides when an error shows (usually after blur); TextField only wires it up.
// The label, hint, error slot and aria-describedby come from Field, which Select and Textarea share.
export function TextField({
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
}: TextFieldProps) {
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
    >
      {(control) => <input className={['tf__input', className].filter(Boolean).join(' ')} {...rest} {...control} />}
    </Field>
  )
}
