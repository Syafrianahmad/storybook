import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import './RadioGroup.css'

export type RadioItem = {
  /** The value the form submits and `onChange` receives. Unique in the group. */
  value: string
  /** The text beside the radio. It is the choice's accessible name. */
  label: ReactNode
}

export type RadioGroupProps = {
  /** Names the group for screen readers. Shown above the choices. */
  label: string
  /** The choices, in order. */
  items: RadioItem[]
  /** Value of the choice shown as selected. Set it to control the group: a change then moves the radio only when the app updates `value`. */
  value?: string
  /** Value selected first, when `value` is not set. Nothing is selected by default. */
  defaultValue?: string
  /** Called with the value of the choice the person selects. */
  onChange?: (value: string) => void
  /** The field name a form submits the choice under. Generated when not set, so two groups never share one. */
  name?: string
  /** Turns off every choice of the group. */
  disabled?: boolean
  /** Marks every choice as required and adds `requiredLabel` to the legend. */
  required?: boolean
  /** Added to the legend when `required` is set, so it is read with the name. Defaults to "(required)". */
  requiredLabel?: string
  /** Help text under the legend. Read as the description, before the error. */
  hint?: string
  /** Shown under the choices and marks each one invalid. The consumer decides when, usually after the group loses focus. */
  error?: string
  /**
   * true (default): the error is read out when it appears (role="alert"). Set false in a form whose error summary is
   * announced on submit and takes focus, so only the summary speaks. The error stays the control's description either way.
   */
  announceError?: boolean
  /** `horizontal` puts the choices on one row, for a short filter. They wrap to the next line when the row is too narrow. Default `vertical`. */
  orientation?: 'vertical' | 'horizontal'
}

// Native radios share one name, so the browser makes the group one tab stop and handles the arrow keys.
export function RadioGroup({
  label,
  items,
  value,
  defaultValue,
  onChange,
  name,
  disabled,
  required,
  requiredLabel = '(required)',
  hint,
  error,
  announceError = true,
  orientation = 'vertical',
}: RadioGroupProps) {
  const generatedId = useId()
  const [owned, setOwned] = useState(defaultValue)
  const selected = value ?? owned
  const hintId = `${generatedId}-hint`
  const errorId = `${generatedId}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ')

  return (
    <fieldset
      className={orientation === 'horizontal' ? 'radio-group radio-group--horizontal' : 'radio-group'}
      disabled={disabled} aria-describedby={describedBy || undefined}>
      <legend className="radio-group__legend">
        {label}
        {required && ` ${requiredLabel}`}
      </legend>
      {hint && (
        <p className="radio-group__hint" id={hintId}>
          {hint}
        </p>
      )}
      {items.map((item) => (
        <label key={item.value} className="radio-group__option">
          <input
            type="radio"
            name={name ?? generatedId}
            value={item.value}
            checked={item.value === selected}
            className="radio-group__input"
            required={required}
            aria-invalid={error ? true : undefined}
            onChange={(event) => {
              // Marks a choice by the person, so only that one plays the motion (not the radio checked on load).
              event.currentTarget.dataset.changed = ''
              if (value === undefined) setOwned(item.value)
              onChange?.(item.value)
            }}
          />
          <span>{item.label}</span>
        </label>
      ))}
      {error && (
        <div className="radio-group__error" id={errorId}>
          <svg className="radio-group__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v5M12 16.5v.01" />
          </svg>
          <span role={announceError ? 'alert' : undefined}>{error}</span>
        </div>
      )}
    </fieldset>
  )
}
