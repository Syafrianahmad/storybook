import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import tokensCss from './tokens.css?raw'
import { DARK, LIGHT, parseBlock } from './parse'

const light = parseBlock(tokensCss, LIGHT)
const dark = parseBlock(tokensCss, DARK)
const colorNames = Object.keys(light).filter((name) => name.startsWith('cl-color-'))

function ColorTokens() {
  return (
    <table style={{ borderCollapse: 'collapse', font: 'var(--cl-text-sm) var(--cl-font-sans)' }}>
      <caption style={{ textAlign: 'left', paddingBottom: 'var(--cl-space-3)' }}>
        Colour tokens. Switch the theme in the toolbar to see the values change.
      </caption>
      <tbody>
        {colorNames.map((name) => (
          <tr key={name}>
            <td style={{ padding: 'var(--cl-space-2)' }}>
              <span
                aria-hidden="true"
                style={{
                  display: 'block',
                  width: '2rem',
                  height: '2rem',
                  borderRadius: 'var(--cl-radius-control)',
                  border: '1px solid var(--cl-color-border-control)',
                  background: `var(--${name})`,
                }}
              />
            </td>
            <th scope="row" style={{ textAlign: 'left', fontFamily: 'var(--cl-font-mono)', paddingInline: 'var(--cl-space-3)' }}>
              --{name}
            </th>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const meta = {
  title: 'Foundations/Tokens',
  component: ColorTokens,
} satisfies Meta<typeof ColorTokens>

export default meta
type Story = StoryObj<typeof meta>

export const Colors: Story = {}

// The theme seam: data-theme on an ancestor decides every colour a component sees.
export const ThemeSwitch: Story = {
  play: async () => {
    const root = document.documentElement
    const before = root.dataset.theme
    const computed = (name: string) => getComputedStyle(root).getPropertyValue(`--${name}`).trim().toLowerCase()
    try {
      for (const [theme, expected] of [['light', light], ['dark', dark]] as const) {
        root.dataset.theme = theme
        for (const name of colorNames) await expect(computed(name)).toBe(expected[name].toLowerCase())
      }
      root.dataset.theme = 'light'
      const lightAccent = computed('cl-color-accent')
      root.dataset.theme = 'dark'
      await expect(computed('cl-color-accent')).not.toBe(lightAccent)
    } finally {
      if (before === undefined) delete root.dataset.theme
      else root.dataset.theme = before
    }
  },
}
