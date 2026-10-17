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

// One journey through the template, in the order a person takes it. Roles, names, text and focus only.
// These checks do not prove what a screen reader announces: manual-checks.md covers that.
// The last step leaves the Projects tab open, with no menu and no dialog.
const dashboardContract: Story['play'] = async ({ canvas, canvasElement }) => {
  // The Projects heading describes the message status (aria-describedby). The count status is the other role="status" in that panel.
  const projectsHeading = () => canvas.getByRole('heading', { level: 2, name: 'Projects' })
  const messageStatus = () =>
    canvasElement.ownerDocument.getElementById(projectsHeading().getAttribute('aria-describedby') ?? '')
  // The value (dd) that follows the label (dt).
  const activeProjects = () => canvas.getByText('Active projects').nextElementSibling

  // 1. The heading is there, and the project table has a header row plus five project rows. Three projects start Active.
  await expect(canvas.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  const projects = canvas.getByRole('table', { name: 'Projects' })
  await expect(within(projects).getAllByRole('row')).toHaveLength(6)
  await expect(activeProjects()).toHaveTextContent('3')
  await expect(messageStatus()).toHaveAttribute('role', 'status')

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

  // 5. Arrow keys move to the Settings tab, which shows its checkbox. Save shows the message. ArrowLeft returns to Projects.
  await userEvent.click(canvas.getByRole('tab', { name: 'Projects' }))
  await userEvent.keyboard('{ArrowRight}')
  await expect(canvas.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true')
  await expect(canvas.getByRole('checkbox', { name: 'Email me a weekly summary' })).toBeVisible()
  await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
  await expect(canvas.getByRole('status')).toHaveTextContent('Settings saved.')
  // Each Save mounts a new message node, so a second Save is a different node with the same text.
  const firstSave = canvas.getByText('Settings saved.')
  await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
  await expect(canvas.getByText('Settings saved.')).not.toBe(firstSave)
  // A change to the form clears the message until the next Save.
  await userEvent.click(canvas.getByRole('checkbox', { name: 'Email me a weekly summary' }))
  await expect(canvas.queryByText('Settings saved.')).toBeNull()
  await expect(canvas.getByRole('status').textContent).toBe('')
  await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
  await expect(canvas.getByRole('status')).toHaveTextContent('Settings saved.')
  // Save took the focus, so focus the tab list again before ArrowLeft (a click on the selected tab only focuses it).
  await userEvent.click(canvas.getByRole('tab', { name: 'Settings' }))
  await userEvent.keyboard('{ArrowLeft}')
  await expect(canvas.getByRole('tab', { name: 'Projects' })).toHaveAttribute('aria-selected', 'true')

  // 6. Account opens its menu. Escape closes it and returns focus to Account.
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

export const Default: Story = { play: dashboardContract }

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' } }
