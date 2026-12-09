import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Dashboard } from './Dashboard'

// A template: Storybook only, not exported from the package, so it has no docs page (no autodocs tag).
const meta = {
  title: 'Templates/Dashboard',
  component: Dashboard,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Dashboard>

export default meta
type Story = StoryObj<typeof meta>

// Overview: the starting data, with no play, no interaction and no focus. Default runs the journey below on load, so it shows the state after it.
export const Overview: Story = {}

export const OverviewDark: Story = { ...Overview, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// One journey through the template, in the order a person takes it. Roles, names, text and focus only.
// These checks do not prove what a screen reader announces: manual-checks.md covers that.
// The last step leaves the Projects tab open, with no menu and no dialog.
const dashboardContract: Story['play'] = async ({ canvas, canvasElement }) => {
  // The Projects heading describes the message status (aria-describedby). The count status is the other role="status" in that panel.
  const projectsHeading = () => canvas.getByRole('heading', { level: 3, name: 'Projects' })
  const messageStatus = () =>
    canvasElement.ownerDocument.getElementById(projectsHeading().getAttribute('aria-describedby') ?? '')
  // The value (dd) that follows the label (dt).
  const activeProjects = () => canvas.getByText('Active projects').nextElementSibling
  // Each ring segment is a dash and a gap. The dash plus the 1.5-unit gap is the segment's share, and the two dash values add up to 100.
  const ringOf = (cls: string) => canvasElement.querySelector(`.${cls}`)
  const expectRing = async (active: number, paused: number) => {
    for (const [cls, share] of [['dash__seg-active', active], ['dash__seg-paused', paused]] as const) {
      if (share === 0) {
        await expect(ringOf(cls)).toBeNull()
        continue
      }
      const [dash, gap] = (ringOf(cls)?.getAttribute('stroke-dasharray') ?? '').split(' ').map(Number)
      await expect(dash + gap).toBeCloseTo(100)
      await expect(dash + 1.5).toBeCloseTo(share)
    }
  }
  const topProjects = () => within(canvas.getByRole('list', { name: 'Top projects' }))

  // 1. The heading is there, and the project table has a header row plus five project rows. Three projects start Active.
  await expect(canvas.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  // The response chart says its axis does not start at 0, in visible text after the chart.
  await expect(canvas.getByText('The axis starts at 200 ms, not at 0.')).toBeVisible()
  const projects = canvas.getByRole('table', { name: 'Projects' })
  await expect(within(projects).getAllByRole('row')).toHaveLength(6)
  // Project is the first column and Actions the last. Each row's trigger is named for its project.
  await expect(within(projects).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Project', 'Status', 'Actions'])
  const firstRow = within(projects).getAllByRole('row')[1]
  await expect(within(firstRow).getAllByRole('rowheader', { name: 'Atlas' })).toHaveLength(1)
  await expect(within(firstRow).getAllByRole('cell').at(-1)).toContainElement(canvas.getByRole('button', { name: 'Actions for Atlas' }))
  await expect(activeProjects()).toHaveTextContent('3')
  await expect(messageStatus()).toHaveAttribute('role', 'status')
  // The donut is built from the same state as the cards: three Active and two Paused at the start.
  const donut = () => canvas.getByRole('img', { name: /^Donut chart\./ })
  await expect(donut()).toHaveAccessibleName('Donut chart. 3 of 5 projects active, 2 paused.')
  await expectRing(60, 40)
  // Workspace is a labelled section, and its Projects and Settings panels hold h3 headings under it.
  await expect(canvas.getByRole('heading', { level: 2, name: 'Workspace' })).toBeInTheDocument()
  await expect(canvas.getByRole('region', { name: 'Workspace' })).toBeInTheDocument()
  // Each metric card has two definitions (value and delta); its progress or sparkline is aria-hidden.
  await expect(canvas.getAllByRole('definition')).toHaveLength(6)
  // Top projects lists the three Active projects with the most deploys. The band counts the paused ones.
  const top = topProjects().getAllByRole('listitem')
  await expect(top).toHaveLength(3)
  await expect(top[0]).toHaveTextContent('Atlas')
  await expect(top[1]).toHaveTextContent('Beacon')
  await expect(top[2]).toHaveTextContent('Delta')
  await expect(canvas.getByText('2 of 5 projects are paused. Resume them to bring the active count up.')).toBeInTheDocument()

  // 2. Search keeps the rows whose name matches and says how many are shown. An empty result says so, and the status filter narrows the list.
  const search = canvas.getByRole('searchbox', { name: 'Search projects' })
  await userEvent.type(search, 'Atlas')
  await expect(within(projects).getAllByRole('row')).toHaveLength(2)
  await expect(within(projects).getByRole('rowheader', { name: 'Atlas' })).toBeInTheDocument()
  await expect(canvas.getByText('1 of 5 projects shown')).toHaveAttribute('role', 'status')
  await userEvent.clear(search)
  await userEvent.type(search, 'zzz')
  await expect(within(projects).getByRole('cell', { name: 'No projects match.' })).toBeInTheDocument()
  await expect(canvas.getByText('0 of 5 projects shown')).toBeInTheDocument()
  await userEvent.clear(search)
  await userEvent.click(canvas.getByRole('radio', { name: 'Paused' }))
  await expect(within(projects).getAllByRole('row')).toHaveLength(3)
  await userEvent.click(canvas.getByRole('radio', { name: 'All' }))
  await expect(within(projects).getAllByRole('row')).toHaveLength(6)

  // 3. With the Status filter on Active, pausing Beacon takes its row out of the list. The message says so, and focus moves to the Projects heading.
  await userEvent.click(canvas.getByRole('radio', { name: 'Active' }))
  await userEvent.click(canvas.getByRole('button', { name: 'Actions for Beacon' }))
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Pause' }))
  await waitFor(() => expect(canvas.queryByRole('row', { name: /Beacon/ })).toBeNull())
  await expect(messageStatus()).toHaveTextContent('Beacon paused.')
  await waitFor(() => expect(projectsHeading()).toHaveFocus())
  await expect(activeProjects()).toHaveTextContent('2')
  await expect(donut()).toHaveAccessibleName('Donut chart. 2 of 5 projects active, 3 paused.')
  // Back to All: Beacon is listed again, and its status is Paused.
  await userEvent.click(canvas.getByRole('radio', { name: 'All' }))
  await expect(within(canvas.getByRole('row', { name: /Beacon/ })).getByRole('cell', { name: 'Paused' })).toBeInTheDocument()
  // With the filter on All the row stays, so focus stays on its trigger. Pause, then Resume, leaves Delta Active again.
  await userEvent.click(canvas.getByRole('button', { name: 'Actions for Delta' }))
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Pause' }))
  await expect(messageStatus()).toHaveTextContent('Delta paused.')
  await expect(canvas.getByRole('button', { name: 'Actions for Delta' })).toHaveFocus()
  await expect(activeProjects()).toHaveTextContent('1')
  await userEvent.click(canvas.getByRole('button', { name: 'Actions for Delta' }))
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Resume' }))
  await expect(messageStatus()).toHaveTextContent('Delta resumed.')
  await expect(canvas.getByRole('button', { name: 'Actions for Delta' })).toHaveFocus()
  await expect(activeProjects()).toHaveTextContent('2')

  // 4. Delete asks first and focuses the safe action. Escape closes it and returns focus to the row's trigger.
  await userEvent.click(canvas.getByRole('button', { name: 'Actions for Atlas' }))
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Delete' }))
  await canvas.findByRole('dialog', { name: 'Delete project “Atlas”?' })
  await expect(canvas.getByRole('button', { name: 'Keep project' })).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
  await expect(canvas.getByRole('button', { name: 'Actions for Atlas' })).toHaveFocus()
  // Reopened, Close (×) does the same: focus goes back to the trigger.
  await userEvent.click(canvas.getByRole('button', { name: 'Actions for Atlas' }))
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Delete' }))
  await canvas.findByRole('dialog', { name: 'Delete project “Atlas”?' })
  await userEvent.click(canvas.getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
  await expect(canvas.getByRole('button', { name: 'Actions for Atlas' })).toHaveFocus()
  // Reopened once more, Delete project removes the row, shows the message, and moves focus to the Projects heading.
  await userEvent.click(canvas.getByRole('button', { name: 'Actions for Atlas' }))
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Delete' }))
  await canvas.findByRole('dialog', { name: 'Delete project “Atlas”?' })
  await userEvent.click(canvas.getByRole('button', { name: 'Delete project' }))
  await waitFor(() => expect(canvas.queryByRole('row', { name: /Atlas/ })).toBeNull())
  await expect(messageStatus()).toHaveTextContent('Atlas deleted.')
  await waitFor(() => expect(projectsHeading()).toHaveFocus())
  await expect(activeProjects()).toHaveTextContent('1')
  // The donut and its details table follow the delete: one Active and three Paused remain.
  await expect(donut()).toHaveAccessibleName('Donut chart. 1 of 4 projects active, 3 paused.')
  await expect(canvas.getByRole('rowheader', { name: 'Paused', hidden: true }).nextElementSibling).toHaveTextContent('3')
  await expectRing(25, 75)
  // Only Delta is Active now, so Top projects has one item and the band counts three paused projects.
  await expect(topProjects().getAllByRole('listitem')).toHaveLength(1)
  await expect(topProjects().getByText('Delta')).toBeInTheDocument()
  await expect(canvas.getByText('3 of 4 projects are paused. Resume them to bring the active count up.')).toBeInTheDocument()
  // Ring edge cases: with no Active project the Active segment is not drawn, and with all Active it is the Paused one.
  await userEvent.click(canvas.getByRole('button', { name: 'Actions for Delta' }))
  await userEvent.click(canvas.getByRole('menuitem', { name: 'Pause' }))
  await expectRing(0, 100)
  await expect(canvas.getByText('No active projects.')).toBeInTheDocument()
  for (const name of ['Beacon', 'Cobalt', 'Customer onboarding revamp', 'Delta']) {
    await userEvent.click(canvas.getByRole('button', { name: `Actions for ${name}` }))
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Resume' }))
  }
  await expectRing(100, 0)
  for (const name of ['Beacon', 'Cobalt', 'Customer onboarding revamp']) {
    await userEvent.click(canvas.getByRole('button', { name: `Actions for ${name}` }))
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Pause' }))
  }
  await expectRing(25, 75)

  // 5. Arrow keys move to the Settings tab, which shows its switches, select and textarea. Save shows the message.
  // ArrowLeft returns to Projects.
  await userEvent.click(canvas.getByRole('tab', { name: 'Projects' }))
  await userEvent.keyboard('{ArrowRight}')
  await expect(canvas.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true')
  await expect(canvas.getByRole('heading', { level: 3, name: 'Settings' })).toBeInTheDocument()
  await expect(canvas.getByRole('switch', { name: 'Email me a weekly summary' })).toBeChecked()
  await expect(canvas.getByRole('switch', { name: 'Notify me when a project is paused' })).not.toBeChecked()
  await expect(canvas.getByRole('combobox', { name: 'Summary day' })).toHaveValue('monday')
  await expect(canvas.getByRole('textbox', { name: 'Status page message' })).toHaveAccessibleDescription('Shown to visitors while a project is paused. 160 characters left')
  // The panel has two status regions: the Alert for Save, and the textarea's quiet count status (empty until near the limit).
  const savedStatus = () => canvas.getAllByRole('status').find((region) => region.classList.contains('alert-region'))
  await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
  await expect(savedStatus()).toHaveTextContent('Settings saved.')
  // Each Save mounts a new message node, so a second Save is a different node with the same text.
  const firstSave = canvas.getByText('Settings saved.')
  await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
  await expect(canvas.getByText('Settings saved.')).not.toBe(firstSave)
  // A change to the form clears the message until the next Save.
  await userEvent.click(canvas.getByRole('switch', { name: 'Email me a weekly summary' }))
  await expect(canvas.queryByText('Settings saved.')).toBeNull()
  await expect(savedStatus()?.textContent).toBe('')
  await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
  await expect(savedStatus()).toHaveTextContent('Settings saved.')
  // Save took the focus, so focus the tab list again before ArrowLeft (a click on the selected tab only focuses it).
  await userEvent.click(canvas.getByRole('tab', { name: 'Settings' }))
  await userEvent.keyboard('{ArrowLeft}')
  await expect(canvas.getByRole('tab', { name: 'Projects' })).toHaveAttribute('aria-selected', 'true')

  // 6. The section links mark the section in view with aria-current (a scroll-spy): Summary at the top of the page,
  // Help once the page is scrolled to its end. The real-key and 320 px cases are in check:browser.
  const sectionLinks = within(canvas.getByRole('navigation', { name: 'Dashboard sections' }))
  const view = canvasElement.ownerDocument.defaultView!
  view.scrollTo(0, 0)
  await waitFor(() => expect(sectionLinks.getByRole('link', { name: 'Summary' })).toHaveAttribute('aria-current', 'location'))
  view.scrollTo(0, canvasElement.ownerDocument.documentElement.scrollHeight)
  await waitFor(() => expect(sectionLinks.getByRole('link', { name: 'Help' })).toHaveAttribute('aria-current', 'location'))
  await expect(sectionLinks.getByRole('link', { name: 'Summary' })).not.toHaveAttribute('aria-current')
  view.scrollTo(0, 0)
  await waitFor(() => expect(sectionLinks.getByRole('link', { name: 'Summary' })).toHaveAttribute('aria-current', 'location'))

  // Account opens its menu. Escape closes it and returns focus to Account.
  await userEvent.click(canvas.getByRole('button', { name: 'Account' }))
  await canvas.findByRole('menu')
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull())
  await expect(canvas.getByRole('button', { name: 'Account' })).toHaveFocus()

  // 7. The play ends on the Projects tab with no menu and no dialog open. Reflow and axe measure this state.
  await expect(canvas.getByRole('tab', { name: 'Projects' })).toHaveAttribute('aria-selected', 'true')
  await expect(canvas.queryByRole('menu')).toBeNull()
  await expect(canvas.queryByRole('dialog')).toBeNull()
}

export const Default: Story = { tags: ['!dev', '!autodocs'], play: dashboardContract }

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
