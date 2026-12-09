// Colour vision simulation for the Data visualization page and its tests. One set of matrices drives both the SVG
// filters on the page (feColorMatrix with color-interpolation-filters="linearRGB") and the numbers the test checks, so
// what is shown is what is measured.
//
// Protanopia, deuteranopia and tritanopia: Machado, Oliveira and Fernandes (2009), severity 1.0, for linear RGB.
// Achromatopsia: the WCAG luminance weights, so a colour becomes the grey of its own luminance.
import { normalizeHex } from './contrast'

type Matrix = [number, number, number, number, number, number, number, number, number]

export const SIMULATIONS: { id: string; name: string; who: string; matrix: Matrix }[] = [
  { id: 'protanopia', name: 'Protanopia', who: 'no red cones', matrix: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998] },
  { id: 'deuteranopia', name: 'Deuteranopia', who: 'no green cones, the most common', matrix: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881] },
  { id: 'tritanopia', name: 'Tritanopia', who: 'no blue cones', matrix: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] },
  { id: 'achromatopsia', name: 'Achromatopsia', who: 'no colour at all', matrix: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722] },
]

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
const clamp = (c: number) => Math.min(1, Math.max(0, c))

/** A colour as someone with that vision sees it, as #RRGGBB. */
export function simulate(value: string, matrix: Matrix): string {
  const hex = normalizeHex(value)
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
  const out = [0, 1, 2].map((row) => clamp(matrix[row * 3] * r + matrix[row * 3 + 1] * g + matrix[row * 3 + 2] * b))
  return `#${out.map((c) => Math.round(toSrgb(c) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

/** The feColorMatrix `values` for a 3 by 3 matrix: alpha kept, no offsets. */
export const filterValues = (matrix: Matrix) =>
  [0, 1, 2].map((row) => `${matrix[row * 3]} ${matrix[row * 3 + 1]} ${matrix[row * 3 + 2]} 0 0`).join(' ') + ' 0 0 0 1 0'
