import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '../Button/Button'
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
      <Button onClick={() => setOpen(true)}>Delete Analytics</Button>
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
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    await expect(dialog).toHaveAccessibleName(title)
    await expect(dialog).toHaveAccessibleDescription(description)
  },
}

// Focus lands on the safe action, cycles inside the dialog both ways, and never reaches the page behind.
export const FocusAndTrap: Story = {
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
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    const dialog = await canvas.findByRole('dialog')
    await userEvent.click(dialog)
    await expect(dialog).toHaveAttribute('open') // not toBeVisible: the enter animation starts at opacity 0
    await expect(args.onClose).not.toHaveBeenCalled()
  },
}

// Open in both themes, so the axe gate checks the dialog itself in light and dark.
export const OpenLight: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    await canvas.findByRole('dialog')
  },
}

export const OpenDark: Story = {
  globals: { theme: 'dark' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Analytics' }))
    await canvas.findByRole('dialog')
  },
}
