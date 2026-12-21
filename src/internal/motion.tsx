'use client'

// The bridge to Motion for what CSS cannot animate: an element that leaves (it
// stays until it has gone), a width that grows, siblings that slide into a gap.
// Its timings mirror the tokens of `tokens/motion.css`; a component takes them
// from here, never as numbers of its own.

import type {ReactNode} from 'react'
import {domMax, LazyMotion, MotionConfig, type Transition} from 'motion/react'

/** Seconds, as `--motion-duration-*`. */
export const MOTION_DURATION = {instant: 0.08, fast: 0.12, base: 0.18, slow: 0.26} as const

/** As `--motion-ease-*`. */
export const MOTION_EASE = {
  out: [0.16, 1, 0.3, 1],
  in: [0.4, 0, 1, 1],
  inOut: [0.4, 0, 0.2, 1],
} as const

/** Something that arrives: quick at first, settling softly. */
export const ENTER: Transition = {duration: MOTION_DURATION.slow, ease: MOTION_EASE.out}
/** Something that leaves: faster than it came. */
export const EXIT: Transition = {duration: MOTION_DURATION.fast, ease: MOTION_EASE.in}
/** Siblings that close a gap or make room: a spring that settles within the slow duration, without overshoot. */
export const SETTLE: Transition = {type: 'spring', visualDuration: MOTION_DURATION.slow, bounce: 0}

/**
 * The scope every animated part of the library stands in: the features it loads, and the user's wish for reduced
 * motion, under which elements still come and go but do not move.
 */
export function MotionScope({children}: {children: ReactNode}) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}
