import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Table } from './Table'
import type { TableColumn, TableSort } from './Table'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them.
type Member = { id: string; name: string; role: string; projects: number; joined: string }

const members: Member[] = [
  { id: 'ines', name: 'Inès Moreau', role: 'Designer', projects: 9, joined: '2023-04-02' },
  { id: 'arjun', name: 'Arjun Rao', role: 'Engineer', projects: 12, joined: '2021-09-14' },
  { id: 'mei', name: 'Mei Tanaka', role: 'Engineer', projects: 10, joined: '2022-01-20' },
  { id: 'bayu', name: 'Bayu Pratama', role: 'Product manager', projects: 4, joined: '2024-06-03' },
]

const columns: TableColumn<Member>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, rowHeader: true, sortValue: (row) => row.name },
  { id: 'role', header: 'Role', cell: (row) => row.role, sortValue: (row) => row.role },
  { id: 'projects', header: 'Projects', cell: (row) => row.projects, sortValue: (row) => row.projects, align: 'end' },
]

const meta = {
  title: 'Components/Table',
  component: Table<Member>,
  tags: ['autodocs'],
  args: { caption: 'Team members', columns, rows: members, rowKey: (row: Member) => row.id },
} satisfies Meta<typeof Table<Member>>

export default meta
type Story = StoryObj<typeof meta>

// The row header of each body row, top to bottom.
const names = (table: HTMLElement) => within(table).getAllByRole('rowheader').map((cell) => cell.textContent)
const header = (table: HTMLElement, name: string) => within(table).getByRole('columnheader', { name })

export const Default: Story = {
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table', { name: 'Team members' })
    await expect(within(table).getAllByRole('columnheader').map((cell) => cell.getAttribute('scope'))).toEqual(['col', 'col', 'col'])
    await expect(within(table).getAllByRole('rowheader')[0]).toHaveAttribute('scope', 'row')
    // Unsorted at first: the rows keep their own order, and no header has aria-sort.
    await expect(names(table)).toEqual(['Inès Moreau', 'Arjun Rao', 'Mei Tanaka', 'Bayu Pratama'])
    await expect(table.querySelector('[aria-sort]')).toBeNull()
    // Tab reaches the first sort button. Enter sorts ascending, Enter again descending; aria-sort is on the header cell.
    await userEvent.tab()
    const byName = canvas.getByRole('button', { name: 'Name' })
    await expect(byName).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(header(table, 'Name')).toHaveAttribute('aria-sort', 'ascending')
    await expect(names(table)).toEqual(['Arjun Rao', 'Bayu Pratama', 'Inès Moreau', 'Mei Tanaka'])
    await userEvent.keyboard('{Enter}')
    await expect(header(table, 'Name')).toHaveAttribute('aria-sort', 'descending')
    await expect(names(table)).toEqual(['Mei Tanaka', 'Inès Moreau', 'Bayu Pratama', 'Arjun Rao'])
    // Focus stays on the button while the rows move.
    await expect(byName).toHaveFocus()
    // Space on Projects: numbers sort as numbers (4, 9, 10, 12), and only one header is sorted.
    await userEvent.tab()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Projects' })).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(header(table, 'Projects')).toHaveAttribute('aria-sort', 'ascending')
    await expect(header(table, 'Name')).not.toHaveAttribute('aria-sort')
    await expect(names(table)).toEqual(['Bayu Pratama', 'Inès Moreau', 'Mei Tanaka', 'Arjun Rao'])
    // The table fits, so its box is not a scroll area and not a tab stop.
    await expect(table.closest('.table')).not.toHaveAttribute('tabindex')
    await expect(canvas.queryByRole('region')).toBeNull()
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// More columns than 320 px can hold: the table scrolls inside its own box, which becomes a named tab stop.
type Release = { version: string; date: string; components: number; fixes: number; breaking: string; size: string; notes: string }
const releases: Release[] = [
  { version: '0.3.0', date: '2026-12-04', components: 12, fixes: 9, breaking: 'None', size: '41.2 kB', notes: 'Table, Alert, VisuallyHidden' },
  { version: '0.2.0', date: '2026-10-12', components: 9, fixes: 14, breaking: 'None', size: '33.8 kB', notes: 'Checkbox, RadioGroup, Accordion' },
  { version: '0.1.0', date: '2026-09-01', components: 4, fixes: 0, breaking: 'n/a', size: '18.5 kB', notes: 'First release' },
]
const releaseColumns: TableColumn<Release>[] = [
  { id: 'version', header: 'Version', cell: (row) => row.version, rowHeader: true, sortValue: (row) => row.version },
  { id: 'date', header: 'Released', cell: (row) => row.date, sortValue: (row) => row.date },
  { id: 'components', header: 'Components', cell: (row) => row.components, sortValue: (row) => row.components, align: 'end' },
  { id: 'fixes', header: 'Fixes', cell: (row) => row.fixes, align: 'end' },
  { id: 'breaking', header: 'Breaking changes', cell: (row) => row.breaking },
  { id: 'size', header: 'Bundle size', cell: (row) => row.size, align: 'end' },
  { id: 'notes', header: 'Highlights', cell: (row) => row.notes },
]

export const Wide: Story = {
  args: { caption: 'Releases' },
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <Table caption="Releases" columns={releaseColumns} rows={releases} rowKey={(row) => row.version} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const area = await canvas.findByRole('region', { name: 'Releases' })
    await expect(area).toHaveAttribute('tabindex', '0')
    await expect(area.scrollWidth).toBeGreaterThan(area.clientWidth)
    // The page itself does not scroll sideways.
    const page = canvasElement.ownerDocument.documentElement
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth)
    // The scroll area is the first Tab stop, before the sort buttons inside it.
    await userEvent.tab()
    await expect(area).toHaveFocus()
  },
}

export const WideDark: Story = { ...Wide, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// narrow="stack": below 24em each row stacks, and the sort buttons stay on screen in a row above. For tables whose cells
// hold a menu, which a scroll area would clip.
export const Stacked: Story = {
  args: { narrow: 'stack' },
  render: (args) => (
    <div style={{ maxWidth: 300 }}>
      <Table {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const table = canvas.getByRole('table', { name: 'Team members' })
    // The table roles survive the block layout (written out), so each cell keeps its row and column.
    await expect(within(table).getAllByRole('row')).toHaveLength(5)
    await expect(within(table).getAllByRole('columnheader')).toHaveLength(3)
    // Every sort button is on screen and works.
    for (const name of ['Name', 'Role', 'Projects']) await expect(canvas.getByRole('button', { name })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Projects' }))
    await expect(header(table, 'Projects')).toHaveAttribute('aria-sort', 'ascending')
    // Each stacked value shows its header as a label, hidden from screen readers (the column header already names it).
    const label = canvasElement.querySelector('td .table__label')!
    await expect(label).toBeVisible()
    await expect(label).toHaveAttribute('aria-hidden', 'true')
    // A stacked table never scrolls: no region, no tab stop, no sideways overflow.
    await expect(canvas.queryByRole('region')).toBeNull()
    const box = table.closest('.table')!
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
  },
}

export const StackedDark: Story = { ...Stacked, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The caption still names the table when it is hidden; a visible heading says the same.
export const HiddenCaption: Story = {
  args: { captionHidden: true },
  render: (args) => (
    <section>
      <h2 style={{ marginTop: 0 }}>Team members</h2>
      <Table {...args} />
    </section>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('table', { name: 'Team members' })).toBeInTheDocument()
    await expect(canvasElement.querySelector('caption')).toHaveClass('visually-hidden')
  },
}

export const Empty: Story = {
  args: { rows: [], empty: 'No team members yet.' },
  play: async ({ canvas }) => {
    const cell = canvas.getByRole('cell', { name: 'No team members yet.' })
    await expect(cell).toHaveAttribute('colspan', '3')
  },
}

export const EmptyDark: Story = { ...Empty, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// With sort and onSortChange the app owns the order: the table reports a click and shows what it is given.
function ControlledDemo() {
  const [sort, setSort] = useState<TableSort>({ column: 'projects', direction: 'descending' })
  return (
    <>
      <Table caption="Team members" columns={columns} rows={members} rowKey={(row) => row.id} sort={sort} onSortChange={setSort} />
      <p>Sorted by {sort.column}, {sort.direction}</p>
    </>
  )
}

export const ControlledSort: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => <ControlledDemo />,
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table')
    await expect(header(table, 'Projects')).toHaveAttribute('aria-sort', 'descending')
    await expect(names(table)[0]).toBe('Arjun Rao')
    await userEvent.click(canvas.getByRole('button', { name: 'Role' }))
    await expect(canvas.getByText('Sorted by role, ascending')).toBeInTheDocument()
    await expect(header(table, 'Role')).toHaveAttribute('aria-sort', 'ascending')
  },
}

// defaultSort sets the first order of an uncontrolled table.
export const DefaultSort: Story = {
  tags: ['!dev', '!autodocs'],
  args: { defaultSort: { column: 'name', direction: 'ascending' } },
  play: async ({ canvas }) => {
    const table = canvas.getByRole('table')
    await expect(header(table, 'Name')).toHaveAttribute('aria-sort', 'ascending')
    await expect(names(table)[0]).toBe('Arjun Rao')
  },
}

// ref, className and native attributes reach the outer box.
let boxRef: HTMLDivElement | null = null
export const ForwardsRefAndAttributes: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <Table {...args} id="team" className="extra" data-test="yes" ref={(element) => { boxRef = element }} />,
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('#team')
    await expect(boxRef).toBe(box)
    await expect(box).toHaveClass('table', 'table--scroll', 'extra')
    await expect(box).toHaveAttribute('data-test', 'yes')
  },
}
