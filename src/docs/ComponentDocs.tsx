import { useContext } from 'react'
import { ArgTypes, Canvas, DocsContext, DocsPage, Primary, Title } from '@storybook/addon-docs/blocks'
import { GUIDES, type Proof } from './componentGuides'
import './ComponentDocs.css'

// The docs page of every component (preview.tsx sets it as docs.page), in one order, as Primer and Carbon do:
// lead, main example, variants in one grid, when to use it, keyboard, ARIA, props. Pages with no guide in
// componentGuides.ts (none now) fall back to Storybook's own page.
//
// The variants are the stories the docs page shows (tag autodocs): the 3 to 6 in the sidebar. Stories tagged
// ['!dev', '!autodocs'] are tests; the keyboard and ARIA tables link to the ones that prove each row.

const storyId = (componentId: string, exportName: string) =>
  `${componentId}--${exportName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`

function ProofLink({ proof, componentId }: { proof: Proof; componentId: string }) {
  if ('check' in proof) {
    return (
      <>
        Real key press in <code>check:browser</code>
      </>
    )
  }
  return (
    <a href={`./?path=/story/${storyId(componentId, proof.story)}`} target="_top">
      {proof.story.replace(/([a-z0-9])([A-Z])/g, '$1 $2')} story
    </a>
  )
}

export function ComponentDocs() {
  const context = useContext(DocsContext)
  // With no id, the first story of the file: its title and componentId are the component's.
  const { title, componentId } = context.storyById()
  const guide = GUIDES[title]
  if (!guide) return <DocsPage />

  const [, ...variants] = context.componentStories().filter((story) => story.tags.includes('autodocs'))

  return (
    <div className="cdocs">
      {/* The title and its lead are one block: the lead belongs to the title, so it sits close under it. */}
      <header className="cdocs__head">
        <Title />
        <p className="cdocs__lead">{guide.lead}</p>
      </header>
      <Primary />

      {variants.length > 0 && (
        <section aria-labelledby="cdocs-variants">
          <h2 id="cdocs-variants">Variants</h2>
          <div className="cdocs__grid">
            {variants.map((story) => (
              <figure key={story.id} className="cdocs__variant">
                <figcaption>{story.name}</figcaption>
                <Canvas of={story.moduleExport} sourceState="none" withToolbar={false} />
              </figure>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="cdocs-when">
        <h2 id="cdocs-when">When to use it</h2>
        <div className="cdocs__dodont">
          <div className="cdocs__do">
            <h3>
              <span aria-hidden="true">✓ </span>Use it for
            </h3>
            <ul>
              {guide.use.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div className="cdocs__dont">
            <h3>
              <span aria-hidden="true">✗ </span>Do not use it for
            </h3>
            <ul>
              {guide.avoid.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="cdocs-keyboard">
        <h2 id="cdocs-keyboard">Keyboard</h2>
        {guide.keyboard.length > 0 && (
          <table className="cdocs__table">
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">What it does</th>
                <th scope="col">Tested by</th>
              </tr>
            </thead>
            <tbody>
              {guide.keyboard.map((row) => (
                <tr key={row.keys}>
                  <th scope="row">
                    <kbd>{row.keys}</kbd>
                  </th>
                  <td>{row.action}</td>
                  <td>
                    <ProofLink proof={row.proof} componentId={componentId} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {guide.keyboardNote && <p className="cdocs__note">{guide.keyboardNote}</p>}
      </section>

      <section aria-labelledby="cdocs-aria">
        <h2 id="cdocs-aria">ARIA</h2>
        <table className="cdocs__table">
          <thead>
            <tr>
              <th scope="col">What</th>
              <th scope="col">What it means</th>
              <th scope="col">Tested by</th>
            </tr>
          </thead>
          <tbody>
            {guide.aria.map((row) => (
              <tr key={`${row.kind} ${row.what}`}>
                <th scope="row">
                  <span className="cdocs__kind">{row.kind}</span> {row.what}
                </th>
                <td>{row.meaning}</td>
                <td>
                  <ProofLink proof={row.proof} componentId={componentId} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="cdocs-props">
        <h2 id="cdocs-props">Props</h2>
        {/* Focusable and named, so a keyboard can scroll it when it is wider than the page. */}
        <div className="cdocs__props" role="region" aria-labelledby="cdocs-props" tabIndex={0}>
          <ArgTypes />
        </div>
      </section>
    </div>
  )
}
