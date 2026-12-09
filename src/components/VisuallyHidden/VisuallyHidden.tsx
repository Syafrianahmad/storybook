import type { ComponentPropsWithRef } from 'react'
import './VisuallyHidden.css'

/** The props of a native `<span>`. Give it an `id` so aria-labelledby or aria-describedby can point at it. */
export type VisuallyHiddenProps = ComponentPropsWithRef<'span'> & {
  /** The text screen readers read. Text only: never a focusable control. */
  children?: ComponentPropsWithRef<'span'>['children']
}

/**
 * Text that screen readers read and the screen does not show: a name for an icon-only control, a caption, a count.
 * It renders a `<span>`. For another element (a heading, a caption), put the class `visually-hidden` on it instead.
 * Never put a focusable control inside: it would take focus where nobody can see it.
 */
export function VisuallyHidden({ className, ...rest }: VisuallyHiddenProps) {
  return <span className={['visually-hidden', className].filter(Boolean).join(' ')} {...rest} />
}
