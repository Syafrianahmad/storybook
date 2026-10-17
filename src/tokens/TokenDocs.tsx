import { useId } from 'react'
import type { ReactNode } from 'react'
import './TokenDocs.css'

// Shared frame for the Foundations pages. Docs only: Storybook imports it, src/index.ts never does.
type TokenPageProps = { title: string; intro: string; children: ReactNode }

export function TokenPage({ title, intro, children }: TokenPageProps) {
  return (
    <main className="tokdoc">
      <header className="tokdoc__intro">
        <h1>{title}</h1>
        <p>{intro}</p>
      </header>
      {children}
    </main>
  )
}

type TokenSectionProps = { title: string; children: ReactNode }

export function TokenSection({ title, children }: TokenSectionProps) {
  const id = useId()
  return (
    <section className="tokdoc__section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  )
}
