// The component and template style sheets as text, read at build time, for the Foundations pages. Stories only:
// Vitest blanks `?raw` CSS in Node, so the Node tests read the same files with node:fs (foundations.test.ts).
import docsCss from './TokenDocs.css?raw'

export const componentAndTemplateCss = import.meta.glob(['../components/*/*.css', '../templates/*/*.css'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** The component and template sheets, and the Foundations pages' own sheet. */
export const allCss: Record<string, string> = { ...componentAndTemplateCss, '../tokens/TokenDocs.css': docsCss }
