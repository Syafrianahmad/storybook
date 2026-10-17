import type { Meta, StoryObj } from '@storybook/react-vite'
import { useId, useState } from 'react'
import { Button } from '../components/Button/Button'
import { LIGHT, parseBlock } from './parse'
import { TokenPage, TokenSection } from './TokenDocs'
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
    </li>
  )
}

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

export const Default: Story = {}

export const DefaultDark: Story = { globals: { theme: 'dark' } }
