'use client'

// TextField — vereinheitlichte Input-Komponente des Form-Systems. Eine
// Komponente für `<input>` UND `<textarea>` — nutzt die gleiche
// `field-shell`-Utility (40px Höhe, 1.5px Border, 8px Radius, Primary-Glow
// im Focus).
//
// `leading` / `trailing` als Slots für beliebige Visuals (Icon, Spinner,
// Glyph): das Padding-Adjustment wird inline gesetzt, damit der
// CSS-Cascade-Fight gegen `pl-9` / `pr-9` nicht mehr stattfindet.
// Konsumenten geben nur den Inhalt, die Geometrie regelt der Primitive.

import {forwardRef, useCallback, useLayoutEffect, useRef} from 'react'
import type {InputHTMLAttributes, ReactNode, TextareaHTMLAttributes} from 'react'
import {cn} from '../lib/cn'
import {useFormFieldId} from '../hooks/form-field-context'
import {FIELD_INVALID_CLASS} from './internal/fieldInvalid'

type CommonProps = {
  /** Visual links im Input (nur für `as='input'`), z. B. ein 14-px-Icon.
   *  Wird absolut positioniert, `padding-left` entsprechend erhöht. */
  leading?: ReactNode
  /** Visual rechts im Input (nur für `as='input'`). Wird absolut
   *  positioniert, `padding-right` entsprechend erhöht. */
  trailing?: ReactNode
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & CommonProps & {as?: 'input'}
type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  as: 'textarea'
  /**
   * The text area grows with its text from `rows` up to `maxRows` rows, then it scrolls. Without it the text area
   * keeps `rows`.
   */
  maxRows?: number
}

export type TextFieldProps = InputProps | TextareaProps

// Typguard, damit TS in den Branches die richtigen DOM-Attribute zulässt.
function isTextarea(props: TextFieldProps): props is TextareaProps {
  return props.as === 'textarea'
}

// Helper: `as`-Prop entfernen, damit es nicht auf dem DOM-Element landet.
function stripAs<T extends {as?: unknown}>(props: T): Omit<T, 'as'> {
  const {as: _omit, ...rest} = props
  void _omit
  return rest
}

// Width of the icon slab: 14 px icon (the size in a toolbar) + 12 px outer
// edge + 10 px inner gap = 36 px padding. Also fits 16 px icons.
const ICON_SLAB = 36

export const TextField = forwardRef<HTMLInputElement | HTMLTextAreaElement, TextFieldProps>(
  function TextField(props, ref) {
    // Wenn der Konsument keine explizite `id` setzt, fallback auf
    // die Id, die `<FormField>` per Context liefert — damit das umgebende
    // `<label htmlFor>` auch auto-matched.
    const contextId = useFormFieldId()
    if (isTextarea(props)) {
      const {className, id: ownId, maxRows, ...rest} = stripAs(props)
      if (maxRows !== undefined) {
        return <GrowingTextArea {...rest} ref={ref as React.Ref<HTMLTextAreaElement>} id={ownId ?? contextId} maxRows={maxRows} className={cn('field-shell focus-ring', FIELD_INVALID_CLASS, className)} />
      }
      return (
        <textarea
          ref={ref as React.Ref<HTMLTextAreaElement>}
          id={ownId ?? contextId}
          className={cn('field-shell focus-ring', FIELD_INVALID_CLASS, className)}
          {...rest}
        />
      )
    }
    const {
      className,
      type = 'text',
      leading,
      trailing,
      style: userStyle,
      id: ownId,
      ...rest
    } = stripAs(props) as InputProps

    const hasLeading = Boolean(leading)
    const hasTrailing = Boolean(trailing)

    // Padding-Adjustment per inline style — schlägt jede `padding`-Regel aus
    // `field-shell` (egal in welchem Layer).
    const paddingStyle: React.CSSProperties = {}
    if (hasLeading) paddingStyle.paddingLeft = ICON_SLAB
    if (hasTrailing) paddingStyle.paddingRight = ICON_SLAB

    const inputEl = (
      <input
        ref={ref as React.Ref<HTMLInputElement>}
        type={type}
        id={ownId ?? contextId}
        className={cn('field-shell focus-ring', FIELD_INVALID_CLASS, className)}
        style={{...paddingStyle, ...userStyle}}
        {...rest}
      />
    )

    if (!hasLeading && !hasTrailing) return inputEl

    return (
      <div className="relative w-full">
        {hasLeading && (
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none inline-flex items-center"
            aria-hidden="true"
          >
            {leading}
          </span>
        )}
        {inputEl}
        {hasTrailing && (
          <span
            className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center"
            aria-hidden="true"
          >
            {trailing}
          </span>
        )}
      </div>
    )
  },
)

type GrowingTextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {maxRows: number; ref: React.Ref<HTMLTextAreaElement>}

/** The height the text takes, between `rows` and `maxRows` lines plus padding and border. */
function fitHeight(element: HTMLTextAreaElement, minRows: number, maxRows: number) {
  const style = getComputedStyle(element)
  const line = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.5 || 20
  const frame =
    Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom) + Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth)
  element.style.height = 'auto'
  const content = element.scrollHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom)
  const lines = Math.min(maxRows, Math.max(minRows, Math.ceil((content - 1) / line)))
  element.style.height = `${lines * line + frame}px`
  element.style.overflowY = content > maxRows * line + 1 ? 'auto' : 'hidden'
}

function GrowingTextArea({maxRows, rows = 3, ref, onChange, value, style, ...rest}: GrowingTextAreaProps) {
  const own = useRef<HTMLTextAreaElement | null>(null)
  const setRef = useCallback(
    (element: HTMLTextAreaElement | null) => {
      own.current = element
      if (typeof ref === 'function') ref(element)
      else if (ref !== null && ref !== undefined) (ref as React.RefObject<HTMLTextAreaElement | null>).current = element
    },
    [ref],
  )
  useLayoutEffect(() => {
    if (own.current !== null) fitHeight(own.current, rows, Math.max(rows, maxRows))
  }, [value, rows, maxRows])
  return (
    <textarea
      ref={setRef}
      rows={rows}
      value={value}
      data-grows=""
      style={{resize: 'none', ...style}}
      onChange={event => {
        fitHeight(event.currentTarget, rows, Math.max(rows, maxRows))
        onChange?.(event)
      }}
      {...rest}
    />
  )
}
