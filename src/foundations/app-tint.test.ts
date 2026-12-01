// The contract of an app's own tint (`src/tokens/README.md`): every `tint-*` utility sets the three role properties,
// and the text on its solid fill and its readable text hold 4.5:1, light and dark.

import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {HARBOUR, HARBOUR_CSS} from './_app-tint'

const PROPERTIES = ['--role-c', '--role-text', '--role-on']

function channel(value: number): number {
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance([h, s, l]: readonly number[]): number {
  const sat = s! / 100
  const light = l! / 100
  const a = sat * Math.min(light, 1 - light)
  const f = (n: number) => light - a * Math.max(-1, Math.min((n + h! / 30) % 12 - 3, Math.min(9 - ((n + h! / 30) % 12), 1)))
  return 0.2126 * channel(f(0)) + 0.7152 * channel(f(8)) + 0.0722 * channel(f(4))
}

function contrast(a: readonly number[], b: readonly number[]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe('the contract of a tint', () => {
  it('measures contrast as WCAG does', () => {
    expect(contrast([0, 0, 100], [0, 0, 0])).toBeCloseTo(21, 0)
    expect(contrast([0, 0, 50], [0, 0, 50])).toBeCloseTo(1, 5)
  })

  it('sets --role-c, --role-text and --role-on in every utility of the library', () => {
    const css = readFileSync('src/tokens/roles.css', 'utf8')
    const tints = [...css.matchAll(/@utility (tint-[\w-]+) \{([^}]*)\}/g)]
    expect(tints.length).toBeGreaterThan(15)
    for (const [, name, body] of tints) {
      for (const property of PROPERTIES) expect(body, `${name} sets ${property}`).toContain(`${property}:`)
    }
  })

  it('is met by the invented app tint, as the compiled class of `@utility tint-harbour`', () => {
    const rule = HARBOUR_CSS.match(/\.tint-harbour \{([^}]*)\}/)?.[1] ?? ''
    for (const property of PROPERTIES) expect(rule).toContain(`${property}:`)
  })

  it.each(['light', 'dark'] as const)('holds 4.5:1 for the solid fill and the readable text in %s', theme => {
    const {c, text, on} = HARBOUR[theme]
    const ground = theme === 'light' ? [0, 0, 100] : [222, 14, 9]
    expect(contrast(on, c)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(text, ground)).toBeGreaterThanOrEqual(4.5)
  })
})
