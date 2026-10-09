import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import './Tabs.css'

export type TabItem = { id: string; label: string; content: ReactNode }

export type TabsProps = {
  /** Names the tab list for screen readers. */
  label: string
  items: TabItem[]
  /** Id of the tab selected first. Defaults to the first item. */
  defaultValue?: string
  onChange?: (id: string) => void
}

// Roving tabindex: only the selected tab is a tab stop, arrow keys move between tabs.
// Selection follows focus, which suits panels that are already loaded.
export function Tabs({ label, items, defaultValue, onChange }: TabsProps) {
  const base = useId()
  const [selected, setSelected] = useState(defaultValue ?? items[0]?.id)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const tabId = (id: string) => `${base}-tab-${id}`
  const panelId = (id: string) => `${base}-panel-${id}`

  const select = (index: number) => {
    const { id } = items[index]
    tabRefs.current[index]?.focus()
    if (id !== selected) {
      setSelected(id)
      onChange?.(id)
    }
  }

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = items.length - 1
    const targets: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }
    if (!(event.key in targets)) return
    event.preventDefault()
    select(targets[event.key])
  }

  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tabs__list">
        {items.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            type="button"
            role="tab"
            id={tabId(item.id)}
            aria-selected={item.id === selected}
            aria-controls={panelId(item.id)}
            tabIndex={item.id === selected ? 0 : -1}
            className="tabs__tab"
            onClick={() => select(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={panelId(item.id)}
          aria-labelledby={tabId(item.id)}
          hidden={item.id !== selected}
          tabIndex={0}
          className="tabs__panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  )
}
