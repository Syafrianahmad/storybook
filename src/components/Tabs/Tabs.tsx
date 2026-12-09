import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import './Tabs.css'

export type TabItem = {
  /** Unique in the list. `value`, `defaultValue` and `onChange` name a tab by this id. */
  id: string
  /** The tab's text, and its accessible name. */
  label: string
  /** The panel shown when the tab is selected. */
  content: ReactNode
}

export type TabsProps = {
  /** Names the tab list for screen readers. */
  label: string
  /** The tabs, in order. */
  items: TabItem[]
  /** Id of the selected tab. Set it to control selection: then a change only moves the tab when the app updates `value`. */
  value?: string
  /** Id of the tab selected first, when `value` is not set. Defaults to the first item. */
  defaultValue?: string
  /** Called with the id of the tab the person selects, by click or arrow key. */
  onChange?: (id: string) => void
}

// Controls a panel can hold. A panel with one of them is not a tab stop itself (WAI-ARIA tabs pattern).
const CONTROL =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [contenteditable], [tabindex]:not([tabindex="-1"])'

// Roving tabindex: only the selected tab is a tab stop, arrow keys move between tabs.
// Selection follows focus, which suits panels that are already loaded.
export function Tabs({ label, items, value, defaultValue, onChange }: TabsProps) {
  const base = useId()
  const [owned, setOwned] = useState(defaultValue ?? items[0]?.id)
  // A requested id that matches no item (items still loading, or a value that is wrong) falls back to the first item,
  // so the list always has one tab stop.
  const requested = value ?? owned
  const selected = items.some((item) => item.id === requested) ? requested : items[0]?.id
  const selectedIndex = items.findIndex((item) => item.id === selected)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const listRef = useRef<HTMLDivElement>(null)
  const panelRefs = useRef<(HTMLDivElement | null)[]>([])

  // A panel of text gets tabindex 0, so it can be reached and scrolled; a panel that holds a control does not, so Tab
  // goes from the tab straight to that control. Set on the element, after each render, because the content is any node.
  // Server HTML has no tabindex on the panels until this runs.
  // ponytail: a control that the content adds later by itself (its own state, not new items) is not seen until Tabs renders again.
  useLayoutEffect(() => {
    for (const panel of panelRefs.current) {
      if (!panel) continue
      if (panel.querySelector(CONTROL)) panel.removeAttribute('tabindex')
      else panel.tabIndex = 0
    }
  })

  // Which edges have tabs scrolled out of view, so the list can fade them.
  const [more, setMore] = useState({ start: false, end: false })
  // The list's text direction, from its computed style (dir on any ancestor), for the fade's side.
  const [rtl, setRtl] = useState(false)
  // A strip that cannot show two tabs side by side (a narrow screen with large text) wraps instead of scrolling:
  // scrolling would show one tab at a time and hide the rest. The widest tab decides, so the choice does not depend
  // on which tab is selected or how far the list is scrolled, and wrapping does not change it back.
  const [wrap, setWrap] = useState(false)
  const measure = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const widest = Math.max(0, ...tabRefs.current.map((tab) => tab?.offsetWidth ?? 0))
    const nextWrap = tabRefs.current.length > 1 && widest * 2 > list.clientWidth
    setWrap(nextWrap)
    // scrollLeft is 0 at the start edge. In right-to-left text it goes negative towards the end (the left).
    const rightToLeft = getComputedStyle(list).direction === 'rtl'
    setRtl(rightToLeft)
    const scrolled = rightToLeft ? -list.scrollLeft : list.scrollLeft
    const start = !nextWrap && scrolled > 1
    const end = !nextWrap && scrolled + list.clientWidth < list.scrollWidth - 1
    setMore((current) => (current.start === start && current.end === end ? current : { start, end }))
  }, [])
  // Tabs can arrive or grow without the list box changing size, so the observer stays silent: measure again.
  useLayoutEffect(() => measure(), [items, measure])
  // Scroll the list only: scrollIntoView would also scroll the page to a tab below the fold.
  useLayoutEffect(() => {
    const list = listRef.current
    const tab = tabRefs.current[selectedIndex]
    if (!list || !tab) return
    const pad = parseFloat(getComputedStyle(list).scrollPaddingInlineStart) || 0
    const box = list.getBoundingClientRect()
    const { left, right } = tab.getBoundingClientRect()
    if (left < box.left + pad) list.scrollLeft -= box.left + pad - left
    else if (right > box.right - pad) list.scrollLeft += right - (box.right - pad)
  }, [selectedIndex])
  // The sliding underline: the selected tab's offset and width, as custom properties on the list (CSS draws it).
  // offsetLeft is measured inside the list from its left edge, in either text direction, so the bar scrolls with the
  // tabs; Tabs.css places the bar from the left edge too.
  const placeIndicator = useCallback(() => {
    const list = listRef.current
    const tab = tabRefs.current[selectedIndex]
    if (!list) return
    if (!tab) {
      delete list.dataset.indicator
      return
    }
    list.style.setProperty('--tabs-x', `${tab.offsetLeft}px`)
    // The top of the tab's bottom border, so the bar also sits under a tab on an upper row when the tabs wrap.
    list.style.setProperty('--tabs-y', `${tab.offsetTop + tab.clientTop + tab.clientHeight}px`)
    list.style.setProperty('--tabs-w', `${tab.offsetWidth}`)
    list.dataset.indicator = ''
  }, [selectedIndex])
  useLayoutEffect(() => placeIndicator(), [items, wrap, placeIndicator])
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    // A tab can change width without the list doing so (a web font loads, the text grows), so the tabs are watched too.
    const observer = new ResizeObserver(() => {
      measure()
      placeIndicator()
    })
    observer.observe(list)
    for (const tab of tabRefs.current) if (tab) observer.observe(tab)
    return () => observer.disconnect()
  }, [measure, placeIndicator, items])
  const tabId = (id: string) => `${base}-tab-${id}`
  const panelId = (id: string) => `${base}-panel-${id}`

  const select = (index: number) => {
    const { id } = items[index]
    tabRefs.current[index]?.focus()
    if (id !== selected) {
      if (value === undefined) setOwned(id)
      onChange?.(id)
    }
  }

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = items.length - 1
    const next = index === last ? 0 : index + 1
    const previous = index === 0 ? last : index - 1
    // The arrows follow the screen: in right-to-left text the next tab is on the left, so ArrowLeft goes to it.
    const flipped = getComputedStyle(event.currentTarget).direction === 'rtl'
    const targets: Record<string, number> = {
      ArrowRight: flipped ? previous : next,
      ArrowLeft: flipped ? next : previous,
      Home: 0,
      End: last,
    }
    if (!(event.key in targets)) return
    event.preventDefault()
    select(targets[event.key])
  }

  return (
    <div className="tabs">
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        className="tabs__list"
        data-more-start={more.start || undefined}
        data-more-end={more.end || undefined}
        data-wrap={wrap || undefined}
        data-rtl={rtl || undefined}
        onScroll={measure}
      >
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
      {items.map((item, index) => (
        <div
          key={item.id}
          ref={(element) => {
            panelRefs.current[index] = element
          }}
          role="tabpanel"
          id={panelId(item.id)}
          aria-labelledby={tabId(item.id)}
          hidden={item.id !== selected}
          className="tabs__panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  )
}
