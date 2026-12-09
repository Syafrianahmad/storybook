import { useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import './Checkbox.css'

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'> & {
  /** The text beside the box. It is the accessible name. */
  label: ReactNode
  /** Help text under the box. Read as the description, before the error. */
  hint?: string
  /** Shown under the box and marks it invalid. The consumer decides when, usually after blur. */
  error?: string
  /** Added to the label when `required` is set, so it is read with the name. Default '(required)'; translate it here. */
  requiredLabel?: string
  /**
   * true (default): the error is read out when it appears (role="alert"). Set false in a form whose error summary is
   * announced on submit and takes focus, so only the summary speaks. The error stays the control's description either way.
   */
  announceError?: boolean
}

// A native checkbox inside its label: a click on the text toggles it, and the browser handles Space and the checked state.
// Hint and error sit outside the label, so they describe the box instead of joining its name.
// A fragment, not a wrapper: the label keeps its place when a hint or error appears, so focus stays on the box.
export function Checkbox({
  label,
  hint,
  error,
  requiredLabel = '(required)',
  announceError = true,
  className,
  'aria-describedby': describedByProp,
  'aria-invalid': ariaInvalid,
  onChange,
  ...rest
}: CheckboxProps) {
  const generatedId = useId()
  const hintId = `${generatedId}-hint`
  const errorId = `${generatedId}-error`
  // The consumer's ids are added, not swapped in: an extra aria-describedby must not drop the hint or error.
  const describedBy = [hint && hintId, error && errorId, describedByProp].filter(Boolean).join(' ')
  return (
    <>
      <label className={['checkbox', className].filter(Boolean).join(' ')}>
        <input
          type="checkbox"
          className="checkbox__input"
          {...rest}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy || undefined}
          onChange={(event) => {
            // Marks a change by the person, so only that one plays the check motion (not a box that loads checked).
            event.currentTarget.dataset.changed = ''
            onChange?.(event)
          }}
        />
        <span className="checkbox__label">
          {label}
          {rest.required && ` ${requiredLabel}`}
        </span>
      </label>
      {hint && (
        <p className="checkbox__hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <div className="checkbox__error" id={errorId}>
          <svg className="checkbox__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v5M12 16.5v.01" />
          </svg>
          <span role={announceError ? 'alert' : undefined}>{error}</span>
        </div>
      )}
    </>
  )
}
