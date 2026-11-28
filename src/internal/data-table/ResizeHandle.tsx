'use client'

import {useRef, type KeyboardEvent, type PointerEvent} from 'react'

const KEY_STEP = 16

interface ResizeHandleProps {
  label: string
  size: number
  minSize: number
  maxSize: number
  /** A width set by the keyboard: final at once. */
  onResize: (size: number) => void
  /** A width while the pointer drags. */
  onDrag: (size: number) => void
  /** The drag ended; the last width of `onDrag` is final. */
  onDragEnd: () => void
}

/** Drag handle on the right edge of a column header. Arrow keys resize in steps of 16 px. */
export function ResizeHandle({label, size, minSize, maxSize, onResize, onDrag, onDragEnd}: ResizeHandleProps) {
  const drag = useRef<{startX: number; startSize: number} | null>(null)

  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current === null) return
    drag.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
    onDragEnd()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    event.stopPropagation()
    onResize(size + (event.key === 'ArrowRight' ? KEY_STEP : -KEY_STEP))
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={size}
      aria-valuemin={minSize}
      aria-valuemax={maxSize}
      tabIndex={0}
      data-slot="resize-handle"
      className="absolute inset-y-0 right-0 z-10 w-2 cursor-col-resize touch-none select-none rounded-sm hover:bg-primary/30 focus-visible:bg-primary/40 focus-visible:outline-none"
      onClick={event => event.stopPropagation()}
      onKeyDown={onKeyDown}
      onPointerDown={event => {
        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = {startX: event.clientX, startSize: size}
      }}
      onPointerMove={event => {
        if (drag.current) onDrag(drag.current.startSize + event.clientX - drag.current.startX)
      }}
      onPointerUp={release}
      onPointerCancel={release}
    />
  )
}
