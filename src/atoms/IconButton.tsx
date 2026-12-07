'use client'

// IconButton — quadratischer Button nur mit Icon (als Kind). `variant`
// bestimmt die Form und wann der Ton sichtbar wird: `quiet` ist in Ruhe
// gedämpft und zeigt den Ton erst bei Hover, `ghost` zeigt ihn schon in Ruhe,
// `outline` hat einen Rahmen (Ton bei Hover), `solid` ist mit dem Ton gefüllt;
// im Ton `ai` getönt mit Rahmen, damit KI nur akzentuiert und nicht drängt.
// `pressed` macht den Button zum Toggle: im Zustand „an" hält er den Ton auch
// in Ruhe.
// Box/Icon: sm 26/14 · md 30/14 (Default) · lg 40/16. Bewusst keine
// Zwischengrößen und kein Icon-Override — krumme Stufen waren die Drift-Quelle.

import type {ButtonHTMLAttributes, MouseEvent, Ref} from 'react'
import {Slot} from '@radix-ui/react-slot'
import {cva} from 'class-variance-authority'
import {cn} from '../lib/cn'
import {CONTROL_SIZE, type ControlSize, type Tone} from '../lib/variants'
import {Spinner} from '../particles/Spinner'

export type IconButtonVariant = 'quiet' | 'ghost' | 'outline' | 'solid'
export type IconButtonTone = Extract<Tone, 'neutral' | 'primary' | 'success' | 'warning' | 'destructive' | 'ai'>
export type IconButtonShape = 'rounded' | 'circle'

const iconButtonCva = cva(
  // `pointer-coarse:min-h/w-tap` (44px) hebt die Trefferfläche NUR auf
  // Touch an; Desktop bleibt kompakt.
  'inline-flex items-center justify-center transition-colors cursor-pointer pointer-coarse:min-h-tap pointer-coarse:min-w-tap disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed shrink-0 outline-none ring-focus focus-visible:ring-[3px] [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        quiet: '',
        ghost: '',
        outline: 'border',
        solid: '',
      },
      tone: {neutral: '', primary: '', success: '', warning: '', destructive: '', ai: ''},
      size: {
        sm: cn(CONTROL_SIZE.sm.square, CONTROL_SIZE.sm.iconClass),
        md: cn(CONTROL_SIZE.md.square, CONTROL_SIZE.md.iconClass),
        lg: cn(CONTROL_SIZE.lg.square, CONTROL_SIZE.lg.iconClass),
      },
      shape: {rounded: 'rounded-md', circle: 'rounded-full'},
      pressed: {true: '', false: ''},
    },
    compoundVariants: [
      // Rest and hover. A role loses against a plain colour utility of the same property, so the rest colours
      // stand only while the button is not pressed.
      {variant: 'quiet', pressed: false, class: 'text-muted-foreground'},
      {variant: 'outline', pressed: false, class: 'border-border bg-card text-muted-foreground'},
      {variant: 'quiet', tone: 'neutral', class: 'tint-neutral hover:state-soft'},
      {variant: 'quiet', tone: 'primary', class: 'tint-primary hover:state-soft'},
      {variant: 'quiet', tone: 'success', class: 'tint-success hover:state-soft'},
      {variant: 'quiet', tone: 'warning', class: 'tint-warning hover:state-soft'},
      {variant: 'quiet', tone: 'destructive', class: 'tint-destructive hover:state-soft'},
      {variant: 'quiet', tone: 'ai', class: 'tint-ai hover:state-soft'},
      {variant: 'ghost', tone: 'neutral', class: 'tint-neutral text-foreground state-hover hover:text-surface-hover-foreground'},
      {variant: 'ghost', tone: 'primary', class: 'tint-primary text-primary-text hover:state-soft'},
      {variant: 'ghost', tone: 'success', class: 'tint-success text-success-text hover:state-soft'},
      {variant: 'ghost', tone: 'warning', class: 'tint-warning text-warning-text hover:state-soft'},
      {variant: 'ghost', tone: 'destructive', class: 'tint-destructive text-destructive-text hover:state-soft'},
      {variant: 'ghost', tone: 'ai', class: 'tint-ai text-ai-text hover:state-soft'},
      {variant: 'outline', tone: 'neutral', class: 'tint-neutral hover:state-tinted'},
      {variant: 'outline', tone: 'primary', class: 'tint-primary hover:state-tinted'},
      {variant: 'outline', tone: 'success', class: 'tint-success hover:state-tinted'},
      {variant: 'outline', tone: 'warning', class: 'tint-warning hover:state-tinted'},
      {variant: 'outline', tone: 'destructive', class: 'tint-destructive hover:state-tinted'},
      {variant: 'outline', tone: 'ai', class: 'tint-ai hover:state-tinted'},
      {variant: 'solid', tone: 'neutral', class: 'tint-secondary state-solid'},
      {variant: 'solid', tone: 'primary', class: 'state-ink'},
      {variant: 'solid', tone: 'success', class: 'tint-success state-solid'},
      {variant: 'solid', tone: 'warning', class: 'tint-warning state-solid'},
      {variant: 'solid', tone: 'destructive', class: 'tint-destructive state-solid'},
      {variant: 'solid', tone: 'ai', class: 'tint-ai border state-tinted state-tinted-hover'},
      // Pressed: the tone also at rest.
      {variant: ['quiet', 'ghost'], pressed: true, class: 'state-soft'},
      {variant: 'outline', pressed: true, class: 'state-tinted'},
      {variant: 'solid', pressed: true, class: 'inset-ring-2 pressed-ring'},
    ],
  },
)

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `quiet` (Default): Ton erst bei Hover · `ghost`: Ton in Ruhe · `outline`: Rahmen, Ton bei Hover · `solid`: mit dem Ton gefüllt. */
  variant?: IconButtonVariant
  /** Farbe. Default `neutral`. */
  tone?: IconButtonTone
  /** Box-Größe auf der Control-Skala. Default `md` (30 px). Keine Zwischengrößen. */
  size?: ControlSize
  /** Ecken: `rounded` (Default, `rounded-md`) oder `circle` (`rounded-full`). */
  shape?: IconButtonShape
  /**
   * Toggle-Zustand. Gesetzt → `aria-pressed` + `data-state="on|off"`; „an"
   * hält den Ton auch in Ruhe. Hover-Reveal-Wrapper sollten einen gedrückten
   * Button nicht verstecken — das entscheidet die Aufrufstelle (z. B. über
   * `data-state="on"`).
   */
  pressed?: boolean
  /** Running action: `aria-busy`, clicks ignored, a `Spinner` in place of the icon. */
  busy?: boolean
  /** Rendert das einzige Kind (z. B. einen Link) mit IconButton-Optik. */
  asChild?: boolean
  ref?: Ref<HTMLButtonElement>
}

export function IconButton({
  variant = 'quiet',
  tone = 'neutral',
  size = 'md',
  shape = 'rounded',
  pressed,
  busy = false,
  asChild = false,
  type = 'button',
  className,
  onClick,
  children,
  ...rest
}: IconButtonProps) {
  const Comp = asChild ? Slot : 'button'
  const handleClick = busy
    ? (e: MouseEvent<HTMLButtonElement>) => e.preventDefault()
    : onClick
  const isToggle = pressed !== undefined
  return (
    <Comp
      type={asChild ? undefined : type}
      className={cn(
        iconButtonCva({variant, tone, size, shape, pressed: pressed ?? false}),
        className,
      )}
      aria-pressed={isToggle ? pressed : undefined}
      data-state={isToggle ? (pressed ? 'on' : 'off') : undefined}
      aria-busy={busy || undefined}
      data-busy={busy || undefined}
      onClick={handleClick}
      {...rest}
    >
      {busy && !asChild ? <Spinner /> : children}
    </Comp>
  )
}
