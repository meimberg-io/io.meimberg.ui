// The colours of the initials of a person: a hue derived from a stable key, as
// dark as white text needs to stay readable on it. `Avatar` and `EventMarker`
// colour a person alike, so a person looks the same in every place.

/** A 32-bit FNV-1a hash, stable between renders and sessions. */
function hashString(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

const HUE_RANGE = 360
const SATURATION = 0.6
const MAX_LIGHTNESS = 45
/** Relative luminance up to which white text keeps a contrast of 4.6:1. */
const MAX_LUMINANCE = 1.05 / 4.6 - 0.05

/** WCAG relative luminance of `hsl(hue 60% lightness%)`. */
function luminance(hue: number, lightness: number): number {
  const l = lightness / 100
  const a = SATURATION * Math.min(l, 1 - l)
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4)
}

/** Yellow and green hues are too light for white text at the shared lightness; they get a darker one. */
function lightnessFor(hue: number): number {
  let lightness = MAX_LIGHTNESS
  while (luminance(hue, lightness) > MAX_LUMINANCE) lightness--
  return lightness
}

/** Background and text colour of the initials for `key`, the same for the same key in every render and session. */
export function avatarColorsOf(key: string): {backgroundColor: string; color: string} {
  const hue = hashString(key) % HUE_RANGE
  return {backgroundColor: `hsl(${hue} ${SATURATION * 100}% ${lightnessFor(hue)}%)`, color: 'hsl(0 0% 100%)'}
}
