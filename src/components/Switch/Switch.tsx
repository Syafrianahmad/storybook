import { useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import './Switch.css'

export type SwitchProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'role'> & {
  /** The text beside the switch. It is the accessible name, so it names the setting, not its state. */
  label: ReactNode
  /** Help text under the switch, read as its description. */
  hint?: string
}

// A native checkbox with role="switch": the browser handles Space, the checked state and the form value, and a screen
// reader says "on" or "off" from that state. The words On and Off are never written on it, so they do not join the name.
// On screen the state is the knob's side and, when on, a check inside the knob: not colour alone.
export function Switch({ label, hint, className, 'aria-describedby': describedByProp, ...rest }: SwitchProps) {
  const hintId = `${useId()}-hint`
  const describedBy = [hint && hintId, describedByProp].filter(Boolean).join(' ')
  return (
    <div className={['switch', className].filter(Boolean).join(' ')}>
      <label className="switch__row">
        <span className="switch__track">
          <input type="checkbox" role="switch" className="switch__input" {...rest} aria-describedby={describedBy || undefined} />
          <span className="switch__knob" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" focusable="false">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
        </span>
        <span className="switch__label">{label}</span>
      </label>
      {hint && (
        <p className="switch__hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  )
}
