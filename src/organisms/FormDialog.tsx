'use client'

// Form dialog — the complete modal pattern in one component. Consumers only
// supply header metadata and body sections; the dialog owns overlay, hero
// header (optional tint gradient + preview slot), sticky footer with
// Cancel + Submit, Escape/outside closing and focus trap (Radix Dialog).
//
// With `form` it is ST-04 as a dialog: the body stands inside `Form` with the
// error overview at its top and edits every field it places (a form, also of a
// stored record), submit runs `form.submit` and the dialog closes
// once the save went through. Cancel, the close button, Escape and a click
// outside ask through the form's leave guard while it holds changes, with the
// dialog's own wording (`dialogLeave*` of the form labels), and leaving
// discards them. The focus starts in the first field and moves to the
// first invalid one after a save that failed. A save that answers
// `{ok: false}`, with or without a message, keeps the dialog open. Without
// `form` the dialog is controlled by its props alone.
//
// A form that saves per field shows only "Close": closing saves what is not
// saved yet and stays open when a save fails; leaving then asks and drops the
// value that failed. `titleField` edits the title in place as that field, its
// error under it and its saving state beside it. `headerActions` stand before
// the close button; `submitShortcut` submits on Cmd+Enter or Ctrl+Enter.
//
// Head and footer take actions as data (E-08) and give each the size and
// variant of its zone: ghost and small in the head, ghost on the left of the
// footer (`secondaryActions`), outline beside cancel and submit
// (`footerActions`). `headerEnd` and `footerInfo` are passive.
//
// Closing returns the focus to the element that held it when the dialog
// opened, also when no Radix trigger opened it.
//
// If a form doesn't fit this pattern, extend this component rather than
// bending the form.

import {useId, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode} from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import type {FieldValues} from 'react-hook-form'
import {Check, Info, Loader2, Plus, X} from '../particles/icons'
import {DEFAULT_RECORD_FIELD_LABELS} from '../molecules/RecordField'
import {RecordTitle, titleErrorOf} from '../internal/record-title'
import {ariaKeyShortcuts, formatShortcut} from '../lib/shortcut'
import {Button} from '../atoms/Button'
import type {IconComponent, Tone} from '../lib/variants'
import {visibleActions, type Action} from '../lib/actions'
import type {FormDialogFormProps} from '../lib/record-components'
import {DEFAULT_FORM_LABELS, RecordFormProvider, type AnyRecordForm} from '../hooks/form-context'
import {useIsMobile} from '../hooks/use-mobile'
import {useLabels} from '../i18n/context'
import {useActionShortcuts, useShortcuts} from '../hooks/use-shortcuts'
import {DEFAULT_SHORTCUT_LABELS} from '../internal/keyboard/labels'
import {cn} from '../lib/cn'
import {confirmFormClose, firstFieldElement, SubmitOutcome} from '../internal/form-submit'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {Form} from './Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {RecordFieldScope} from '../molecules/RecordField'

export type {FormDialogFormProps} from '../lib/record-components'

export interface FormDialogLabels {
  /** Submit of a dialog with `purpose: 'create'`. */
  create: string
  /** Footer cancel button in form mode. */
  cancel: string
  /** Footer button in view-only mode (no `submitLabel`). */
  close: string
  /** aria-label of the close X in the hero header. */
  closeHero: string
}

const defaultLabels: FormDialogLabels = {
  create: 'Create',
  cancel: 'Cancel',
  close: 'Close',
  closeHero: 'Close dialog',
}

/** The submit label with `form` and without `submitLabel`, from the labels of `FormActions`. */
const defaultSaveLabels = {cancel: 'Cancel', save: 'Save', saving: 'Saving…'}

export type FormDialogSize = 'sm' | 'md' | 'lg' | 'xl'
export type FormDialogPurpose = 'create' | 'save'

const SIZE_WIDTH: Record<FormDialogSize, number> = {sm: 480, md: 680, lg: 800, xl: 1024}

const ICON_TONE: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted-foreground',
  primary: 'state-soft tint-primary',
  success: 'state-soft tint-success',
  warning: 'state-soft tint-warning',
  info: 'state-soft tint-info',
  ai: 'state-soft tint-ai',
  destructive: 'state-soft tint-destructive',
}

/** Side actions shown as buttons; the rest moves into a menu. */
const MAX_SECONDARY_ACTIONS = 2

/** Actions in the head shown as buttons; the rest moves into a menu. */
const MAX_HEADER_ACTIONS = 2

/** Actions beside cancel and submit shown as buttons; the rest moves into a menu. */
const MAX_FOOTER_ACTIONS = 2

const SUBMIT_SHORTCUT = 'mod+enter'

/** Cmd+Enter on macOS, Ctrl+Enter elsewhere; either is taken on every platform. */
function isSubmitShortcut(event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'isComposing'>): boolean {
  return event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && !event.isComposing
}

/** Whether a key belongs to the title edited in place, whose Escape restores it instead of closing the dialog. */
function isTitleInput(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('input[data-slot="record-title"]') !== null
}

export interface FormDialogProps<Row = unknown, Values extends FieldValues = FieldValues, Output = Values>
  extends FormDialogFormProps<Row, Values, Output> {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Caption above the title in the hero (e.g. "Create project"). */
  caption?: ReactNode
  /** Heading in the hero; with `titleField` what it shows while that field is empty and cannot be edited. */
  title: ReactNode
  /**
   * With `form`: the field the title shows, edited in place as that field (as `titleField` of `RecordPage`): it
   * reads as the heading and becomes an input on click, Enter or F2; its error stands under it, its saving state
   * beside it.
   */
  titleField?: string
  /** Actions in the head before the close button, e.g. "open in the source system" as an `external` link. */
  headerActions?: Action[]
  /** Cmd+Enter or Ctrl+Enter submits, from anywhere in the dialog, a text area included. Default false. */
  submitShortcut?: boolean
  /**
   * Passive content at the end of the title line, before the close button, e.g. the context name with its icon.
   * It stands beside the title in a wide dialog and under it in a narrow one, muted; no controls in there, an action
   * goes into `headerActions`. With `form` it reads the form like the body does, so a `RecordValue` there follows a
   * field.
   */
  headerEnd?: ReactNode
  /** Any CSS colour, e.g. `"hsl(4 55% 50%)"` or `"var(--primary)"` — renders
   *  the radial gradient at the top right of the hero. */
  heroTint?: string | null
  /** Arbitrary slot below the hero header (e.g. a live preview card). */
  hero?: ReactNode
  /** Width as a step: `sm` 480 px, `md` 680 px (default), wide enough for the toolbar of a rich text field in one line, `lg` 800 px, `xl` 1024 px. */
  size?: FormDialogSize
  /** A square before caption and title, e.g. the icon of the kind of record; in the tone of `iconTone`. */
  icon?: IconComponent
  /** Tone of the icon's square. Default `neutral`. */
  iconTone?: Tone
  /** Escape hatch: keeps the centred dialog below `md` instead of the
   *  bottom sheet. */
  disableMobileSheet?: boolean
  /**
   * What the submit does, which gives its label and icon (A-27): `create` ("Create", plus), `save` ("Save", check).
   * Default `save` with `form` or `submitLabel`; without either the dialog only shows and closes.
   */
  purpose?: FormDialogPurpose
  /** A label of its own for the submit, e.g. "Create ticket"; default the label of `purpose`. */
  submitLabel?: string
  /**
   * `destructive` for a submit that deletes or cannot be undone, `ai` for a submit that hands the form to an AI;
   * otherwise the submit is the primary button.
   */
  submitTone?: 'destructive' | 'ai'
  submitDisabled?: boolean
  /** Submit is running: spinner icon, clicks ignored, Cancel disabled. With
   *  `form` it follows `form.saving`. */
  submitBusy?: boolean
  /** Footer cancel label. Takes precedence over `labels.cancel` /
   *  `labels.close`. */
  cancelLabel?: ReactNode
  /** A note on the left of the footer, in small text with an info icon, cut to one line. */
  footerInfo?: string
  /**
   * Actions beside cancel and submit, e.g. the parallel answers of a detail dialog: outline buttons, the first two
   * as buttons, the rest in a menu. Side actions such as "delete" go into `secondaryActions`.
   */
  footerActions?: Action[]
  /** Required in form mode without `form` (with `submitLabel`), ignored in
   *  view-only mode. With `form` the submit runs `form.submit`. */
  onSubmit?: () => void | Promise<void>
  /** Runs instead of closing, after the question when `form` holds changes. */
  onCancel?: () => void
  /** Renders `href` actions of the head and the footer; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  /** Body — usually several `<FormSection>`s. */
  children: ReactNode
  /** Test hook on the submit button (`data-testid`). */
  submitTestId?: string
  /** Extra classes on the dialog shell. */
  className?: string
  labels?: Partial<FormDialogLabels>
}

/**
 * Whether an interaction outside the dialog belongs to a popover the dialog opened, e.g. a select's list in a
 * portal, or is a focus move rather than a click. Neither is the user's intent to close the dialog.
 */
function isPopoverOrFocusEvent(originalEvent: Event): boolean {
  // Radix calls `onInteractOutside` from pointer-down-outside and from
  // focus-outside. `focusin` happens e.g. when a dropdown closes after an item
  // click and focus briefly leaves the layer.
  if (originalEvent.type === 'focusin') return true
  // `composedPath()` is fixed at event time — it still contains the menu item
  // and its popper wrapper even if the popover has unmounted by now, unlike
  // `event.target.closest(...)`. Matched: every Radix float
  // (`[data-radix-popper-content-wrapper]`) and the ARIA roles that only occur
  // in popover surfaces, for popovers that unmount on click before this runs.
  const path = (originalEvent.composedPath?.() as Element[]) ?? []
  return path.some(el => {
    if (!(el instanceof Element)) return false
    if (el.hasAttribute('data-radix-popper-content-wrapper')) return true
    const role = el.getAttribute('role')
    return (
      role === 'menu' ||
      role === 'menuitem' ||
      role === 'menuitemcheckbox' ||
      role === 'menuitemradio' ||
      role === 'listbox' ||
      role === 'option'
    )
  })
}

function HeaderActions({actions, linkComponent}: {actions: Action[]; linkComponent?: ActionLinkComponent}) {
  const shown = visibleActions(actions)
  if (shown.length === 0) return null
  const buttons = shown.slice(0, MAX_HEADER_ACTIONS)
  const overflow = shown.slice(MAX_HEADER_ACTIONS)
  return (
    <div data-slot="header-actions" className="flex shrink-0 items-center gap-1">
      {buttons.map(action => (
        <ActionButton key={action.id} action={action} variant="ghost" size="md" linkComponent={linkComponent} />
      ))}
      <ActionMenu actions={overflow} size="md" align="end" linkComponent={linkComponent} />
    </div>
  )
}

function FooterActions({actions, linkComponent}: {actions: Action[]; linkComponent?: ActionLinkComponent}) {
  const shown = visibleActions(actions)
  if (shown.length === 0) return null
  const buttons = shown.slice(0, MAX_FOOTER_ACTIONS)
  const overflow = shown.slice(MAX_FOOTER_ACTIONS)
  return (
    <div data-slot="footer-actions" className="flex items-center gap-2">
      <ActionMenu actions={overflow} size="md" align="end" linkComponent={linkComponent} />
      {buttons.map(action => (
        <ActionButton key={action.id} action={action} variant="outline" size="md" linkComponent={linkComponent} />
      ))}
    </div>
  )
}

function SecondaryActions({actions, linkComponent}: {actions: Action[]; linkComponent?: ActionLinkComponent}) {
  const shown = visibleActions(actions)
  if (shown.length === 0) return null
  const buttons = shown.slice(0, MAX_SECONDARY_ACTIONS)
  const overflow = shown.slice(MAX_SECONDARY_ACTIONS)
  return (
    <div data-slot="secondary-actions" className="flex items-center gap-2">
      {buttons.map(action => (
        <ActionButton key={action.id} action={action} variant="ghost" size="md" linkComponent={linkComponent} />
      ))}
      <ActionMenu actions={overflow} size="md" align="start" linkComponent={linkComponent} />
    </div>
  )
}

export function FormDialog<Row = unknown, Values extends FieldValues = FieldValues, Output = Values>({
  open,
  onOpenChange,
  caption,
  title,
  titleField,
  headerActions,
  submitShortcut = false,
  headerEnd,
  heroTint,
  hero,
  size = 'md',
  icon: Icon,
  iconTone = 'neutral',
  purpose: purposeProp,
  disableMobileSheet,
  submitLabel,
  submitTone,
  submitDisabled,
  submitBusy: submitBusyProp = false,
  cancelLabel,
  footerInfo,
  footerActions,
  onSubmit,
  onCancel,
  form: typedForm,
  secondaryActions,
  linkComponent,
  children,
  submitTestId,
  className,
  labels,
}: FormDialogProps<Row, Values, Output>) {
  const l = useLabels('formDialog', defaultLabels, labels)
  const saveLabels = useLabels('formActions', defaultSaveLabels)
  const formLabels = useLabels('form', DEFAULT_FORM_LABELS)
  const form = typedForm as unknown as AnyRecordForm | undefined
  const fieldLabels = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS)
  const titleErrorId = useId()
  // A form that saves per field has nothing to submit: the footer closes.
  const fieldMode = form?.saveMode === 'field'
  const viewOnly = (form === undefined && submitLabel === undefined && purposeProp === undefined) || fieldMode
  const purpose = purposeProp ?? 'save'
  const effectiveSubmitLabel = submitLabel ?? (purpose === 'create' ? l.create : saveLabels.save)
  const submitIcon = submitTone === 'destructive' ? undefined : purpose === 'create' ? Plus : Check
  const submitBusy = form === undefined ? submitBusyProp : form.saving
  const effectiveCancelLabel = cancelLabel ?? (viewOnly ? l.close : l.cancel)

  const contentRef = useRef<HTMLDivElement>(null)
  const keys = useLabels('shortcuts', DEFAULT_SHORTCUT_LABELS)
  useActionShortcuts([...(headerActions ?? []), ...(secondaryActions ?? []), ...(footerActions ?? [])], {ref: contentRef, id: 'dialog', label: typeof title === 'string' ? title : keys.actions})
  // Handled by the dialog itself; listed in the shortcut overview.
  useShortcuts([...(submitShortcut && !viewOnly ? [{id: 'submit', shortcut: SUBMIT_SHORTCUT, label: keys.submit}] : []), {id: 'close', shortcut: 'escape', label: viewOnly ? l.close : keys.cancel}], {ref: contentRef})
  const returnFocus = useRef<HTMLElement | null>(null)
  const closing = useRef(false)
  const latest = useRef({form, onOpenChange, onCancel})
  useLayoutEffect(() => {
    latest.current = {form, onOpenChange, onCancel}
  })

  // Runs before the content's focus scope moves the focus in, so it still sees the element that opened the dialog.
  useLayoutEffect(() => {
    if (!open) return
    const active = document.activeElement
    returnFocus.current = active instanceof HTMLElement && active !== document.body ? active : null
  }, [open])

  const handleCancel = () => {
    if (onCancel) onCancel()
    else onOpenChange(false)
  }

  /** Form mode: asks while the form holds changes, then discards them and closes (or runs `onCancel`). */
  const requestClose = async () => {
    const current = latest.current.form
    if (current === undefined) {
      handleCancel()
      return
    }
    if ((current.saving && current.saveMode !== 'field') || closing.current) return
    closing.current = true
    try {
      if (!(await confirmFormClose(current))) return
      const {onCancel: cancel, onOpenChange: change} = latest.current
      if (cancel) cancel()
      else change(false)
    } finally {
      closing.current = false
    }
  }

  const handleSubmit = () => {
    if (viewOnly || submitDisabled || submitBusy) return
    if (form !== undefined) {
      void form.submit()
      return
    }
    if (onSubmit) void onSubmit()
  }

  // Below `md` the dialog slides in as a bottom sheet (full width, rounded
  // top, taller). Desktop stays centred.
  const isMobile = useIsMobile()
  const mobileSheet = isMobile && !disableMobileSheet

  // The tint is the colour of the role `surface-hero-tinted`; its strength lives in `roles.css`.
  const heroStyle = heroTint ? ({'--role-c': heroTint} as CSSProperties) : undefined

  const closeButton = (
    <button
      type="button"
      className="text-muted-foreground hover:text-foreground rounded p-1 cursor-pointer shrink-0"
      // Deliberately distinct from `labels.close` so it doesn't clash with the
      // footer button's accessible name in view-only mode.
      aria-label={l.closeHero}
      onClick={form === undefined ? undefined : () => void requestClose()}
    >
      <X width={18} height={18} />
    </button>
  )

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={next => {
        if (!next && form !== undefined) {
          void requestClose()
          return
        }
        onOpenChange(next)
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="form-dialog-overlay" />
        <DialogPrimitive.Content
          ref={contentRef}
          // No `transform: translateX(-50%)`: the resulting stacking context
          // breaks hit-testing of portalled listboxes (Chromium routes the
          // click to the dialog footer instead of the item). Centring via
          // `inset-x-0` + `mx-auto` + width constraint looks the same.
          className={cn(
            'form-dialog-shell fixed z-50',
            mobileSheet
              ? 'inset-x-0 bottom-0 rounded-t-2xl rounded-b-none'
              : 'top-20 inset-x-0 mx-auto',
            className,
          )}
          style={
            mobileSheet
              ? {maxWidth: 'none', width: '100%', maxHeight: '92dvh'}
              : {maxWidth: SIZE_WIDTH[size], width: 'calc(100vw - 32px)'}
          }
          onOpenAutoFocus={event => {
            if (form === undefined) return
            const first = firstFieldElement(form, contentRef.current)
            if (first === null) return
            event.preventDefault()
            first.focus()
          }}
          onCloseAutoFocus={event => {
            const target = returnFocus.current
            returnFocus.current = null
            if (target === null || !target.isConnected) return
            event.preventDefault()
            target.focus()
          }}
          onEscapeKeyDown={event => {
            // Popover surfaces (Radix floats inside
            // `data-radix-popper-content-wrapper`) live outside DialogContent
            // in the DOM. While one is open, Escape must only close the
            // popover (handled there), not the dialog.
            if (document.querySelector('[data-radix-popper-content-wrapper]') || isTitleInput(event.target)) {
              event.preventDefault()
              return
            }
            if (form !== undefined) {
              event.preventDefault()
              void requestClose()
              return
            }
            handleCancel()
          }}
          onInteractOutside={event => {
            // A click inside a portalled popover (select option, dropdown
            // item, …) counts as "outside DialogContent" for Radix. Radix
            // wraps the DOM event in a CustomEvent — `event.target` is
            // DialogContent itself; the real target is in
            // `event.detail.originalEvent`.
            if (isPopoverOrFocusEvent(event.detail.originalEvent as Event)) {
              event.preventDefault()
              return
            }
            if (form !== undefined) {
              event.preventDefault()
              void requestClose()
              return
            }
            handleCancel()
          }}
          aria-describedby={undefined}
          onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
            if (!submitShortcut || viewOnly || !isSubmitShortcut(event.nativeEvent)) return
            event.preventDefault()
            handleSubmit()
          }}
        >
          {/* Hero header — optional radial gradient + caption/title + close X
             + optional hero slot. `shrink-0`: on small viewports the shell
             hits `max-height`; without it all three flex children would
             shrink and the hero (overflow-hidden) would clip its content. */}
          <div
            className={cn('px-6 pt-6 pb-5 relative overflow-hidden border-b border-border shrink-0', heroTint ? 'surface-hero-tinted' : 'surface-hero')}
            style={heroStyle}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              {Icon && (
                <div data-slot="dialog-icon" data-tone={iconTone} className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', ICON_TONE[iconTone])}>
                  <Icon aria-hidden className="size-5" />
                </div>
              )}
              <div className="@container/dialog-header min-w-0 flex-1">
                <div className="flex flex-col gap-2 @md/dialog-header:flex-row @md/dialog-header:items-end @md/dialog-header:gap-4">
                  <div className="min-w-0 flex-1">
                    {caption && <div className="caption text-muted-foreground mb-1">{caption}</div>}
                    <DialogPrimitive.Title className={cn('heading-2 text-foreground', titleField === undefined || form === undefined ? 'truncate' : 'min-w-0')}>
                      {titleField === undefined || form === undefined ? (
                        title
                      ) : (
                        <RecordTitle
                          form={form}
                          name={titleField}
                          fallback={title}
                          errorId={titleErrorOf(form, titleField) === undefined ? undefined : titleErrorId}
                          labels={fieldLabels}
                          size="dialog"
                        />
                      )}
                    </DialogPrimitive.Title>
                    {titleField !== undefined && form !== undefined && titleErrorOf(form, titleField) !== undefined && (
                      <p id={titleErrorId} data-slot="title-error" className="caption mt-1 text-destructive-text">
                        {titleErrorOf(form, titleField)}
                      </p>
                    )}
                  </div>
                  {headerEnd != null && (
                    <div data-slot="header-end" className="flex max-w-full shrink-0 items-center gap-2 text-muted-foreground">
                      {form === undefined ? headerEnd : <RecordFormProvider form={form}>{headerEnd}</RecordFormProvider>}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {headerActions !== undefined && (form === undefined ? <HeaderActions actions={headerActions} linkComponent={linkComponent} /> : <RecordFormProvider form={form}><HeaderActions actions={headerActions} linkComponent={linkComponent} /></RecordFormProvider>)}
                {form === undefined ? <DialogPrimitive.Close asChild>{closeButton}</DialogPrimitive.Close> : closeButton}
              </div>
            </div>
            {hero}
          </div>

          {/* Body — scrollable, constant gap between sections. */}
          {form === undefined ? (
            <div data-slot="form-dialog-body" className="form-dialog-body px-6 py-6 flex flex-col gap-6">
              {children}
            </div>
          ) : (
            <div data-slot="form-dialog-body" className="form-dialog-body px-6 py-6">
              <Form
                form={form}
                aria-label={typeof title === 'string' ? title : undefined}
                className="flex flex-col gap-6"
                labels={{
                  leaveTitle: formLabels.dialogLeaveTitle,
                  leaveDescription: formLabels.dialogLeaveDescription,
                  leaveConfirm: formLabels.dialogLeaveConfirm,
                }}
              >
                <FormErrorSummary />
                <RecordFieldScope edits="placed">{children}</RecordFieldScope>
                <SubmitOutcome form={form} onSuccess={() => latest.current.onOpenChange(false)} />
              </Form>
            </div>
          )}

          {/* Sticky footer — side actions and info note left, Cancel + Submit
             right. `shrink-0`: see hero header. */}
          <div
            data-slot="form-dialog-footer"
            className="px-6 py-4 border-t border-border bg-surface-1 flex flex-wrap items-center justify-between gap-2 shrink-0"
          >
            <div className="flex min-w-0 items-center gap-3">
              {secondaryActions !== undefined && <SecondaryActions actions={secondaryActions} linkComponent={linkComponent} />}
              {footerInfo && (
                <span className="caption text-muted-foreground inline-flex items-center gap-1.5 min-w-0">
                  <Info width={12} height={12} className="shrink-0" />
                  <span className="truncate">{footerInfo}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end ml-auto">
              {footerActions !== undefined && <FooterActions actions={footerActions} linkComponent={linkComponent} />}
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={form === undefined ? handleCancel : () => void requestClose()}
                disabled={submitBusy && !fieldMode}
              >
                {effectiveCancelLabel}
              </Button>
              {!viewOnly && (
                <Button
                  type="button"
                  size="md"
                  tone={submitTone ?? 'primary'}
                  icon={submitBusy ? Loader2 : submitIcon}
                  busy={submitBusy}
                  disabled={submitDisabled}
                  onClick={handleSubmit}
                  aria-keyshortcuts={submitShortcut ? ariaKeyShortcuts(SUBMIT_SHORTCUT) : undefined}
                  title={submitShortcut ? formatShortcut(SUBMIT_SHORTCUT) : undefined}
                  data-testid={submitTestId}
                >
                  {effectiveSubmitLabel}
                </Button>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
