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
  default: { label: 'Default (Arah D)', light: {}, dark: {} },
  petrol: {
    label: 'Petrol (Arah A)',
    light: {
      'cl-color-bg': '#F2EDE3', 'cl-color-surface': '#FBF8F1', 'cl-color-text': '#1B1A17',
      'cl-color-text-muted': '#5A554C', 'cl-color-divider': '#D9D1C1', 'cl-color-border-control': '#7A7264',
      'cl-color-accent': '#0D5A63', 'cl-color-accent-hover': '#083F46', 'cl-color-accent-soft': '#DCEBEA',
      'cl-color-on-accent': '#FBF8F1', 'cl-color-danger': '#B3261E', 'cl-color-danger-hover': '#8C1D17',
      'cl-color-danger-soft': '#F9E3DF', 'cl-color-on-danger': '#FBF8F1', 'cl-color-success': '#2D6A2F',
      'cl-color-highlight': '#B9E3DC', 'cl-color-on-highlight': '#0A3A40', 'cl-color-sun': '#F2D9A6',
      'cl-color-on-sun': '#3A2600', 'cl-color-chart-1': '#3B82F6', 'cl-color-chart-2': '#12924A',
      'cl-color-chart-3': '#D4660A', 'cl-color-chart-4': '#8250E6',
    },
    dark: {
      'cl-color-bg': '#14120F', 'cl-color-surface': '#1D1A16', 'cl-color-text': '#EDE7DA',
      'cl-color-text-muted': '#B0A797', 'cl-color-divider': '#34302A', 'cl-color-border-control': '#7A7264',
      'cl-color-accent': '#5FC3CC', 'cl-color-accent-hover': '#8AD9E0', 'cl-color-accent-soft': '#12383D',
      'cl-color-on-accent': '#07262A', 'cl-color-danger': '#FF8E80', 'cl-color-danger-hover': '#FFB3A8',
      'cl-color-danger-soft': '#3C1A17', 'cl-color-on-danger': '#2A0A07', 'cl-color-success': '#7ED08A',
      'cl-color-highlight': '#1B5A57', 'cl-color-on-highlight': '#D2F3EC', 'cl-color-sun': '#5A4214',
      'cl-color-on-sun': '#FFE6B8', 'cl-color-chart-1': '#6FA0FF', 'cl-color-chart-2': '#4FD08A',
      'cl-color-chart-3': '#FFA45C', 'cl-color-chart-4': '#B08CFF',
    },
  },
  amber: {
    label: 'Amber (Arah B)',
    light: {
      'cl-color-bg': '#E8EBEA', 'cl-color-surface': '#FAFBFA', 'cl-color-text': '#121614',
      'cl-color-text-muted': '#4A524F', 'cl-color-divider': '#CBD1CF', 'cl-color-border-control': '#6A7370',
      'cl-color-accent': '#A64400', 'cl-color-accent-hover': '#7F3300', 'cl-color-accent-soft': '#F7E4D2',
      'cl-color-on-accent': '#FFFFFF', 'cl-color-danger': '#B8163B', 'cl-color-danger-hover': '#8F1030',
      'cl-color-danger-soft': '#FBE3E8', 'cl-color-on-danger': '#FFFFFF', 'cl-color-success': '#1D6A3E',
      'cl-color-highlight': '#D5E8DF', 'cl-color-on-highlight': '#0F3324', 'cl-color-sun': '#FFD27A',
      'cl-color-on-sun': '#3A2200', 'cl-color-chart-1': '#3B82F6', 'cl-color-chart-2': '#12924A',
      'cl-color-chart-3': '#D4660A', 'cl-color-chart-4': '#8250E6',
    },
    dark: {
      'cl-color-bg': '#0C0F0E', 'cl-color-surface': '#151918', 'cl-color-text': '#E6EAE8',
      'cl-color-text-muted': '#A3ADA9', 'cl-color-divider': '#272D2B', 'cl-color-border-control': '#6A7370',
      'cl-color-accent': '#FFB547', 'cl-color-accent-hover': '#FFCB7A', 'cl-color-accent-soft': '#33260F',
      'cl-color-on-accent': '#1A0F00', 'cl-color-danger': '#FF8099', 'cl-color-danger-hover': '#FFA6B8',
      'cl-color-danger-soft': '#3A141C', 'cl-color-on-danger': '#2B0510', 'cl-color-success': '#6EDB9A',
      'cl-color-highlight': '#1E4A3F', 'cl-color-on-highlight': '#D5F0E4', 'cl-color-sun': '#6B4A0E',
      'cl-color-on-sun': '#FFE2A8', 'cl-color-chart-1': '#6FA0FF', 'cl-color-chart-2': '#4FD08A',
      'cl-color-chart-3': '#FFA45C', 'cl-color-chart-4': '#B08CFF',
    },
  },
  berry: {
    label: 'Berry (Arah C)',
    light: {
      'cl-color-bg': '#F7EFF2', 'cl-color-surface': '#FFFBFC', 'cl-color-text': '#231520',
      'cl-color-text-muted': '#6A5563', 'cl-color-divider': '#E7D6DD', 'cl-color-border-control': '#8C6E7E',
      'cl-color-accent': '#A5195F', 'cl-color-accent-hover': '#7F1048', 'cl-color-accent-soft': '#F8DDE9',
      'cl-color-on-accent': '#FFFFFF', 'cl-color-danger': '#B32F09', 'cl-color-danger-hover': '#8A2306',
      'cl-color-danger-soft': '#FDE6DC', 'cl-color-on-danger': '#FFFFFF', 'cl-color-success': '#17694F',
      'cl-color-highlight': '#E6DBF7', 'cl-color-on-highlight': '#2A1450', 'cl-color-sun': '#FFE3B3',
      'cl-color-on-sun': '#3D2000', 'cl-color-chart-1': '#3B82F6', 'cl-color-chart-2': '#12924A',
      'cl-color-chart-3': '#D4660A', 'cl-color-chart-4': '#8250E6',
    },
    dark: {
      'cl-color-bg': '#17101A', 'cl-color-surface': '#211826', 'cl-color-text': '#F4EAF1',
      'cl-color-text-muted': '#BBA9B6', 'cl-color-divider': '#3A2C40', 'cl-color-border-control': '#8C6E7E',
      'cl-color-accent': '#FF8FC4', 'cl-color-accent-hover': '#FFB3D6', 'cl-color-accent-soft': '#4A1B3A',
      'cl-color-on-accent': '#3A0720', 'cl-color-danger': '#FF9C73', 'cl-color-danger-hover': '#FFBFA0',
      'cl-color-danger-soft': '#3F1C0F', 'cl-color-on-danger': '#2E1004', 'cl-color-success': '#7FE0B0',
      'cl-color-highlight': '#3B2A66', 'cl-color-on-highlight': '#E6DBFF', 'cl-color-sun': '#5C3A1A',
      'cl-color-on-sun': '#FFE3C2', 'cl-color-chart-1': '#6FA0FF', 'cl-color-chart-2': '#4FD08A',
      'cl-color-chart-3': '#FFA45C', 'cl-color-chart-4': '#B08CFF',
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
