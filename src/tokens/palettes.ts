// Colour palettes for the Storybook toolbar only. Docs-only: not in src/index.ts, not in the package.
// Palettes change colours only (no radius, shadow or type). Names are without the `--`, as parseBlock returns them.
// `default` stores no values: its colours are the ones in tokens.css.
// PALETTE_TOKENS is written out by hand, not read from tokens.css: palettes.test.ts fails if the two drift apart.
import type { CSSProperties } from 'react'
import { contrastRatio } from './contrast'
import { pairs } from './pairs'

export type Palette = { label: string; light: Record<string, string>; dark: Record<string, string> }

export const PALETTE_TOKENS = [
  'cl-color-bg', 'cl-color-surface', 'cl-color-text', 'cl-color-text-muted', 'cl-color-divider',
  'cl-color-border-control', 'cl-color-accent', 'cl-color-accent-hover', 'cl-color-accent-soft',
  'cl-color-on-accent', 'cl-color-danger', 'cl-color-danger-hover', 'cl-color-danger-soft',
  'cl-color-on-danger', 'cl-color-success', 'cl-color-highlight', 'cl-color-on-highlight',
  'cl-color-sun', 'cl-color-on-sun', 'cl-color-chart-1', 'cl-color-chart-2', 'cl-color-chart-3',
  'cl-color-chart-4',
] as const

export const PALETTES = {
  default: { label: 'Default (stone, bottle green)', light: {}, dark: {} },
  ink: {
    label: 'Ink (cool grey, navy)',
    light: {
      'cl-color-bg': '#F3F5F7', 'cl-color-surface': '#FFFFFF', 'cl-color-text': '#14181F',
      'cl-color-text-muted': '#4A5260', 'cl-color-divider': '#DDE2E8', 'cl-color-border-control': '#6B7380',
      'cl-color-accent': '#1D4F91', 'cl-color-accent-hover': '#163B6E', 'cl-color-accent-soft': '#E3ECF7',
      'cl-color-on-accent': '#FFFFFF', 'cl-color-danger': '#B42318', 'cl-color-danger-hover': '#8C1B12',
      'cl-color-danger-soft': '#FBE4E1', 'cl-color-on-danger': '#FFFFFF', 'cl-color-success': '#1E6B3A',
      'cl-color-highlight': '#D5ECE6', 'cl-color-on-highlight': '#0F3D35', 'cl-color-sun': '#F2D27A',
      'cl-color-on-sun': '#2E2200', 'cl-color-chart-1': '#19437C', 'cl-color-chart-2': '#25A483',
      'cl-color-chart-3': '#D77A35', 'cl-color-chart-4': '#748499',
    },
    dark: {
      'cl-color-bg': '#0C1016', 'cl-color-surface': '#161C25', 'cl-color-text': '#E6EAF0',
      'cl-color-text-muted': '#9EA8B6', 'cl-color-divider': '#273140', 'cl-color-border-control': '#7B8594',
      'cl-color-accent': '#8FB8F0', 'cl-color-accent-hover': '#B4D2F7', 'cl-color-accent-soft': '#172B47',
      'cl-color-on-accent': '#0B1424', 'cl-color-danger': '#F4A097', 'cl-color-danger-hover': '#F8C2BB',
      'cl-color-danger-soft': '#3A1714', 'cl-color-on-danger': '#2A0A07', 'cl-color-success': '#8AD9A2',
      'cl-color-highlight': '#16443C', 'cl-color-on-highlight': '#D5ECE6', 'cl-color-sun': '#5E4A16',
      'cl-color-on-sun': '#FFEBC0', 'cl-color-chart-1': '#A9C7EE', 'cl-color-chart-2': '#1B775E',
      'cl-color-chart-3': '#9F5720', 'cl-color-chart-4': '#738398',
    },
  },
  brick: {
    label: 'Brick (warm paper, brick red)',
    light: {
      'cl-color-bg': '#F2EDE4', 'cl-color-surface': '#FFFCF6', 'cl-color-text': '#1E1B17',
      'cl-color-text-muted': '#56504A', 'cl-color-divider': '#DED6C9', 'cl-color-border-control': '#7A7268',
      'cl-color-accent': '#A8461A', 'cl-color-accent-hover': '#7F3311', 'cl-color-accent-soft': '#F6E1D3',
      'cl-color-on-accent': '#FFFFFF', 'cl-color-danger': '#8E1B3A', 'cl-color-danger-hover': '#6E142C',
      'cl-color-danger-soft': '#F7E0E6', 'cl-color-on-danger': '#FFFFFF', 'cl-color-success': '#1E6B3A',
      'cl-color-highlight': '#F5D547', 'cl-color-on-highlight': '#2A2100', 'cl-color-sun': '#D9A62E',
      'cl-color-on-sun': '#241A00', 'cl-color-chart-1': '#702E11', 'cl-color-chart-2': '#35A085',
      'cl-color-chart-3': '#C0841B', 'cl-color-chart-4': '#6B839D',
    },
    dark: {
      'cl-color-bg': '#171411', 'cl-color-surface': '#211D18', 'cl-color-text': '#EFE9DE',
      'cl-color-text-muted': '#B2A999', 'cl-color-divider': '#38322B', 'cl-color-border-control': '#8C8378',
      'cl-color-accent': '#F0A277', 'cl-color-accent-hover': '#F7C2A4', 'cl-color-accent-soft': '#3A2517',
      'cl-color-on-accent': '#1F0E04', 'cl-color-danger': '#F2A4B6', 'cl-color-danger-hover': '#F7C6D2',
      'cl-color-danger-soft': '#3A1822', 'cl-color-on-danger': '#24070F', 'cl-color-success': '#8AD9A2',
      'cl-color-highlight': '#5C4C0C', 'cl-color-on-highlight': '#FFF1B0', 'cl-color-sun': '#7E5E14',
      'cl-color-on-sun': '#FFF0CC', 'cl-color-chart-1': '#F1BBA2', 'cl-color-chart-2': '#287863',
      'cl-color-chart-3': '#8F6214', 'cl-color-chart-4': '#6D869F',
    },
  },
} satisfies Record<string, Palette>

export type PaletteName = keyof typeof PALETTES

// Palette values as inline custom properties. React sets a custom property only when its key starts with `--`.
export const cssVars = (values: Record<string, string>) =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [`--${name}`, value])) as CSSProperties

// Shown rounded down, so 4.499 never reads as 4.50.
export const shownRatio = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2)

// The pairs in pairs.ts checked against one palette's values: how many meet their floor, and the thinnest one.
// Thinnest is the least room above its floor (ratio / min), not the lowest raw ratio: a 3:1 pair at 3.55 has more room than a 4.5:1 pair at 4.93.
export const summarisePairs = (values: Record<string, string>) => {
  const ratios = pairs.map(([fg, bg, min]) => ({ fg, bg, min, ratio: contrastRatio(values[`cl-${fg}`], values[`cl-${bg}`]) }))
  const margin = (pair: { ratio: number; min: number }) => pair.ratio / pair.min
  const thinnest = ratios.reduce((low, next) => (margin(next) < margin(low) ? next : low))
  return { passed: ratios.filter((pair) => pair.ratio >= pair.min).length, total: ratios.length, thinnest }
}
