'use client'

// Avatar: an image or initials. Built on `ui/avatar` (Radix): the image shows
// once it has loaded; until then and when it fails the initials stand.
// `tone="auto"` colours the initials deterministically from `colorSeed`
// (falling back to `initials`), `primary` and `neutral` use tokens.
//
// Own size scale (a documented exception to the control scale):
// xs 20 · sm 24 · md 32 · lg 40 · xl 56 · 2xl 80 px.

import {Avatar as AvatarRoot, AvatarFallback, AvatarImage} from '../ui/avatar'
import {cn} from '../lib/cn'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
export type AvatarShape = 'rounded' | 'circle'
export type AvatarTone = 'auto' | 'primary' | 'neutral'

const SIZE_CLASS: Record<AvatarSize, string> = {
  xs: 'size-5 caption',
  sm: 'size-6 caption',
  md: 'size-8 caption',
  lg: 'size-10 body',
  xl: 'size-14 body',
  '2xl': 'size-20 heading-2',
}

const SHAPE_CLASS: Record<AvatarShape, string> = {
  rounded: 'rounded-md',
  circle: 'rounded-full',
}

const TONE_CLASS: Record<AvatarTone, string> = {
  auto: '',
  primary: 'bg-primary/15 text-primary-text',
  neutral: 'bg-muted text-muted-foreground',
}

export interface AvatarProps {
  /** Image URL. While it loads or when it fails, the initials stand. */
  src?: string | null
  /** Initials (one or two characters). Default `?`. */
  initials?: string
  /** Stable hash input for the background with `tone="auto"`. Falls back to `initials`. */
  colorSeed?: string | null
  /** Accessible name (`role="img"`) and optional tooltip. */
  label?: string
  /** Default `md` (32 px). */
  size?: AvatarSize
  /** Default `rounded`. */
  shape?: AvatarShape
  /** Colour of the initials. Default `auto` (hash colour). */
  tone?: AvatarTone
  /** `label` as `title` tooltip. Default `true`. */
  showTitle?: boolean
  /**
   * The avatar stands beside the name it stands for: hidden from assistive technology, and the initials are drawn
   * rather than written, so they are no visible text of a control the avatar sits in (WCAG 2.5.3, label in name).
   * Ignores `label`.
   */
  decorative?: boolean
  className?: string
}

/** Deterministischer 32-bit-Hash (FNV-1a) — stabil zwischen Renders/Sessions. */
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

function hashColors(key: string): {backgroundColor: string; color: string} {
  const hue = hashString(key) % HUE_RANGE
  return {backgroundColor: `hsl(${hue} ${SATURATION * 100}% ${lightnessFor(hue)}%)`, color: 'hsl(0 0% 100%)'}
}

export function Avatar({
  src,
  initials = '?',
  colorSeed,
  label,
  size = 'md',
  shape = 'rounded',
  tone = 'auto',
  showTitle = true,
  decorative = false,
  className,
}: AvatarProps) {
  const name = decorative ? undefined : label
  return (
    <AvatarRoot
      role={name ? 'img' : undefined}
      aria-label={name}
      aria-hidden={decorative || undefined}
      title={showTitle ? name : undefined}
      data-tone={tone}
      className={cn(
        'inline-flex items-center justify-center font-semibold select-none',
        SIZE_CLASS[size],
        SHAPE_CLASS[shape],
        className,
      )}
    >
      {src ? <AvatarImage src={src} alt="" className="object-cover" /> : null}
      <AvatarFallback
        className={cn(SHAPE_CLASS[shape], TONE_CLASS[tone])}
        style={tone === 'auto' ? hashColors(colorSeed || initials) : undefined}
      >
        {decorative ? <span data-initials={initials} className="before:content-[attr(data-initials)]" /> : initials}
      </AvatarFallback>
    </AvatarRoot>
  )
}
