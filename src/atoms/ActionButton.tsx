'use client'

// ActionButton — renders one `Action` (see `lib/actions`) as a button. With
// `iconOnly` (the prop, else the action's) it is an `IconButton` named by the
// label, which also shows as its tooltip (`title`) with the shortcut. An action with `pressed` is a
// toggle (`aria-pressed`), its `count` stands after the label or the icon. An
// action with `link` and `href` reads as a text link. An action with `href`
// renders through the app's `linkComponent` and navigates; otherwise `run`
// executes and a returned promise shows the busy state until it settles. An
// action with `children` opens a menu of its sub-actions instead, and an action
// with `input` opens its small form through the page's host (R-18). A disabled
// action with a reason explains itself in a tooltip. The action's `shortcut`
// is named in `aria-keyshortcuts`; the key is handled where the action lives,
// through this control (`data-action-id`), so its busy state shows.

import {useEffect, useRef, useState, type MouseEvent} from 'react'
import {Button, type ButtonTone, type ButtonVariant} from './Button'
import {IconButton, type IconButtonTone, type IconButtonVariant} from './IconButton'
import {afterConfirm, useActionConfirmHost} from '../hooks/action-confirm-context'
import {openActionInput, opensActionInput, useActionInputHost} from '../hooks/action-input-context'
import {useLinkComponent, type LinkComponent} from '../hooks/link-context'
import {actionLinkTarget, isActionDisabled, subActions, type Action} from '../lib/actions'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import {ariaKeyShortcuts, formatShortcut} from '../lib/shortcut'
import type {ControlSize, Tone} from '../lib/variants'
import {Count} from '../particles/Count'
import {ChevronDown} from '../particles/icons'
import {DropdownMenu, DropdownMenuContent, DropdownMenuTrigger} from '../ui/dropdown-menu'
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '../ui/tooltip'
import {ActionMenuItems, ExternalMark, type ActionMenuLabels} from './ActionMenu'

const DEFAULT_EXTERNAL_LABELS: Pick<ActionMenuLabels, 'opensInNewTab'> = {opensInNewTab: 'opens in a new tab'}

/** The link component an action with `href` renders through; the same as `LinkComponent`. */
export type ActionLinkComponent = LinkComponent

const BUTTON_TONE: Record<Tone, ButtonTone> = {
  neutral: 'neutral',
  primary: 'primary',
  success: 'success',
  destructive: 'destructive',
  warning: 'neutral',
  info: 'primary',
  ai: 'ai',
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
  ai: 'ai',
}

/** A toggle that is on keeps the tone of a selected control also at rest. */
const PRESSED_CLASS = 'aria-pressed:tint-primary aria-pressed:state-tinted aria-pressed:hover:state-tinted-hover'

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return typeof value === 'object' && value !== null && typeof (value as PromiseLike<unknown>).then === 'function'
}

/**
 * Runs `action.run`, or opens the action's form when it has `input`, and reports whether a run is still pending.
 * `onDone` follows a run that settled without an error and a submitted form.
 */
function useActionRunner(action: Action, onDone: (() => void) | undefined): {busy: boolean; run: () => void} {
  const host = useActionInputHost()
  const confirmHost = useActionConfirmHost()
  const [busy, setBusy] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const run = () => {
    if (opensActionInput(action)) {
      openActionInput(host, action, onDone)
      return
    }
    afterConfirm(confirmHost, action, () => runNow())
  }
  const runNow = () => {
    const result = action.run?.()
    if (!isPromiseLike(result)) {
      onDone?.()
      return
    }
    setBusy(true)
    const settle = () => {
      if (mounted.current) setBusy(false)
    }
    const settled = Promise.resolve(result)
    void settled.finally(settle)
    if (onDone !== undefined) void settled.then(onDone, () => {})
  }
  return {busy, run}
}

export interface ActionButtonProps {
  action: Action
  /** Control scale. Default `md`, or `sm` with `iconOnly`. */
  size?: ControlSize
  /** Default `outline`, or `quiet` with `iconOnly`; an action with `link` and `href` is a text link. */
  variant?: ButtonVariant
  /** The tone of the button where the action has none of its own, e.g. `neutral` for a grey `solid` beside the primary one. */
  tone?: ButtonTone
  /**
   * Only the icon is shown; the label names the button and shows as its tooltip. Without an icon the label is shown.
   * Default: the action's `iconOnly`.
   */
  iconOnly?: boolean
  /** Renders `href` actions; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  /** Alignment of the menu of sub-actions to the button. Default `start`. */
  menuAlign?: 'start' | 'center' | 'end'
  /** Runs once the action is done: its `run` settled without an error, or its form was submitted. */
  onDone?: () => void
  className?: string
  tabIndex?: number
}

export function ActionButton(props: ActionButtonProps) {
  const linkComponent = useLinkComponent(props.linkComponent)
  return <ActionButtonView {...props} linkComponent={linkComponent} />
}

function ActionButtonView({
  action,
  size,
  variant,
  tone: givenTone,
  iconOnly: iconOnlyProp,
  linkComponent: Link,
  menuAlign = 'start',
  onDone,
  className,
  tabIndex,
}: ActionButtonProps & {linkComponent: ActionLinkComponent}) {
  const {busy, run} = useActionRunner(action, onDone)
  const external = useLabels('actionMenu', DEFAULT_EXTERNAL_LABELS)
  const disabled = isActionDisabled(action)
  const reason = typeof action.disabled === 'string' ? action.disabled : undefined
  const Icon = action.icon
  const children = subActions(action)
  const asLink = action.href !== undefined && !disabled && children === null && !opensActionInput(action)
  const iconOnly = (iconOnlyProp ?? action.iconOnly ?? false) && Icon !== undefined
  // A link navigates and has no state; only a button is a toggle.
  const pressed = asLink || children !== null ? undefined : action.pressed
  const count = action.count ?? null
  const keyShortcuts = action.shortcut === undefined ? undefined : ariaKeyShortcuts(action.shortcut)
  // The tooltip of an icon: the label, with the shortcut as it prints. A disabled action shows its reason instead.
  const tip = !iconOnly || reason !== undefined ? undefined : action.shortcut === undefined ? action.label : `${action.label} (${formatShortcut(action.shortcut)})`
  const onClick = asLink ? undefined : (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (children === null) run()
  }
  let control
  if (iconOnly && count === null) {
    const iconVariant = variant ? ICON_VARIANT[variant] : 'quiet'
    const tone = ICON_TONE[action.tone ?? 'neutral']
    control = asLink ? (
      <IconButton
        asChild
        size={size ?? 'md'}
        variant={iconVariant}
        tone={tone}
        className={className}
        aria-label={action.external === true ? `${action.label} (${external.opensInNewTab})` : action.label}
        aria-keyshortcuts={keyShortcuts}
        data-action-id={action.id}
        title={tip}
        tabIndex={tabIndex}
      >
        <Link href={action.href as string} {...actionLinkTarget(action)}>
          <Icon aria-hidden />
        </Link>
      </IconButton>
    ) : (
      <IconButton
        size={size ?? 'md'}
        variant={iconVariant}
        tone={tone}
        pressed={pressed}
        busy={busy}
        disabled={disabled}
        className={className}
        aria-label={action.label}
        aria-keyshortcuts={keyShortcuts}
        data-action-id={action.id}
        title={tip}
        tabIndex={tabIndex}
        onClick={onClick}
      >
        <Icon aria-hidden />
      </IconButton>
    )
  } else {
    const shownVariant = action.link === true && asLink ? 'link' : (variant ?? (iconOnly ? 'ghost' : 'outline'))
    // The space separates label and count in the accessible name; a flex container renders no box for it. A button with
    // a border takes the count as a compartment flush at its edge, over the padding of its size.
    const flush = shownVariant === 'outline'
    const bleed = iconOnly ? (size === 'sm' ? '[--count-bleed:6px]' : '[--count-bleed:8px]') : size === 'sm' ? '[--count-bleed:10px]' : '[--count-bleed:12px]'
    const countNode = count !== null && (
      <>
        {' '}
        <Count
          value={count}
          form={flush ? 'flush' : 'free'}
          className={cn('group-aria-pressed/action:text-current', flush && bleed)}
        />
      </>
    )
    const tone = action.tone ? BUTTON_TONE[action.tone] : givenTone
    // With `iconOnly` and a count the label is read, not shown: the icon and the number stand for it.
    const label = iconOnly ? <span className="sr-only">{action.label}</span> : action.label
    const classes = cn(
      'group/action',
      pressed !== undefined && PRESSED_CLASS,
      shownVariant === 'link' && 'h-auto px-0',
      iconOnly && (size === 'sm' ? 'px-1.5' : 'px-2'),
      className,
    )
    control = asLink ? (
      <Button asChild size={size} variant={shownVariant} tone={tone} icon={Icon} className={classes} aria-keyshortcuts={keyShortcuts} data-action-id={action.id} title={tip} tabIndex={tabIndex}>
        <Link href={action.href as string} {...actionLinkTarget(action)}>
          {label}
          {countNode}
          {action.external === true && <ExternalMark label={external.opensInNewTab} iconHidden={Icon !== undefined} />}
        </Link>
      </Button>
    ) : (
      <Button
        type="button"
        size={size}
        variant={shownVariant}
        tone={tone}
        icon={Icon}
        busy={busy}
        disabled={disabled}
        className={classes}
        aria-pressed={pressed}
        aria-keyshortcuts={keyShortcuts}
        data-action-id={action.id}
        title={tip}
        tabIndex={tabIndex}
        onClick={onClick}
      >
        {label}
        {countNode}
        {children !== null && <ChevronDown aria-hidden />}
      </Button>
    )
  }

  if (children !== null && !disabled) {
    control = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{control}</DropdownMenuTrigger>
        <DropdownMenuContent align={menuAlign}>
          <ActionMenuItems actions={children} linkComponent={Link} onDone={onDone} />
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  if (!reason) return control
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* A disabled button takes no focus and no pointer events; the wrapper holds them for the reason. */}
          <span className="inline-flex" tabIndex={tabIndex ?? 0}>
            {control}
          </span>
        </TooltipTrigger>
        <TooltipContent>{reason}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
