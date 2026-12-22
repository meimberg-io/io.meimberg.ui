'use client'

// Reflow — content that changes in place without jumping. `Reflow` holds a set of
// keyed `ReflowItem`s: an item that comes fades and grows in, one that goes fades
// out, and the others slide to their new places. `AutoHeight` lets a block follow
// the height of its content, so what stands below it moves along instead of
// jumping. `Collapse` opens and closes a block, such as the sub-items of a tree,
// from and to no height. Both take their timings from the motion tokens and stand still under
// `prefers-reduced-motion`.

import {useLayoutEffect, useRef, useState, type ElementType, type HTMLAttributes, type ReactNode} from 'react'
import {AnimatePresence} from 'motion/react'
import * as m from 'motion/react-m'
import {ENTER, EXIT, MotionScope, SETTLE} from '../internal/motion'
import {cn} from '../lib/cn'

type ReflowTag = 'div' | 'ul' | 'ol' | 'span'
type ItemTag = 'div' | 'li' | 'span'

export interface ReflowProps extends HTMLAttributes<HTMLElement> {
  /** The element of the set, e.g. `ul` for a list. Default `div`. */
  as?: ReflowTag
  /** Keyed `ReflowItem`s. */
  children: ReactNode
}

/** A set of keyed items that come, go and make room for each other softly. */
export function Reflow({as = 'div', children, ...rest}: ReflowProps) {
  const Tag = as as ElementType
  return (
    <MotionScope>
      <Tag data-slot="reflow" {...rest}>
        <AnimatePresence initial={false}>{children}</AnimatePresence>
      </Tag>
    </MotionScope>
  )
}

export interface ReflowItemProps extends Omit<HTMLAttributes<HTMLElement>, 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'> {
  /** The element of the item, e.g. `li` in a list. Default `div`. */
  as?: ItemTag
  children: ReactNode
}

/** One item of a `Reflow`; give it a `key` that stays with what it shows. */
export function ReflowItem({as = 'div', children, ...rest}: ReflowItemProps) {
  const Item = m[as]
  return (
    <Item
      data-slot="reflow-item"
      layout="position"
      initial={{opacity: 0, scale: 0.92}}
      animate={{opacity: 1, scale: 1, transition: ENTER}}
      exit={{opacity: 0, scale: 0.92, transition: EXIT}}
      transition={{layout: SETTLE}}
      {...rest}
    >
      {children}
    </Item>
  )
}

export interface AutoHeightProps {
  children: ReactNode
  className?: string
}

/**
 * A block whose height follows its content: it grows and shrinks softly, so what stands below it moves along. It clips
 * only while it moves, so focus rings and shadows at its edges stay whole.
 */
export function AutoHeight({children, className}: AutoHeightProps) {
  const innerRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | 'auto'>('auto')
  const [moving, setMoving] = useState(false)
  useLayoutEffect(() => {
    const inner = innerRef.current
    if (inner === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setHeight(inner.offsetHeight))
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])
  return (
    <MotionScope>
      <m.div
        data-slot="auto-height"
        initial={false}
        animate={{height}}
        transition={SETTLE}
        onAnimationStart={() => setMoving(true)}
        onAnimationComplete={() => setMoving(false)}
        className={cn(moving && 'overflow-hidden', className)}
      >
        <div ref={innerRef} className="flow-root">
          {children}
        </div>
      </m.div>
    </MotionScope>
  )
}

export interface CollapseProps {
  /** Whether the content is shown; it opens from no height and closes back to none. */
  open: boolean
  children: ReactNode
  className?: string
}

/** A block that opens and closes softly, e.g. the sub-folders under a folder. Its content is there only while open. */
export function Collapse({open, children, className}: CollapseProps) {
  return (
    <MotionScope>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            key="collapse"
            data-slot="collapse"
            initial={{height: 0, opacity: 0}}
            animate={{height: 'auto', opacity: 1, transition: {height: SETTLE, opacity: ENTER}}}
            exit={{height: 0, opacity: 0, transition: {height: EXIT, opacity: EXIT}}}
            className={cn('overflow-hidden', className)}
          >
            {children}
          </m.div>
        )}
      </AnimatePresence>
    </MotionScope>
  )
}
