import { useId } from 'react'
import type { AriaAttributes, ReactNode } from 'react'

// The frame TextField, Select and Textarea share: a visible label, an optional hint, the control, and an error slot
// that always exists, so a one-line error never moves what is below the field. Not exported from the package: each
// component keeps its own typed props, and this keeps one copy of the wiring.

/** What the control needs from the frame. Spread it onto the native element after the consumer's own props. */
export type FieldControlProps = {
  id: string
  'aria-describedby': string | undefined
  'aria-invalid': AriaAttributes['aria-invalid']
}

type FieldProps = {
  label: string
  hint?: string
  error?: string
  required?: boolean
  requiredLabel: string
  /** The consumer's id for the control; one is generated without it. */
  id?: string
  /** The consumer's aria-describedby: added after the hint and error, never swapped in for them. */
  describedBy?: string
  /** Ids of more text under the control (Textarea's counter), described after the hint and before the error. */
  extraDescribedBy?: string
  /** The consumer's aria-invalid: an error wins over it. */
  invalid?: AriaAttributes['aria-invalid']
  /** A modifier class on the frame, such as 'tf--select'. */
  frameClassName?: string
  /** Shown between the control and the error slot (Textarea's counter). */
  after?: ReactNode
  /** false: the error is not read out when it appears (an error summary does that); it stays the control's description. */
  announceError?: boolean
  children: (control: FieldControlProps) => ReactNode
}

export function Field({
  label,
  hint,
  error,
  required,
  requiredLabel,
  id,
  describedBy,
  extraDescribedBy,
  invalid,
  frameClassName,
  after,
  announceError = true,
  children,
}: FieldProps) {
  const generated = useId()
  const controlId = id ?? generated
  const hintId = `${controlId}-hint`
  const errorId = `${controlId}-error`
  const ids = [hint && hintId, extraDescribedBy, error && errorId, describedBy].filter(Boolean).join(' ')
  return (
    <div className={['tf', frameClassName].filter(Boolean).join(' ')}>
      <label className="tf__label" id={`${controlId}-label`} htmlFor={controlId}>
        {required ? `${label} ${requiredLabel}` : label}
      </label>
      {hint && (
        <p className="tf__hint" id={hintId}>
          {hint}
        </p>
      )}
      {children({ id: controlId, 'aria-describedby': ids || undefined, 'aria-invalid': error ? true : invalid })}
      {after}
      <div className="tf__error" id={errorId}>
        {error && (
          <>
            <svg className="tf__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v5M12 16.5v.01" />
            </svg>
            <span role={announceError ? 'alert' : undefined}>{error}</span>
          </>
        )}
      </div>
    </div>
  )
}
