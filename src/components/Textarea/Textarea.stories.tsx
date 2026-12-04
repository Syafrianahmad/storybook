import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Textarea } from './Textarea'

// Stories tagged ['!dev', '!autodocs'] test a regression or an internal detail. They are hidden from the sidebar and the
// docs page but keep the 'test' tag, so npm test runs them.
const meta = {
  title: 'Components/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  args: { label: 'Status page message', hint: 'Shown to visitors while a project is paused.' },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

// A native textarea in TextField's frame: named by the label, described by the hint, four rows, taller only.
export const Default: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Status page message' })
    await expect(field.tagName).toBe('TEXTAREA')
    await expect(field).toHaveAttribute('rows', '4')
    await expect(field).toHaveAccessibleDescription('Shown to visitors while a project is paused.')
    await expect(getComputedStyle(field).resize).toBe('vertical')
    await userEvent.tab()
    await expect(field).toHaveFocus()
    // Enter is a new line in a textarea, not a submit.
    await userEvent.keyboard('Back soon{Enter}Thanks')
    await expect(field).toHaveValue('Back soon\nThanks')
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const WithError: Story = {
  args: { error: 'Write a message of at least 10 characters.', defaultValue: 'Soon', required: true },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Status page message (required)' })
    await expect(field).toBeInvalid()
    await expect(field).toHaveAccessibleDescription('Shown to visitors while a project is paused. Write a message of at least 10 characters.')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Write a message of at least 10 characters.')
  },
}

export const WithErrorDark: Story = { ...WithError, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'We are back on Monday.' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Status page message' })
    await expect(field).toBeDisabled()
    await expect(getComputedStyle(field).borderTopStyle).toBe('dashed')
  },
}

export const DisabledDark: Story = { ...Disabled, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// With maxLength and showCount: a visible count, read with the description, and a polite status that speaks only when
// the text comes near the limit (the last 10 characters here) and when it reaches it, not on every key.
export const WithCount: Story = {
  args: { maxLength: 40, showCount: true },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Status page message' })
    const status = canvas.getByRole('status')
    await expect(field).toHaveAttribute('maxlength', '40')
    await expect(canvas.getByText('40 characters left')).toBeVisible()
    await expect(field).toHaveAccessibleDescription('Shown to visitors while a project is paused. 40 characters left')
    // The status is in the page, empty, before anything is typed.
    await expect(status).toBeEmptyDOMElement()
    await userEvent.type(field, 'We are moving to a new ')
    await expect(canvas.getByText('17 characters left')).toBeVisible()
    await expect(status).toBeEmptyDOMElement()
    // Crossing into the last 10 characters speaks once (at 10 left, as the text is typed key by key)…
    await userEvent.type(field, 'data cent')
    await expect(canvas.getByText('8 characters left')).toBeVisible()
    await expect(status).toHaveTextContent('10 characters left')
    // …and typing on inside that zone keeps the same message, so nothing new is read.
    await userEvent.type(field, 're ')
    await expect(canvas.getByText('5 characters left')).toBeVisible()
    await expect(status).toHaveTextContent('10 characters left')
    // At the limit it speaks again. The browser stops the typing at 40.
    await userEvent.type(field, 'today and more')
    await expect(field).toHaveValue('We are moving to a new data centre today')
    await expect(status).toHaveTextContent('0 characters left')
    await expect(canvas.getByText('0 characters left', { selector: 'p' })).toBeVisible()
    // Deleting back below the zone clears it, so the next approach speaks again.
    await userEvent.clear(field)
    await expect(status).toBeEmptyDOMElement()
  },
}

export const WithCountDark: Story = { ...WithCount, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }

// countLabel translates the counter.
export const CountLabel: Story = {
  tags: ['!dev', '!autodocs'],
  args: { maxLength: 20, showCount: true, defaultValue: 'Halo', countLabel: (n: number) => `Sisa ${n} karakter` },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Sisa 16 karakter')).toBeVisible()
  },
}

// Controlled: the count follows value, and onChange still reaches the app.
function ControlledDemo() {
  const [value, setValue] = useState('Hello')
  return <Textarea label="Note" maxLength={30} showCount value={value} onChange={(event) => setValue(event.target.value)} />
}

export const Controlled: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => <ControlledDemo />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('25 characters left')).toBeVisible()
    await userEvent.type(canvas.getByRole('textbox', { name: 'Note' }), '!')
    await expect(canvas.getByText('24 characters left')).toBeVisible()
  },
}

// The error slot is reserved as in TextField, so an error does not move what follows.
export const ErrorKeepsLayout: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      <div data-testid="plain" style={{ width: 240 }}>
        <Textarea {...args} label="Plain" hint={undefined} />
      </div>
      <div data-testid="error" style={{ width: 240 }}>
        <Textarea {...args} label="Failed" hint={undefined} error="Write at least 20 characters." />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const plain = canvas.getByTestId('plain').getBoundingClientRect().height
    const failed = canvas.getByTestId('error').getBoundingClientRect().height
    await expect(Math.abs(plain - failed)).toBeLessThan(1)
  },
}

// ref, id, rows and native attributes reach the textarea.
let fieldRef: HTMLTextAreaElement | null = null
export const ForwardsRef: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <Textarea {...args} id="note" rows={2} name="note" ref={(element) => { fieldRef = element }} />,
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox')
    await expect(fieldRef).toBe(field)
    await expect(field).toHaveAttribute('id', 'note')
    await expect(field).toHaveAttribute('rows', '2')
    await expect(field).toHaveAttribute('name', 'note')
  },
}
