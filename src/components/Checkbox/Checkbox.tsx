import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import './Checkbox.css'

export type CheckboxProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'> & {
  /** The text beside the box. It is the accessible name. */
  label: ReactNode
}

// A native checkbox inside its label: a click on the text toggles it, and the browser handles Space and the checked state.
export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={['checkbox', className].filter(Boolean).join(' ')}>
      <input type="checkbox" className="checkbox__input" {...rest} />
      <span className="checkbox__label">{label}</span>
    </label>
  )
}
