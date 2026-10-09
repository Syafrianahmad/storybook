import { useId } from 'react'
import type { ComponentPropsWithoutRef } from 'react'
import './TextField.css'

export type TextFieldProps = ComponentPropsWithoutRef<'input'> & {
  label: string
  hint?: string
  error?: string
}

// The consumer decides when an error shows (usually after blur); TextField only wires it up.
// The error slot always exists, so showing an error never moves what is below the field.
export function TextField({ label, hint, error, id, className, ...rest }: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ')
  return (
    <div className="tf">
      <label className="tf__label" htmlFor={inputId}>
        {rest.required ? `${label} (required)` : label}
      </label>
      {hint && (
        <p className="tf__hint" id={hintId}>
          {hint}
        </p>
      )}
      <input
        id={inputId}
        className={['tf__input', className].filter(Boolean).join(' ')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...rest}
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
