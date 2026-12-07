import {createElement, forwardRef, type HTMLAttributes} from 'react'
import {cn} from '../lib/cn'
import type {Tone} from '../lib/variants'

export type TextElement = 'p' | 'span' | 'div' | 'label'
export type TextVariant = 'body' | 'body-sm' | 'caption'
export type TextTone = Tone
export type TextWeight = 'regular' | 'medium' | 'semibold'
export type TextAlign = 'start' | 'center' | 'end'

export const TEXT_VARIANT: Record<TextVariant, string> = {
  body: 'body',
  'body-sm': 'body-sm',
  caption: 'caption',
}

export const TEXT_TONE: Record<TextTone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  ai: 'text-ai-text',
  destructive: 'text-destructive-text',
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

interface TextBaseProps extends HTMLAttributes<HTMLElement> {
  /** Typography role. Default: `body`. */
  variant?: TextVariant
  /** Semantic colour. Without it the foreground colour applies; `neutral` is the muted colour. */
  tone?: TextTone
  /** Font weight; without it the weight of the variant applies. */
  weight?: TextWeight
  /** Text alignment. */
  align?: TextAlign
  /** Single line with ellipsis. */
  truncate?: boolean
  /** Tabular figures, so numbers align in columns. */
  numeric?: boolean
}

interface TextBlockProps extends TextBaseProps {
  /** Rendered element. Default: `p`. */
  as?: Exclude<TextElement, 'label'>
  htmlFor?: never
}

interface TextLabelProps extends TextBaseProps {
  as: 'label'
  /** Id of the labelled control. */
  htmlFor?: string
}

export type TextProps = TextBlockProps | TextLabelProps

const INLINE_ELEMENTS: ReadonlySet<TextElement> = new Set(['span', 'label'])

/**
 * Body text in one of the three body roles.
 *
 * @example
 *   <Text>Plain paragraph</Text>
 *   <Text as="span" variant="caption" tone="neutral">Updated</Text>
 */
export const Text = forwardRef<HTMLElement, TextProps>(function Text(
  {as = 'p', variant = 'body', tone, weight, align, truncate, numeric, className, ...rest},
  ref,
) {
  return createElement(as, {
    ref,
    'data-slot': 'text',
    className: cn(
      TEXT_VARIANT[variant],
      tone ? TEXT_TONE[tone] : 'text-foreground',
      weight && TEXT_WEIGHT[weight],
      align && TEXT_ALIGN[align],
      truncate && (INLINE_ELEMENTS.has(as) ? 'block truncate' : 'truncate'),
      numeric && 'tabular-nums',
      className,
    ),
    ...rest,
  })
})
