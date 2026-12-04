import type { ComponentPropsWithRef } from 'react'
import { Field } from './Field'
import './TextField.css'

export type TextFieldProps = ComponentPropsWithRef<'input'> & {
  label: string
  hint?: string
  error?: string
  /** Text read after the label when the field is required. Default '(required)'; translate it here. */
  requiredLabel?: string
}

// The consumer decides when an error shows (usually after blur); TextField only wires it up.
// The label, hint, error slot and aria-describedby come from Field, which Select and Textarea share.
export function TextField({
  label,
  hint,
  error,
  requiredLabel = '(required)',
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
      id={id}
      describedBy={describedBy}
      invalid={invalid}
    >
      {(control) => <input className={['tf__input', className].filter(Boolean).join(' ')} {...rest} {...control} />}
    </Field>
  )
}
