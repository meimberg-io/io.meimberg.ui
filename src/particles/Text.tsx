import {createElement, forwardRef, type HTMLAttributes} from 'react'
import {cn} from '../lib/cn'

export type TextElement = 'p' | 'span' | 'div' | 'label'
export type TextVariant = 'body' | 'body-sm' | 'caption'
export type TextTone = 'default' | 'muted' | 'primary' | 'success' | 'warning' | 'info' | 'destructive'
export type TextWeight = 'regular' | 'medium' | 'semibold'
export type TextAlign = 'start' | 'center' | 'end'

export const TEXT_VARIANT: Record<TextVariant, string> = {
  body: 'body',
  'body-sm': 'body-sm',
  caption: 'caption',
}

export const TEXT_TONE: Record<TextTone, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  info: 'text-info',
  destructive: 'text-destructive',
}

export const TEXT_WEIGHT: Record<TextWeight, string> = {
  regular: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
}

export const TEXT_ALIGN: Record<TextAlign, string> = {
  start: 'text-start',
  center: 'text-center',
  end: 'text-end',
}

export interface TextProps extends HTMLAttributes<HTMLElement> {
  /** Rendered element. Default: `p`. */
  as?: TextElement
  /** Typography role. Default: `body`. */
  variant?: TextVariant
  /** Semantic colour. Default: `default`. */
  tone?: TextTone
  /** Font weight; without it the weight of the variant applies. */
  weight?: TextWeight
  /** Text alignment. */
  align?: TextAlign
  /** Single line with ellipsis. */
  truncate?: boolean
  /** Tabular figures, so numbers align in columns. */
  numeric?: boolean
  /** Only meaningful with `as="label"`. */
  htmlFor?: string
}

/**
 * Body text in one of the three body roles.
 *
 * @example
 *   <Text>Plain paragraph</Text>
 *   <Text as="span" variant="caption" tone="muted">Updated</Text>
 */
export const Text = forwardRef<HTMLElement, TextProps>(function Text(
  {as = 'p', variant = 'body', tone = 'default', weight, align, truncate, numeric, className, ...rest},
  ref,
) {
  return createElement(as, {
    ref,
    'data-slot': 'text',
    className: cn(
      TEXT_VARIANT[variant],
      TEXT_TONE[tone],
      weight && TEXT_WEIGHT[weight],
      align && TEXT_ALIGN[align],
      truncate && 'truncate',
      numeric && 'tabular-nums',
      className,
    ),
    ...rest,
  })
})
