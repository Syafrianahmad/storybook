import { useEffect, useId, useRef, useState } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import '../VisuallyHidden/VisuallyHidden.css'
import './Table.css'

export type TableSortDirection = 'ascending' | 'descending'
export type TableSort = { column: string; direction: TableSortDirection }

export type TableColumn<Row> = {
  /** Unique in the table. The sort order names the column by this id. */
  id: string
  /** The column header. Its text is also the sort button's name. */
  header: ReactNode
  /** What the cell of this column shows for a row. */
  cell: (row: Row) => ReactNode
  /** This column names the row: its cells are `<th scope="row">`. Usually the first column, and only one. */
  rowHeader?: boolean
  /** Makes the column sortable: the header becomes a button, and rows are ordered by this value. */
  sortValue?: (row: Row) => string | number
  /** `end` for numbers, so the digits line up. Default `start`. */
  align?: 'start' | 'end'
  /** A class on every header and cell of the column. */
  className?: string
  /** With `narrow="stack"`, a stacked cell shows its header as a visible label before the value. Default true. */
  stackedLabel?: boolean
}

export type TableProps<Row> = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  /** Names the table (and its scroll area). Required: a table without a name is a list of numbers to a screen reader. */
  caption: ReactNode
  /** Hides the caption on screen; screen readers still read it. Use it when a visible heading already says the same. */
  captionHidden?: boolean
  /** The columns, in order. */
  columns: TableColumn<Row>[]
  /** The data, one item per row, in its own order until a sort is set. */
  rows: Row[]
  /** A stable, unique key for a row, such as its id. */
  rowKey: (row: Row) => string
  /** The sort order, when the app owns it. Pass it with `onSortChange`. */
  sort?: TableSort | null
  /** The first sort order, when the table owns it. Default: the rows' own order. */
  defaultSort?: TableSort | null
  /** Called with the new order when a sort button is pressed. */
  onSortChange?: (sort: TableSort) => void
  /** Shown in one row when there are no rows. Default 'No rows.' */
  empty?: ReactNode
  /**
   * Too narrow for the columns: `scroll` (default) scrolls the table sideways inside a focusable, named area; `stack`
   * puts each row on lines of its own below 24em (row header first), and the sort buttons in a row above. Use `stack`
   * when a cell holds a menu or a popover, which a scroll area would clip.
   */
  narrow?: 'scroll' | 'stack'
}

// Numbers in text sort as numbers ("Item 9" before "Item 10"); case and accents do not change the order.
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

const compare = (a: string | number, b: string | number) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))

// Up and down chevrons for a column that can be sorted; one arrow for the sorted column, pointing the way values grow.
const SORT_PATHS = {
  none: 'M8 9.5 12 5.5l4 4M8 14.5l4 4 4-4',
  ascending: 'M12 19V5M6.5 10.5 12 5l5.5 5.5',
  descending: 'M12 5v14M6.5 13.5 12 19l5.5-5.5',
} as const

function SortIcon({ state }: { state: keyof typeof SORT_PATHS }) {
  return (
    <svg
      className="table__sort-icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-state={state}
    >
      <path d={SORT_PATHS[state]} />
    </svg>
  )
}

export function Table<Row>({
  caption,
  captionHidden = false,
  columns,
  rows,
  rowKey,
  sort,
  defaultSort = null,
  onSortChange,
  empty = 'No rows.',
  narrow = 'scroll',
  className,
  ref,
  ...rest
}: TableProps<Row>) {
  const captionId = `${useId()}-caption`
  const [ownSort, setOwnSort] = useState<TableSort | null>(defaultSort)
  const current = sort === undefined ? ownSort : sort
  const wrapper = useRef<HTMLDivElement | null>(null)
  // The scroll area is a tab stop and a named region only while it really scrolls: a keyboard user can then reach the
  // hidden columns with the arrow keys, and nobody meets an extra stop that does nothing.
  const [scrolls, setScrolls] = useState(false)
  const stack = narrow === 'stack'

  useEffect(() => {
    const element = wrapper.current
    if (!element || stack || typeof ResizeObserver === 'undefined') return
    const measure = () => setScrolls(element.scrollWidth > element.clientWidth + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    const table = element.querySelector('table')
    if (table) observer.observe(table)
    measure()
    return () => observer.disconnect()
  }, [stack])

  const sortColumn = current ? columns.find((column) => column.id === current.column && column.sortValue) : undefined
  const ordered =
    sortColumn?.sortValue && current
      ? [...rows].sort((a, b) => {
          const order = compare(sortColumn.sortValue!(a), sortColumn.sortValue!(b)) // sortValue checked in the condition
          return current.direction === 'ascending' ? order : -order
        })
      : rows

  const sortBy = (column: TableColumn<Row>) => {
    const next: TableSort = {
      column: column.id,
      direction: current?.column === column.id && current.direction === 'ascending' ? 'descending' : 'ascending',
    }
    if (sort === undefined) setOwnSort(next)
    onSortChange?.(next)
  }

  // Stacked rows are not laid out as a table, and some browsers then drop the table roles, so they are written out.
  const role = (name: string) => (stack ? name : undefined)
  const setRef = (element: HTMLDivElement | null) => {
    wrapper.current = element
    if (typeof ref === 'function') ref(element)
    else if (ref) (ref as { current: HTMLDivElement | null }).current = element
  }
  const scrollable = scrolls && !stack

  return (
    <div
      ref={setRef}
      className={['table', `table--${narrow}`, className].filter(Boolean).join(' ')}
      role={scrollable ? 'region' : undefined}
      aria-labelledby={scrollable ? captionId : undefined}
      tabIndex={scrollable ? 0 : undefined}
      {...rest}
    >
      <table role={role('table')}>
        <caption id={captionId} className={captionHidden ? 'visually-hidden' : 'table__caption'}>
          {caption}
        </caption>
        <thead role={role('rowgroup')}>
          <tr role={role('row')}>
            {columns.map((column) => {
              const sorted = current?.column === column.id && column.sortValue ? current.direction : undefined
              return (
                <th
                  key={column.id}
                  scope="col"
                  role={role('columnheader')}
                  aria-sort={sorted}
                  data-align={column.align}
                  data-sortable={column.sortValue ? '' : undefined}
                  className={column.className}
                >
                  {column.sortValue ? (
                    <button type="button" className="table__sort" onClick={() => sortBy(column)}>
                      <span>{column.header}</span>
                      <SortIcon state={sorted ?? 'none'} />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody role={role('rowgroup')}>
          {ordered.length === 0 && (
            <tr role={role('row')}>
              <td colSpan={columns.length} role={role('cell')} className="table__empty">
                {empty}
              </td>
            </tr>
          )}
          {ordered.map((row) => (
            <tr key={rowKey(row)} role={role('row')}>
              {columns.map((column) => {
                const label = stack && !column.rowHeader && column.stackedLabel !== false && (
                  <span className="table__label" aria-hidden="true">
                    {column.header}
                  </span>
                )
                return column.rowHeader ? (
                  <th key={column.id} scope="row" role={role('rowheader')} data-row-header="" data-align={column.align} className={column.className}>
                    {column.cell(row)}
                  </th>
                ) : (
                  <td key={column.id} role={role('cell')} data-align={column.align} className={column.className}>
                    {label}
                    {column.cell(row)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
