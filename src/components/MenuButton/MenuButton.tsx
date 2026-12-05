import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Button } from '../Button/Button'
import type { ButtonProps } from '../Button/Button'
import './MenuButton.css'

export type MenuItem = {
  /** Passed to `onSelect` when the item is chosen. Unique in the menu. */
  id: string
  /** The text of the item: a verb and an object, such as "Duplicate project". */
  label: string
}

export type MenuButtonProps = {
  /** The text of the button that opens the menu. */
  children: ReactNode
  /** The menu's items, in order. With none, the button gets aria-disabled, stays in the tab order and does not open. */
  items: MenuItem[]
  /** Called with the id of the chosen item. The menu closes first. */
  onSelect: (id: string) => void
  /** The button's look, as Button's `variant`. Default `secondary`. */
  variant?: ButtonProps['variant']
}

// The WAI-ARIA menu button pattern. The trigger opens the menu and focus moves into it; arrow keys, Home and End
// move between items and wrap at the ends. Escape and a choice return focus to the trigger; Tab moves on from the
// trigger, and a press outside closes the menu.
export function MenuButton({ children, items, onSelect, variant = 'secondary' }: MenuButtonProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const empty = items.length === 0
  // Items that empty close the menu, so they cannot bring it back when they fill again. Setting state during render
  // is React's pattern for this: React re-renders before the DOM is written.
  if (open && empty) setOpen(false)
  const showing = open && !empty // an empty menu is never shown
  const wrapperRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const openOnLast = useRef(false) // ArrowUp opens on the last item, as the pattern asks
  const wasShowing = useRef(false) // `showing` at the previous commit
  const trigger = () => wrapperRef.current?.querySelector<HTMLButtonElement>('.menu-button__trigger')

  // The menu opens from the trigger's start edge. If that puts it past an edge of the screen (a trigger near the right
  // edge), it lines up with the trigger's end instead, unless that is worse. Measured before paint, once per opening:
  // the menu element is new each time, so it always starts without the modifier.
  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!showing || !menu) return
    const overflow = () => {
      const box = menu.getBoundingClientRect()
      return Math.max(0, -box.left) + Math.max(0, box.right - document.documentElement.clientWidth)
    }
    const atStart = overflow()
    if (atStart <= 0) return
    menu.classList.add('menu-button__menu--end')
    if (overflow() > atStart) menu.classList.remove('menu-button__menu--end')
  }, [showing])

  // Focus moves in only when the user opens the menu. Items that change while it is open leave focus alone, unless
  // the focused item is removed (the effect below). Emptying closes it (above), so items that come back do not reopen it.
  // A document listener, not a blur check: Safari does not focus a button on click, so blur would close the menu before the click lands.
  useEffect(() => {
    if (!showing) return
    const first = openOnLast.current ? itemRefs.current.findLast(Boolean) : itemRefs.current[0]
    first?.focus()
    openOnLast.current = false
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [showing])

  // The focused item was removed, so focus fell to <body>: move it to the last item, or to the trigger if the menu
  // closed. wasShowing keeps this off mount and off a menu that was already closed, where <body> is the normal focus.
  useEffect(() => {
    const lost = wasShowing.current && document.activeElement === document.body
    wasShowing.current = showing
    if (!lost) return
    if (showing) itemRefs.current.findLast(Boolean)?.focus()
    else trigger()?.focus()
  }, [showing, items])

  const close = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) trigger()?.focus()
  }

  // Nothing to open: ignore the keys too, or ArrowUp would leave openOnLast set for the next time the menu opens.
  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (empty || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return
    event.preventDefault()
    openOnLast.current = event.key === 'ArrowUp'
    setOpen(true)
  }

  const onTriggerClick = () => {
    if (!empty) setOpen((current) => !current)
  }

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      // The menu may sit inside a Dialog, which also closes on Escape: stop here so only the menu closes.
      event.stopPropagation()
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
        aria-expanded={showing}
        aria-controls={showing ? `${id}-menu` : undefined}
        // Nothing to open: `disabled` would drop focus to the body, so the trigger stays focusable and ignores activation.
        aria-disabled={empty || undefined}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKeyDown}
      >
        {children}
      </Button>
      {showing && (
        <div
          ref={menuRef}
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
