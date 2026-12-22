'use client'

// Button — Text-Button der Library. `variant` bestimmt die Form, `tone` die
// Farbe, `size` die Höhe (Control-Skala, default `md` = 30 px). `icon` ist
// ein führendes Icon als Komponenten-Referenz; der Button dimensioniert es.
// `busy` markiert eine laufende Aktion: Klicks werden ignoriert, das Icon
// dreht, die Disabled-Optik bleibt aus.

import type {ButtonHTMLAttributes, MouseEvent, Ref} from 'react'
import {Slot, Slottable} from '@radix-ui/react-slot'
import {cva} from 'class-variance-authority'
import {cn} from '../lib/cn'
import {CONTROL_SIZE, type ControlSize, type IconComponent, type Tone} from '../lib/variants'
import {Spinner} from '../particles/Spinner'

export type ButtonTone = Extract<Tone, 'primary' | 'neutral' | 'success' | 'destructive' | 'ai'>
export type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'link'

const buttonCva = cva(
  // `tap-area` gibt auf Touch-Geräten eine Trefferfläche von 44 px, ohne dass
  // der Button sichtbar wächst; Desktop-Dichte (pointer:fine) bleibt unverändert.
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium ring-offset-background transition-colors cursor-pointer tap-area disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {solid: '', outline: 'border bg-card', ghost: '', link: 'underline-offset-4 hover:underline'},
      tone: {primary: '', neutral: '', success: '', destructive: '', ai: ''},
      size: {
        sm: cn(CONTROL_SIZE.sm.height, CONTROL_SIZE.sm.text, CONTROL_SIZE.sm.iconClass, 'gap-1.5 px-3'),
        md: cn(CONTROL_SIZE.md.height, CONTROL_SIZE.md.text, CONTROL_SIZE.md.iconClass, 'px-3'),
        lg: cn(CONTROL_SIZE.lg.height, CONTROL_SIZE.lg.text, CONTROL_SIZE.lg.iconClass, 'px-4 py-2'),
      },
    },
    compoundVariants: [
      {variant: 'solid', tone: 'primary', class: 'state-ink'},
      {variant: 'solid', tone: 'neutral', class: 'tint-secondary state-solid'},
      {variant: 'solid', tone: 'success', class: 'tint-success state-solid'},
      {variant: 'solid', tone: 'destructive', class: 'tint-destructive state-solid'},
      {variant: 'solid', tone: 'ai', class: 'tint-ai border state-tinted state-tinted-hover'},
      {variant: 'outline', tone: 'neutral', class: 'border-border hover:bg-surface-hover hover:text-surface-hover-foreground'},
      {variant: 'outline', tone: 'primary', class: 'tint-primary line-tinted text-primary-text hover:state-soft'},
      {variant: 'outline', tone: 'success', class: 'tint-success line-tinted text-success-text hover:state-soft'},
      {variant: 'outline', tone: 'destructive', class: 'tint-destructive line-tinted text-destructive-text hover:state-soft'},
      {variant: 'outline', tone: 'ai', class: 'tint-ai line-tinted text-ai-text hover:state-soft'},
      {variant: 'ghost', tone: 'neutral', class: 'hover:bg-surface-hover hover:text-surface-hover-foreground'},
      {variant: 'ghost', tone: 'primary', class: 'tint-primary text-primary-text hover:state-soft'},
      {variant: 'ghost', tone: 'success', class: 'tint-success text-success-text hover:state-soft'},
      {variant: 'ghost', tone: 'destructive', class: 'tint-destructive text-destructive-text hover:state-soft'},
      {variant: 'ghost', tone: 'ai', class: 'tint-ai text-ai-text hover:state-soft'},
      {variant: 'link', tone: 'primary', class: 'text-primary-text'},
      {variant: 'link', tone: 'neutral', class: 'text-foreground'},
      {variant: 'link', tone: 'success', class: 'text-success-text'},
      {variant: 'link', tone: 'destructive', class: 'text-destructive-text'},
      {variant: 'link', tone: 'ai', class: 'text-ai-text'},
    ],
  },
)

export interface ButtonVariantOptions {
  variant?: ButtonVariant
  tone?: ButtonTone
  size?: ControlSize
  className?: string
}

function defaultTone(variant: ButtonVariant): ButtonTone {
  return variant === 'solid' || variant === 'link' ? 'primary' : 'neutral'
}

/** Klassen des Buttons — für Elemente, die wie ein Button aussehen, aber keiner sind (z. B. Radix-Actions, Kalender-Navigation). */
export function buttonVariants({variant = 'solid', tone, size = 'md', className}: ButtonVariantOptions = {}): string {
  return cn(buttonCva({variant, tone: tone ?? defaultTone(variant), size}), className)
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visuelle Form. Default `solid`. */
  variant?: ButtonVariant
  /** Farbe. Default: `solid`/`link` → `primary`, `outline`/`ghost` → `neutral`. */
  tone?: ButtonTone
  /** Höhe auf der Control-Skala. Default `md` (30 px). */
  size?: ControlSize
  /** Führendes Icon; der Button setzt die Größe. */
  icon?: IconComponent
  /** Running action: `aria-busy`, clicks ignored, a `Spinner` in place of the icon. */
  busy?: boolean
  /** Rendert das einzige Kind (z. B. einen Link) mit Button-Optik. */
  asChild?: boolean
  /** Default `button`, so a button inside a form does not submit it; a submit button says `submit`. */
  type?: 'button' | 'submit' | 'reset'
  ref?: Ref<HTMLButtonElement>
}

export function Button({
  variant = 'solid',
  tone,
  size = 'md',
  icon: IconCmp,
  busy = false,
  asChild = false,
  type = 'button',
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  const handleClick = busy
    ? (e: MouseEvent<HTMLButtonElement>) => e.preventDefault()
    : onClick
  return (
    <Comp
      type={asChild ? undefined : type}
      className={buttonVariants({variant, tone, size, className})}
      aria-busy={busy || undefined}
      data-busy={busy || undefined}
      onClick={handleClick}
      {...rest}
    >
      {IconCmp && (busy ? <Spinner /> : <IconCmp aria-hidden />)}
      <Slottable>{children}</Slottable>
    </Comp>
  )
}
