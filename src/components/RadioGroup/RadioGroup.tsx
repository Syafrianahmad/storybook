import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import './RadioGroup.css'

export type RadioItem = { value: string; label: ReactNode }

export type RadioGroupProps = {
  /** Names the group for screen readers. Shown above the choices. */
  label: string
  items: RadioItem[]
  /** Value of the choice shown as selected. Set it to control the group: a change then moves the radio only when the app updates `value`. */
  value?: string
  /** Value selected first, when `value` is not set. Nothing is selected by default. */
  defaultValue?: string
  onChange?: (value: string) => void
}

// Native radios share one name, so the browser makes the group one tab stop and handles the arrow keys.
export function RadioGroup({ label, items, value, defaultValue, onChange }: RadioGroupProps) {
  const name = useId()
  const [owned, setOwned] = useState(defaultValue)
  const selected = value ?? owned

  return (
    <fieldset className="radio-group">
      <legend className="radio-group__legend">{label}</legend>
      {items.map((item) => (
        <label key={item.value} className="radio-group__option">
          <input
            type="radio"
            name={name}
            value={item.value}
            checked={item.value === selected}
            className="radio-group__input"
            onChange={() => {
              if (value === undefined) setOwned(item.value)
              onChange?.(item.value)
            }}
          />
          <span>{item.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
