import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { SettingsForm } from './SettingsForm'

// A template: Storybook only, not exported from the package, so it has no docs page (no autodocs tag).
const meta = {
  title: 'Templates/Settings form',
  component: SettingsForm,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SettingsForm>

export default meta
type Story = StoryObj<typeof meta>

type Play = NonNullable<Story['play']>
type Context = Parameters<Play>[0]

const statusOf = ({ canvasElement }: Pick<Context, 'canvasElement'>) => canvasElement.querySelector('.sf__status') as HTMLElement

// Empty: the form as a person meets it. Both message regions are in the page, empty.
export const Empty: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    await expect(canvasElement.querySelector('.sf__summary')).toHaveAttribute('role', 'alert')
    await expect(canvasElement.querySelector('.sf__summary')).toBeEmptyDOMElement()
    await expect(statusOf({ canvasElement })).toHaveAttribute('role', 'status')
    await expect(statusOf({ canvasElement })).toBeEmptyDOMElement()
    // Nothing is invalid before the first submit.
    await expect(canvasElement.querySelector('[aria-invalid="true"]')).toBeNull()
  },
}

export const EmptyDark: Story = { ...Empty, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Submitting the empty form: four errors, a summary that takes focus, and links that move focus into the field.
const failSubmit: Play = async ({ canvas, canvasElement }) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
  const summary = canvasElement.querySelector('.sf__summary') as HTMLElement
  await waitFor(() => expect(summary).toHaveFocus())
  await expect(summary).toHaveTextContent('Error: There are 4 problems to fix')
  const links = within(summary).getAllByRole('link')
  await expect(links.map((link) => link.textContent)).toEqual([
    'Enter your name.',
    'Enter your email address.',
    'Choose a time zone.',
    'Agree to the terms to save your settings.',
  ])
  // Each field shows its own error, marks itself invalid and is described by it.
  await expect(canvas.getByRole('textbox', { name: 'Name (required)' })).toBeInvalid()
  await expect(canvas.getByRole('textbox', { name: 'Name (required)' })).toHaveAccessibleDescription('Enter your name.')
  await expect(canvas.getByRole('textbox', { name: 'Email (required)' })).toHaveAccessibleDescription(
    'We send receipts and security alerts here. Enter your email address.',
  )
  await expect(canvas.getByRole('combobox', { name: 'Time zone (required)' })).toBeInvalid()
  await expect(canvas.getByRole('checkbox', { name: 'I agree to the terms of service (required)' })).toBeInvalid()
  // Only the summary is read out: the four field errors are descriptions, not four more alerts racing it.
  await expect(canvas.getAllByRole('alert')).toEqual([summary])
  // Nothing was saved.
  await expect(canvasElement.querySelector('.sf__status')).toBeEmptyDOMElement()
}

export const Invalid: Story = { play: failSubmit }

export const InvalidDark: Story = { ...Invalid, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// The whole journey: fail, follow the summary, fix each field, save. Errors go as each field is fixed, the summary
// stays until the next submit, and the saved status does not take focus.
export const Journey: Story = {
  play: async (context) => {
    const { canvas, canvasElement } = context
    await failSubmit(context)
    const summary = canvasElement.querySelector('.sf__summary') as HTMLElement

    // A summary link moves focus into its field (a plain #id jump would only scroll).
    await userEvent.click(within(summary).getByRole('link', { name: 'Enter your email address.' }))
    const email = canvas.getByRole('textbox', { name: 'Email (required)' })
    await expect(email).toHaveFocus()

    // Typing does not add an error, and it does not remove one until the value is right.
    await userEvent.type(email, 'mira@')
    await expect(email).toBeInvalid()
    await expect(email).toHaveAccessibleDescription('We send receipts and security alerts here. Enter your email address.')
    // Leaving the field checks it again (after the first submit): now the message says what is wrong with it.
    await userEvent.tab()
    await expect(email).toHaveAccessibleDescription('We send receipts and security alerts here. Enter an email address like name@example.com.')
    await userEvent.type(email, 'example.com')
    await expect(email).not.toBeInvalid()
    await expect(email).toHaveAccessibleDescription('We send receipts and security alerts here.')

    await userEvent.click(within(summary).getByRole('link', { name: 'Enter your name.' }))
    const name = canvas.getByRole('textbox', { name: 'Name (required)' })
    await expect(name).toHaveFocus()
    await userEvent.type(name, 'Mira Lestari')
    await expect(name).not.toBeInvalid()

    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Time zone (required)' }), 'Jakarta (UTC+7)')
    await expect(canvas.getByRole('combobox', { name: 'Time zone (required)' })).not.toBeInvalid()

    const terms = canvas.getByRole('checkbox', { name: 'I agree to the terms of service (required)' })
    await userEvent.click(terms)
    await expect(terms).not.toBeInvalid()
    // The summary keeps its list until the next submit, so the alert region does not speak again during the fixes.
    await expect(within(summary).getAllByRole('link')).toHaveLength(4)

    // Other fields still work: bio count, theme, a switch.
    await userEvent.type(canvas.getByRole('textbox', { name: 'Bio' }), 'Designer in Jakarta.')
    await expect(canvas.getByText('140 characters left')).toBeVisible()
    await userEvent.click(canvas.getByRole('radio', { name: 'Dark' }))
    await userEvent.click(canvas.getByRole('switch', { name: 'Product updates' }))
    await expect(canvas.getByRole('switch', { name: 'Product updates' })).toBeChecked()

    // Save: the summary empties, the polite status says so, and focus stays on Save.
    const save = canvas.getByRole('button', { name: 'Save settings' })
    await userEvent.click(save)
    await expect(summary).toBeEmptyDOMElement()
    const status = statusOf({ canvasElement })
    await expect(status).toHaveTextContent('Success: Settings saved.')
    await expect(save).toHaveFocus()
    await expect(canvasElement.querySelector('[aria-invalid="true"]')).toBeNull()
  },
}

export const JourneyDark: Story = { ...Journey, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// An error that a blur adds for a field the summary does not list is read out by the field itself: nothing else says it.
export const BlurErrorSpeaks: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas, canvasElement }) => {
    const name = canvas.getByRole('textbox', { name: 'Name (required)' })
    await userEvent.type(name, 'Mira')
    await userEvent.click(canvas.getByRole('button', { name: 'Save settings' }))
    const summary = canvasElement.querySelector('.sf__summary') as HTMLElement
    await waitFor(() => expect(summary).toHaveTextContent('There are 3 problems to fix'))
    await expect(canvas.getAllByRole('alert')).toEqual([summary])
    await userEvent.clear(name)
    await userEvent.tab()
    await expect(name).toHaveAccessibleDescription('Enter your name.')
    const alerts = canvas.getAllByRole('alert')
    await expect(alerts).toHaveLength(2)
    await expect(alerts[1]).toHaveTextContent('Enter your name.')
  },
}

// Reset asks first. Keep editing leaves the fields; Discard changes empties them and says so.
export const ResetAsksFirst: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas, canvasElement }) => {
    const name = canvas.getByRole('textbox', { name: 'Name (required)' })
    await userEvent.type(name, 'Mira')
    await userEvent.click(canvas.getByRole('button', { name: 'Reset all fields' }))
    await canvas.findByRole('dialog', { name: 'Discard your changes?' })
    await expect(canvas.getByRole('button', { name: 'Keep editing' })).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'Keep editing' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(name).toHaveValue('Mira')
    await expect(canvas.getByRole('button', { name: 'Reset all fields' })).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'Reset all fields' }))
    await userEvent.click(await canvas.findByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(name).toHaveValue('')
    await expect(statusOf({ canvasElement })).toHaveTextContent('Your changes were discarded.')
  },
}

// Delete account is behind a menu and a confirmation; the demo deletes nothing.
export const DeleteAsksFirst: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Account actions' }))
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Delete account' }))
    await canvas.findByRole('dialog', { name: 'Delete your account?' })
    await expect(canvas.getByRole('button', { name: 'Keep account' })).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'Delete account' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(statusOf({ canvasElement })).toHaveTextContent('This is a demo: no account was deleted.')
    // The devices table names the current device with a badge.
    await expect(canvas.getByRole('table', { name: 'Signed-in devices' })).toBeInTheDocument()
    await expect(canvas.getByText('This device')).toBeVisible()
  },
}
