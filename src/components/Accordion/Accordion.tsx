import type { ReactNode } from 'react'
import './Accordion.css'

export type AccordionItem = { id: string; title: string; content: ReactNode }

export type AccordionProps = {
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
