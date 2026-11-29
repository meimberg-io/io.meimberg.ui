import {describe, expect, it} from 'vitest'
import {avatarColorsOf} from './avatar-colors'

function luminance(colour: string): number {
  const [hue, saturation, lightness] = colour.match(/[\d.]+/g)!.map(Number) as [number, number, number]
  const s = saturation / 100
  const l = lightness / 100
  const a = s * Math.min(l, 1 - l)
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4)
}

describe('avatarColorsOf', () => {
  it('gives the same key the same colours and different keys different hues', () => {
    expect(avatarColorsOf('p-1')).toEqual(avatarColorsOf('p-1'))
    expect(avatarColorsOf('p-1').backgroundColor).not.toBe(avatarColorsOf('p-2').backgroundColor)
  })

  it('keeps white initials readable on every hue', () => {
    for (let index = 0; index < 200; index++) {
      const {backgroundColor, color} = avatarColorsOf(`person-${index}`)
      expect(color).toBe('hsl(0 0% 100%)')
      expect(1.05 / (luminance(backgroundColor) + 0.05)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
