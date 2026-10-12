import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Button } from '../Button/Button'
import type { ButtonProps } from '../Button/Button'
import './MenuButton.css'

export type MenuItem = { id: string; label: string }

export type MenuButtonProps = {
  /** The text of the button that opens the menu. */
  children: ReactNode
  items: MenuItem[]
  /** Called with the id of the chosen item. The menu closes first. */
  onSelect: (id: string) => void
  variant?: ButtonProps['variant']
}

// The WAI-ARIA menu button pattern. The trigger opens the menu and focus moves into it; arrow keys, Home and End
// move between items and wrap at the ends. Escape and a choice return focus to the trigger; Tab moves on from the
// trigger, and a press outside closes the menu.
export function MenuButton({ children, items, onSelect, variant = 'secondary' }: MenuButtonProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const openOnLast = useRef(false) // ArrowUp opens on the last item, as the pattern asks
  const trigger = () => wrapperRef.current?.querySelector<HTMLButtonElement>('.menu-button__trigger')

  // A document listener, not a blur check: Safari does not focus a button on click, so blur would close the menu before the click lands.
  useEffect(() => {
    if (!open) return
    itemRefs.current[openOnLast.current ? items.length - 1 : 0]?.focus()
    openOnLast.current = false
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, items.length])

  const close = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) trigger()?.focus()
  }

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    openOnLast.current = event.key === 'ArrowUp'
    setOpen(true)
  }

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }
    if (event.key === 'Tab') {
      // Focus moves to the trigger first: the menu unmounts before the browser's own Tab step, so focus must not sit on an item that is removed.
      close(true)
      return
    }
    const last = items.length - 1
    const index = itemRefs.current.indexOf(event.target as HTMLButtonElement)
    const targets: Record<string, number> = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index <= 0 ? last : index - 1,
      Home: 0,
      End: last,
    }
    if (!(event.key in targets)) return
    event.preventDefault()
    itemRefs.current[targets[event.key]]?.focus()
  }

  const choose = (itemId: string) => {
    close(true)
    onSelect(itemId)
  }

  return (
    <div ref={wrapperRef} className="menu-button">
      <Button
        id={`${id}-trigger`}
        className="menu-button__trigger"
        variant={variant}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onTriggerKeyDown}
      >
        {children}
      </Button>
      {open && (
        <div
          id={`${id}-menu`}
          role="menu"
          aria-labelledby={`${id}-trigger`}
          className="menu-button__menu"
          onKeyDown={onMenuKeyDown}
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              ref={(element) => {
                itemRefs.current[index] = element
              }}
              type="button"
              role="menuitem"
              className="menu-button__item"
              onClick={() => choose(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
