'use client'

// ActionButton — renders one `Action` (see `lib/actions`) as a button. With
// `iconOnly` it is an `IconButton` named by the label. An action with `href`
// renders through the app's `linkComponent` and navigates; otherwise `run`
// executes and a returned promise shows the busy state until it settles. An
// action with `children` opens a menu of its sub-actions instead. A disabled
// action with a reason explains itself in a tooltip.

import {useEffect, useRef, useState, type AnchorHTMLAttributes, type ComponentType, type MouseEvent} from 'react'
import {Button, type ButtonTone, type ButtonVariant} from '../atoms/Button'
import {IconButton, type IconButtonTone, type IconButtonVariant} from '../atoms/IconButton'
import {isActionDisabled, subActions, type Action} from '../lib/actions'
import type {ControlSize, Tone} from '../lib/variants'
import {ChevronDown} from '../particles/icons'
import {DropdownMenu, DropdownMenuContent, DropdownMenuTrigger} from '../ui/dropdown-menu'
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '../ui/tooltip'
import {ActionMenuItems} from './ActionMenu'

export type ActionLinkComponent = ComponentType<AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}>

const DefaultLink: ActionLinkComponent = props => <a {...props} />

const BUTTON_TONE: Record<Tone, ButtonTone> = {
  neutral: 'neutral',
  primary: 'primary',
  success: 'success',
  destructive: 'destructive',
  warning: 'neutral',
  info: 'primary',
}

const ICON_VARIANT: Record<ButtonVariant, IconButtonVariant> = {
  solid: 'solid',
  outline: 'outline',
  ghost: 'ghost',
  link: 'quiet',
}

const ICON_TONE: Record<Tone, IconButtonTone> = {
  neutral: 'neutral',
  primary: 'primary',
  success: 'success',
  warning: 'warning',
  destructive: 'destructive',
  info: 'primary',
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return typeof value === 'object' && value !== null && typeof (value as PromiseLike<unknown>).then === 'function'
}

/** Runs `action.run` and reports whether it is still pending. */
function useActionRunner(action: Action): {busy: boolean; run: () => void} {
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const run = () => {
    const result = action.run?.()
    if (!isPromiseLike(result)) return
    setBusy(true)
    const settle = () => {
      if (mounted.current) setBusy(false)
    }
    void Promise.resolve(result).finally(settle)
  }
  return {busy, run}
}

export interface ActionButtonProps {
  action: Action
  /** Control scale. Default `md`, or `sm` with `iconOnly`. */
  size?: ControlSize
  /** Default `outline`, or `quiet` with `iconOnly`. */
  variant?: ButtonVariant
  /** Only the icon is shown; the label names the button. Without an icon the label is shown. */
  iconOnly?: boolean
  /** Renders `href` actions; default a plain anchor. */
  linkComponent?: ActionLinkComponent
  /** Alignment of the menu of sub-actions to the button. Default `start`. */
  menuAlign?: 'start' | 'center' | 'end'
  className?: string
  tabIndex?: number
}

export function ActionButton({
  action,
  size,
  variant,
  iconOnly = false,
  linkComponent: Link = DefaultLink,
  menuAlign = 'start',
  className,
  tabIndex,
}: ActionButtonProps) {
  const {busy, run} = useActionRunner(action)
  const disabled = isActionDisabled(action)
  const reason = typeof action.disabled === 'string' ? action.disabled : undefined
  const Icon = action.icon
  const children = subActions(action)
  const asLink = action.href !== undefined && !disabled && children === null
  const onClick = asLink ? undefined : (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (children === null) run()
  }

  let control
  if (iconOnly && Icon) {
    const iconVariant = variant ? ICON_VARIANT[variant] : 'quiet'
    const tone = ICON_TONE[action.tone ?? 'neutral']
    control = asLink ? (
      <IconButton asChild size={size ?? 'sm'} variant={iconVariant} tone={tone} className={className} aria-label={action.label} title={action.label} tabIndex={tabIndex}>
        <Link href={action.href as string}>
          <Icon aria-hidden />
        </Link>
      </IconButton>
    ) : (
      <IconButton
        size={size ?? 'sm'}
        variant={iconVariant}
        tone={tone}
        busy={busy}
        disabled={disabled}
        className={className}
        aria-label={action.label}
        title={reason ? undefined : action.label}
        tabIndex={tabIndex}
        onClick={onClick}
      >
        <Icon aria-hidden />
      </IconButton>
    )
  } else {
    const tone = action.tone ? BUTTON_TONE[action.tone] : undefined
    control = asLink ? (
      <Button asChild size={size} variant={variant ?? 'outline'} tone={tone} icon={Icon} className={className} tabIndex={tabIndex}>
        <Link href={action.href as string}>{action.label}</Link>
      </Button>
    ) : (
      <Button
        type="button"
        size={size}
        variant={variant ?? 'outline'}
        tone={tone}
        icon={Icon}
        busy={busy}
        disabled={disabled}
        className={className}
        tabIndex={tabIndex}
        onClick={onClick}
      >
        {action.label}
        {children !== null && <ChevronDown aria-hidden />}
      </Button>
    )
  }

  if (children !== null && !disabled) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{control}</DropdownMenuTrigger>
        <DropdownMenuContent align={menuAlign}>
          <ActionMenuItems actions={children} linkComponent={Link} />
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  if (!reason) return control
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex" tabIndex={tabIndex ?? 0}>
            {control}
          </span>
        </TooltipTrigger>
        <TooltipContent>{reason}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
