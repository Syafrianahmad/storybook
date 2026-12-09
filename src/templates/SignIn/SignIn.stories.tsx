import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor } from 'storybook/test'
import { DEMO_PASSWORD, SignIn } from './SignIn'

// A template: Storybook only, not exported from the package, so it has no docs page (no autodocs tag).
const meta = {
  title: 'Templates/Sign in',
  component: SignIn,
  parameters: { layout: 'fullscreen' },
  args: { delay: 50 },
} satisfies Meta<typeof SignIn>

export default meta
type Story = StoryObj<typeof meta>

// Empty: the form as a person meets it. Nothing is invalid and the status holds no message.
export const Empty: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    await expect(canvasElement.querySelector('[aria-invalid="true"]')).toBeNull()
    await expect(canvasElement.querySelector('[role="status"]')).toBeEmptyDOMElement()
  },
}

export const EmptyDark: Story = { ...Empty, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// Submitting the empty form: both fields show their error, and focus goes to the first one.
export const Invalid: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }))
    const email = canvas.getByRole('textbox', { name: 'Email (required)' })
    await expect(email).toBeInvalid()
    await expect(email).toHaveFocus()
    await expect(email).toHaveAccessibleDescription('Enter your email address.')
    await expect(canvas.getByLabelText('Password (required)')).toBeInvalid()
  },
}

export const InvalidDark: Story = { ...Invalid, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// A short password: the second field gets focus, and the first field's error is gone once its value is right.
export const ShortPassword: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Email (required)' }), 'mira@example.com')
    await userEvent.type(canvas.getByLabelText('Password (required)'), 'short')
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }))
    await expect(canvas.getByLabelText('Password (required)')).toHaveFocus()
    await expect(canvas.getByLabelText('Password (required)')).toHaveAccessibleDescription(expect.stringContaining('Use at least 8 characters.'))
    await expect(canvas.getByRole('textbox', { name: 'Email (required)' })).toBeValid()
  },
}

// Wrong password: the Button is busy, not disabled (focus stays on it), then a polite status says what to do.
export const WrongPassword: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Email (required)' }), 'mira@example.com')
    await userEvent.type(canvas.getByLabelText('Password (required)'), 'not the password')
    const button = canvas.getByRole('button', { name: 'Sign in' })
    await userEvent.click(button)
    await expect(button).toHaveAttribute('aria-busy', 'true')
    await expect(button).toHaveFocus()
    await waitFor(() => expect(canvasElement.querySelector('[role="status"]')).toHaveTextContent('That email and password do not match'))
    await expect(button).not.toHaveAttribute('aria-busy')
  },
}

export const Success: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Email (required)' }), 'mira@example.com')
    await userEvent.type(canvas.getByLabelText('Password (required)'), DEMO_PASSWORD)
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }))
    await waitFor(() => expect(canvasElement.querySelector('[role="status"]')).toHaveTextContent('Signed in.'))
  },
}
