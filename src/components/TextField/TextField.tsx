import { useId } from 'react'
import type { ComponentPropsWithRef } from 'react'
import './TextField.css'

export type TextFieldProps = ComponentPropsWithRef<'input'> & {
  label: string
  hint?: string
  error?: string
  /** Text read after the label when the field is required. Default '(required)'; translate it here. */
  requiredLabel?: string
}

// The consumer decides when an error shows (usually after blur); TextField only wires it up.
// The error slot always exists, so a one-line error never moves what is below the field.
export function TextField({
  label,
  hint,
  error,
  requiredLabel = '(required)',
  id,
  className,
  'aria-describedby': describedByProp,
  'aria-invalid': ariaInvalid,
  ...rest
}: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  // The consumer's ids are added, not swapped in: an extra aria-describedby must not drop the hint or error.
  const describedBy = [hint && hintId, error && errorId, describedByProp].filter(Boolean).join(' ')
  return (
    <div className="tf">
      <label className="tf__label" htmlFor={inputId}>
        {rest.required ? `${label} ${requiredLabel}` : label}
      </label>
      {hint && (
        <p className="tf__hint" id={hintId}>
          {hint}
        </p>
      )}
      <input
        id={inputId}
        className={['tf__input', className].filter(Boolean).join(' ')}
        {...rest}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={describedBy || undefined}
      />
      <div className="tf__error" id={errorId}>
        {error && (
          <>
            <svg className="tf__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v5M12 16.5v.01" />
            </svg>
            <span role="alert">{error}</span>
          </>
        )}
      </div>
    </div>
  )
}
