import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { useId, useState } from 'react'
import { Button } from '../components/Button/Button'
import { LIGHT, parseBlock } from './parse'
import { TokenPage, TokenSection, TokenTools } from './TokenDocs'
import tokensCss from './tokens.css?raw'

const tokens = parseBlock(tokensCss, LIGHT)
const durations = Object.entries(tokens).filter(([name]) => name.startsWith('cl-motion-'))
const easings = Object.entries(tokens).filter(([name]) => name.startsWith('cl-ease-'))

type DemoProps = { token: string; value: string; duration: string; easing: string }

// One demo per token, each with its own toggle. Only transform moves; reduced motion makes the dot jump.
function MotionDemo({ token, value, duration, easing }: DemoProps) {
  const [moved, setMoved] = useState(false)
  const id = useId()
  return (
    <li className="tokdoc__card">
      <p id={id}>
        <code>--{token}</code> <code>{value}</code>
      </p>
      <div className="tokdoc__track">
        <span
          className="tokdoc__dot"
          aria-hidden="true"
          style={{
            transform: moved ? 'translateX(8rem)' : 'translateX(0)',
            transitionDuration: `var(--${duration})`,
            transitionTimingFunction: `var(--${easing})`,
          }}
        />
      </div>
      <Button variant="secondary" aria-pressed={moved} aria-describedby={id} onClick={() => setMoved((on) => !on)}>
        Move
      </Button>
      <TokenTools name={token} />
    </li>
  )
}

// Where the tokens are used. The same list as docs/DESIGN-SYSTEM.md; check:browser checks each row with and without reduced motion.
const componentMotion = [
  ['Button', 'Shrinks to 98% while pressed (transform)', 'motion-press', 'ease-out', 'No transition: the press is instant'],
  ['Checkbox, RadioGroup', 'The box or circle grows from 80% and fades in from 60% when the person checks it (transform, opacity)', 'motion-exit', 'ease-out', 'None'],
  ['Tabs', 'The underline slides and stretches to the chosen tab (translateX, scaleX)', 'motion-enter', 'ease-out', 'Jumps to the tab'],
  ['Dialog', 'Opens from 96% with a fade, closes to 96% with a fade; the backdrop fades', 'motion-enter / motion-exit', 'ease-out / ease-in', 'Fade only'],
  ['MenuButton', 'The menu fades in and drops 4px into place (opacity, translateY)', 'motion-exit', 'ease-out', 'Fade only'],
  ['Combobox', 'The list fades in and drops 4px into place (opacity, translateY); the arrow turns (transform)', 'motion-exit', 'ease-out', 'Fade only; the arrow turns at once'],
  ['Accordion', 'The content grows to its height, the chevron turns (block-size, transform)', 'motion-enter', 'ease-out', 'Opens at once; the chevron turns at once'],
  ['Badge', 'Nothing moves', '—', '—', '—'],
] as const

function MotionDocs() {
  return (
    <TokenPage
      title="Motion"
      intro="Durations and easing, each with a demo. Turn on reduced motion in your system to see the dot jump instead."
    >
      <TokenSection title="Duration">
        <ul className="tokdoc__grid">
          {durations.map(([name, value]) => (
            <MotionDemo key={name} token={name} value={value} duration={name} easing="cl-ease-out" />
          ))}
        </ul>
      </TokenSection>
      <TokenSection title="In the components">
        {/* A narrow screen scrolls the table in its own box, which can take focus so a keyboard can scroll it. */}
        <div className="tokdoc__scroll" role="region" aria-label="Motion in the components" tabIndex={0}>
          <table className="tokdoc__table">
            <thead>
              <tr>
                <th scope="col">Component</th>
                <th scope="col">What moves</th>
                <th scope="col">Duration</th>
                <th scope="col">Easing</th>
                <th scope="col">Reduced motion</th>
              </tr>
            </thead>
            <tbody>
              {componentMotion.map(([component, what, duration, easing, reduced]) => (
                <tr key={component}>
                  <th scope="row">{component}</th>
                  <td>{what}</td>
                  <td>
                    <code>{duration}</code>
                  </td>
                  <td>
                    <code>{easing}</code>
                  </td>
                  <td>{reduced}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TokenSection>
      <TokenSection title="Easing">
        <ul className="tokdoc__grid">
          {easings.map(([name, value]) => (
            <MotionDemo key={name} token={name} value={value} duration="cl-motion-enter" easing={name} />
          ))}
        </ul>
      </TokenSection>
    </TokenPage>
  )
}

const meta = {
  title: 'Foundations/Motion',
  component: MotionDocs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof MotionDocs>

export default meta
type Story = StoryObj<typeof meta>

// Every duration and easing token has its copy button and its "Used by" line.
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: /^Copy var\(--cl-(motion|ease)-/ })).toHaveLength(durations.length + easings.length)
  },
}

export const DefaultDark: Story = { ...Default, globals: { theme: 'dark' }, tags: ['!dev', '!autodocs'] }
