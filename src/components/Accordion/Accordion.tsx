import type { ReactNode } from 'react'
import './Accordion.css'

export type AccordionItem = {
  /** Unique in the list. React's key for the section. */
  id: string
  /** The text of the `<summary>` that shows and hides the panel. */
  title: string
  /** The panel, shown when the section is open. */
  content: ReactNode
}

export type AccordionProps = {
  /** The sections, in order. Every section starts closed, and any number can be open at once. */
  items: AccordionItem[]
}

// Native <details> and <summary>: the browser gives the heading its keyboard and screen reader behaviour,
// so there is no open state to keep. Sections open independently of each other.
export function Accordion({ items }: AccordionProps) {
  return (
    <div className="accordion">
      {items.map((item) => (
        <details key={item.id} className="accordion__item">
          <summary className="accordion__summary">{item.title}</summary>
          <div className="accordion__content">{item.content}</div>
        </details>
      ))}
    </div>
  )
}
