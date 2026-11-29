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

import {forwardRef} from 'react'
import type {InputHTMLAttributes, ReactNode, TextareaHTMLAttributes} from 'react'
import {cn} from '../lib/cn'
import {useFormFieldId} from '../molecules/FormField'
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
type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {as: 'textarea'}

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
      const {className, id: ownId, ...rest} = stripAs(props)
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
