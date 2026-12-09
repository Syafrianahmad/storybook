import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { Accordion } from '../Accordion/Accordion'
import { Button } from '../Button/Button'
import { RadioGroup } from '../RadioGroup/RadioGroup'
import { Tabs } from '../Tabs/Tabs'
import { Dialog } from './Dialog'
import type { DialogProps } from './Dialog'

const title = 'Delete workspace “Analytics”?'
const description = "This removes the workspace and its saved stories. This can't be undone."

// A page with an opener, the way an app uses Dialog. The safe action comes first, so it gets focus.
function Page(args: DialogProps) {
  const [open, setOpen] = useState(false)
  const close = () => {
    setOpen(false)
    args.onClose()
  }
  return (
    <>
      {/* The trigger of a destructive action is a danger button too, as the action in the dialog is. */}
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete Analytics
      </Button>
      <Dialog
        {...args}
        open={open}
        onClose={close}
        actions={
          <>
            <Button variant="secondary" onClick={close}>
              Keep workspace
            </Button>
            <Button variant="danger" onClick={close}>
              Delete workspace
            </Button>
          </>
        }
      />
    </>
  )
}

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them, and they stay in index.json for check:browser and check:coverage.
const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  args: { title, description, open: false, onClose: fn() },
  render: (args) => <Page {...args} />,
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

// Roles and names: a modal dialog named by its title and described by its explanation.
export const Default: Story = {
  play: async ({ canvas }) => {
    // Destructive, so the trigger is the danger variant (DESIGN-SYSTEM: danger is for actions that remove something).
    await expect(canvas.getByRole('button', { name: 'Delete Analytics' })).toHaveClass('btn--danger')
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    await expect(dialog).toHaveAccessibleName(title)
    await expect(dialog).toHaveAccessibleDescription(description)
  },
}

// Focus lands on the safe action, cycles inside the dialog both ways, and never reaches the page behind.
export const FocusAndTrap: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const keep = within(dialog).getByRole('button', { name: 'Keep workspace' })
    const remove = within(dialog).getByRole('button', { name: 'Delete workspace' })
    const close = within(dialog).getByRole('button', { name: 'Close' })
    await expect(keep).toHaveFocus()
    await userEvent.tab()
    await expect(remove).toHaveFocus()
    await userEvent.tab()
    await expect(close).toHaveFocus()
    await userEvent.tab()
    await expect(keep).toHaveFocus() // wrapped forward
    await userEvent.tab({ shift: true })
    await expect(close).toHaveFocus() // wrapped backward
  },
}

// The close button in the header is a second way out, besides Escape: it tells the app and returns focus.
export const CloseButton: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ args, canvas }) => {
    const opener = canvas.getByRole('button', { name: 'Delete Analytics' })
    await userEvent.click(opener)
    const dialog = await canvas.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onClose).toHaveBeenCalledTimes(1)
    await expect(opener).toHaveFocus()
  },
}

// Escape closes the dialog, tells the app, and gives focus back to the button that opened it.
export const EscapeCloses: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ args, canvas }) => {
    const opener = canvas.getByRole('button', { name: 'Delete Analytics' })
    await userEvent.click(opener)
    await canvas.findByRole('dialog')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onClose).toHaveBeenCalledTimes(1)
    await expect(opener).toHaveFocus()
  },
}

// Choosing an action closes the dialog and returns focus to the opener too.
export const ActionReturnsFocus: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas }) => {
    const opener = canvas.getByRole('button', { name: 'Delete Analytics' })
    await userEvent.click(opener)
    const dialog = await canvas.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep workspace' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(opener).toHaveFocus()
  },
}

// A stray click on the dimmed page must not decide a destructive question.
export const BackdropClickKeepsOpen: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    await userEvent.click(dialog)
    await expect(dialog).toHaveAttribute('open') // not toBeVisible: the enter animation starts at opacity 0
    await expect(args.onClose).not.toHaveBeenCalled()
  },
}

// closeLabel names the close button, so an app in another language can translate it.
export const CloseLabel: Story = {
  args: { closeLabel: 'Tutup' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    within(dialog).getByRole('button', { name: 'Tutup' })
    await expect(within(dialog).queryByRole('button', { name: 'Close' })).toBeNull()
  },
}

export const CloseLabelDark: Story = { ...CloseLabel, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Accordion is the first control, so its summary gets the first focus. Shift+Tab from it must wrap
// to the close button, not leave the dialog.
export const TrapStartsOnSummary: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <Page {...args}>
      <Accordion items={[{ id: 's1', title: 'First', content: 'Body 1' }, { id: 's2', title: 'Second', content: 'Body 2' }]} />
    </Page>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const close = within(dialog).getByRole('button', { name: 'Close' })
    await expect(within(dialog).getByText('First')).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(dialog.contains(document.activeElement)).toBe(true) // focus must not leave the dialog
    await expect(close).toHaveFocus() // wrapped backward from the first control
  },
}

export const TrapStartsOnSummaryDark: Story = { ...TrapStartsOnSummary, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The checked radio is the group's tab stop, so it is the first control. Focus on open lands on No, not on Yes
// (the browser skips Yes). Shift+Tab from No wraps to Close, and Tab from Close wraps back to No.
export const TrapStartsOnCheckedRadio: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <Page {...args}>
      <RadioGroup label="Export before deleting?" items={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} defaultValue="no" />
    </Page>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const no = within(dialog).getByRole('radio', { name: 'No' })
    const close = within(dialog).getByRole('button', { name: 'Close' })
    await expect(no).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(dialog.contains(document.activeElement)).toBe(true) // focus must not leave the dialog
    await expect(close).toHaveFocus()
    await userEvent.tab()
    await expect(no).toHaveFocus()
  },
}

// The selected tab is the tab list's tab stop, so it is the first control. The other tab is skipped: focus on open
// lands on Members, not on Overview. Shift+Tab from Members wraps to Close, and Tab from Close wraps back to Members.
export const TrapStartsOnSelectedTab: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <Page {...args}>
      <Tabs
        label="Sections"
        items={[
          { id: 'overview', label: 'Overview', content: 'Workspace overview.' },
          { id: 'members', label: 'Members', content: 'Workspace members.' },
        ]}
        defaultValue="members"
      />
    </Page>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const members = within(dialog).getByRole('tab', { name: 'Members' })
    const close = within(dialog).getByRole('button', { name: 'Close' })
    await expect(members).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(dialog.contains(document.activeElement)).toBe(true) // focus must not leave the dialog
    await expect(close).toHaveFocus()
    await userEvent.tab()
    await expect(members).toHaveFocus()
  },
}

// Long content: the close button and the actions must stay reachable after scrolling.
const longContent = (
  <>
    <p>Workspaces group dashboards, saved queries and the people who can open them. Deleting a workspace is permanent. Every dashboard inside it goes too, and every link that points at one of those dashboards stops working for everyone who has the link, including people in other teams.</p>
    <p>Before you continue, check whether anyone is still using the workspace. Scheduled reports that read from it will fail on their next run, and alerts built on its queries will stay silent until someone notices. Exports are not kept after the workspace is removed, so download anything you need first.</p>
    <p>If you only want to hide the workspace from the team for a while, archive it instead. Archived workspaces keep their dashboards and links, can be restored by any admin, and do not count against the seat limit. Archiving does not stop scheduled reports, so pause those separately if they should not run.</p>
    <p>Removing a workspace also removes its audit history from the workspace view. The organisation-wide audit log keeps the entry, so compliance reviews still show who deleted it and when. Comments, annotations and pinned notes attached to the dashboards are deleted with them and cannot be recovered from backups.</p>
    <p>Ownership moves in a separate step. If the workspace has a pending transfer request, it is cancelled automatically when the workspace is removed, and the requester receives an email saying so. The request cannot be restored afterwards, so a new one must be created in the new workspace.</p>
    <p>Storage used by the workspace is released about twenty-four hours after deletion. During that window an admin can still open the recovery page from the organisation settings, which lists the removed dashboards and lets you restore them as a whole. After the window closes, the data is gone for good.</p>
    <p>When you are sure, confirm with the delete button at the bottom of this dialog. To keep the workspace, choose the other button or press Escape. Nothing changes until you confirm, and closing this dialog never deletes anything on its own.</p>
  </>
)

// A point is on screen when it lies inside the dialog's box and nothing else is on top of it there.
const isReachable = (element: HTMLElement, dialog: HTMLElement) => {
  const r = element.getBoundingClientRect()
  const d = dialog.getBoundingClientRect()
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  return r.top >= d.top && r.bottom <= d.bottom && !!hit && element.contains(hit)
}

export const LongContent: Story = {
  render: (args) => <Page {...args}>{longContent}</Page>,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const keep = within(dialog).getByRole('button', { name: 'Keep workspace' })
    const remove = within(dialog).getByRole('button', { name: 'Delete workspace' })
    const close = within(dialog).getByRole('button', { name: 'Close' })
    const heading = within(dialog).getByRole('heading', { name: title })
    await expect(dialog.scrollTop).toBe(0) // opens at the top, not scrolled down to the actions
    await expect(isReachable(heading, dialog)).toBe(true) // the title is on screen when the dialog opens
    await expect(keep).toHaveFocus() // the safe action still gets focus on open, not the scrolling body
    await userEvent.tab() // Keep to Delete: focus scrolls the long body down to the actions
    await expect(isReachable(remove, dialog)).toBe(true)
    await expect(isReachable(close, dialog)).toBe(true) // scrolled to the bottom, the close button is still on screen
  },
}

export const LongContentDark: Story = { ...LongContent, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Radio buttons in a disabled group and hidden inputs cannot take focus. Here they come first in the dialog: Shift+Tab
// from the safe action must wrap to Close, and Tab from Close must wrap back to the safe action.
export const SkipsUnfocusableControls: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <Page {...args}>
      <input type="hidden" name="scope" value="analytics" />
      <RadioGroup label="Export before deleting?" items={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} disabled />
    </Page>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const keep = within(dialog).getByRole('button', { name: 'Keep workspace' })
    const close = within(dialog).getByRole('button', { name: 'Close' })
    await expect(keep).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(close).toHaveFocus() // wrapped backward, not out of the dialog
    await userEvent.tab()
    await expect(keep).toHaveFocus() // wrapped forward from Close
  },
}

// Controls the person cannot see come first in the dialog: one inside `hidden`, one with `display: none`, one with
// `visibility: hidden`. Focus on open skips them and lands on the safe action, and the Tab cycle wraps past them.
export const SkipsHiddenControls: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <Page {...args}>
      <div hidden>
        <button type="button">Hidden option</button>
      </div>
      <button type="button" style={{ display: 'none' }}>
        Undisplayed option
      </button>
      <button type="button" style={{ visibility: 'hidden' }}>
        Invisible option
      </button>
    </Page>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const keep = within(dialog).getByRole('button', { name: 'Keep workspace' })
    await waitFor(() => expect(keep).toHaveFocus())
    await userEvent.tab({ shift: true })
    await expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus()
    await userEvent.tab()
    await expect(keep).toHaveFocus()
  },
}

// A title with no spaces wider than the dialog must wrap inside it, not widen the dialog or run under the close button.
const unbrokenTitle = 'Analytics'.repeat(7)

export const LongTitle: Story = {
  args: { title: unbrokenTitle },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    const heading = within(dialog).getByRole('heading', { name: unbrokenTitle })
    await expect(heading.scrollWidth <= heading.clientWidth).toBe(true)
    await expect(dialog.scrollWidth <= dialog.clientWidth).toBe(true)
  },
}

// Open in both themes, so the axe gate checks the dialog itself in light and dark.
export const OpenLight: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    await canvas.findByRole('dialog')
  },
}

export const OpenDark: Story = {
  tags: ['!dev', '!autodocs'],
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    await canvas.findByRole('dialog')
  },
}
