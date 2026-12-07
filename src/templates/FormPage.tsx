'use client'

// FormPage — the page type ST-04 as a page: header, banner, error overview,
// sections, and a footer with save and cancel that stays in view at the bottom
// of the scrolling area. It always saves explicitly (R-17) through
// `form.submit`, from the save button and from Cmd+S.
//
// The form edits every field it places, also when it edits a stored record.
// Child rows, such as the positions of an order, are a content section with
// `RecordRows`. Leaving with changes asks: links and the tab through the
// form's leave guard, cancel through the same question, after which the
// changes are discarded. After a save that failed the focus moves to the first
// field with an error.
//
// Sections stand one below the other; from `lg` on their `width` places them
// side by side. Below `sm` the footer's buttons take the full width.

import {useId, type ReactNode} from 'react'
import type {FieldValues} from 'react-hook-form'
import {Button} from '../atoms/Button'
import {recordFormShared, useRecordFormSections, type AnyRecordForm} from '../hooks/form-context'
import {useLinkComponent} from '../hooks/link-context'
import {useLabels} from '../i18n/context'
import {visibleActions, type Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {RecordSectionLayout, RecordSectionWidth} from '../lib/record'
import type {FormPageLabels, FormPageProps, FormPageSection} from '../lib/record-components'
import {ActionButton, type ActionLinkComponent} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {Form} from '../organisms/Form'
import {CancelButton, SaveButton} from '../molecules/FormActions'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {RecordFieldScope} from '../molecules/RecordField'
import {RecordFields} from '../organisms/RecordFields'
import {SECTION_CARD, SECTION_CARD_BODY, SECTION_CARD_HEAD, SECTION_CARD_TITLE, SECTION_CARD_TITLE_LINE} from '../internal/section-card'
import {Page} from './Page'

export type {FormPageLabels, FormPageProps, FormPageSection} from '../lib/record-components'

export const DEFAULT_FORM_PAGE_LABELS: FormPageLabels = {
  save: 'Save',
  cancel: 'Cancel',
}

const STACK: RecordSectionLayout = {kind: 'stack'}

/** Actions shown as buttons in a section header or the footer; the rest moves into a menu. */
const MAX_ACTION_BUTTONS = 2

const WIDTH: Record<RecordSectionWidth, string> = {
  full: 'lg:col-span-12',
  threeQuarters: 'lg:col-span-9',
  twoThirds: 'lg:col-span-8',
  half: 'lg:col-span-6',
  third: 'lg:col-span-4',
  quarter: 'lg:col-span-3',
}

function ActionGroup({actions, linkComponent, variant}: {actions: readonly Action[]; linkComponent?: ActionLinkComponent; variant: 'outline' | 'ghost'}) {
  const shown = visibleActions(actions)
  if (shown.length === 0) return null
  return (
    <>
      {shown.slice(0, MAX_ACTION_BUTTONS).map(action => (
        <ActionButton key={action.id} action={action} variant={variant} size="md" linkComponent={linkComponent} />
      ))}
      <ActionMenu actions={shown.slice(MAX_ACTION_BUTTONS)} size="md" linkComponent={linkComponent} />
    </>
  )
}

function SectionView({section, linkComponent}: {section: FormPageSection; linkComponent?: ActionLinkComponent}) {
  const headingId = useId()
  const place = cn('col-span-12 min-w-0', WIDTH[section.width ?? 'full'])
  if (section.content !== undefined && section.fields === undefined && section.framed === false) {
    return (
      <div data-slot="form-page-section" data-section={section.id} className={place}>
        {section.content}
      </div>
    )
  }
  const hasActions = section.actions !== undefined && visibleActions(section.actions).length > 0
  return (
    <section
      data-slot="form-page-section"
      data-section={section.id}
      aria-labelledby={headingId}
      className={cn(place, SECTION_CARD, 'flex flex-col')}
    >
      <header className={SECTION_CARD_HEAD}>
        <div className="min-w-0">
          <h2 id={headingId} className={cn(SECTION_CARD_TITLE, hasActions && SECTION_CARD_TITLE_LINE)}>
            {section.title}
          </h2>
          {section.description !== undefined && <p className="body-sm mt-0.5 text-muted-foreground">{section.description}</p>}
        </div>
        {hasActions && section.actions !== undefined && (
          <div data-slot="actions" className="flex shrink-0 items-center gap-2">
            <ActionGroup actions={section.actions} linkComponent={linkComponent} variant="outline" />
          </div>
        )}
      </header>
      <div data-slot="form-page-section-body" className={cn(SECTION_CARD_BODY, 'flex flex-col gap-4')}>
        {section.fields !== undefined && <RecordFields fields={section.fields} columns={section.columns} layout={section.layout} presentation={section.presentation} />}
        {section.content}
      </div>
    </section>
  )
}

function CancelLink({link: Link, href, onClick, children}: {link: ActionLinkComponent; href: string; onClick: () => void; children: ReactNode}) {
  return (
    <Button asChild variant="outline" size="md">
      <Link href={href} onClick={onClick}>
        {children}
      </Link>
    </Button>
  )
}

export function FormPage<Row, Values extends FieldValues, Output>({
  form: typedForm,
  sections,
  submitLabel,
  cancel,
  footerActions,
  labels,
  title,
  linkComponent,
  ...pageProps
}: FormPageProps<Row, Values, Output>) {
  const l = useLabels('formPage', DEFAULT_FORM_PAGE_LABELS, labels)
  const form = typedForm as unknown as AnyRecordForm
  const titleId = useId()
  useRecordFormSections(form, sections, STACK)
  const cancelLink = useLinkComponent(linkComponent)

  const cancelLabel = cancel?.label ?? l.cancel
  /** A cancel without a link asks this form's question, then discards the changes and runs `cancel.onClick`. */
  const cancelInPlace = async () => {
    const confirm = recordFormShared(form).confirmLeave
    if (confirm !== null && !(await confirm())) return
    form.discard()
    cancel?.onClick?.()
  }

  return (
    <Page {...pageProps} title={<span id={titleId}>{title}</span>} linkComponent={linkComponent}>
      <Form form={form} aria-labelledby={titleId} className="flex flex-col gap-6">
        <FormErrorSummary />
        <RecordFieldScope edits="placed">
          <div data-slot="form-page-sections" className="grid grid-cols-12 gap-6">
            {sections.map(section => (
              <SectionView key={section.id} section={section} linkComponent={linkComponent} />
            ))}
          </div>
        </RecordFieldScope>
        <div
          data-slot="form-page-footer"
          className={cn(
            'sticky bottom-0 z-20 flex flex-wrap items-center gap-2 border-t border-border bg-background',
            'py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
          )}
        >
          {footerActions !== undefined && visibleActions(footerActions).length > 0 && (
            <div data-slot="footer-actions" className="flex w-full items-center gap-2 sm:w-auto">
              <ActionGroup actions={footerActions} linkComponent={linkComponent} variant="ghost" />
            </div>
          )}
          <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
            {cancel !== undefined &&
              (cancel.href !== undefined && !form.saving ? (
                // The form's leave guard asks before a link leaves; `onClick` runs once the user agreed.
                <CancelLink link={cancelLink} href={cancel.href} onClick={() => cancel.onClick?.()}>
                  {cancelLabel}
                </CancelLink>
              ) : (
                <CancelButton size="md" disabled={form.saving} onClick={() => void cancelInPlace()}>
                  {cancelLabel}
                </CancelButton>
              ))}
            <SaveButton size="md" type="button" busy={form.saving} onClick={() => void form.submit()}>
              {submitLabel ?? l.save}
            </SaveButton>
          </div>
        </div>
      </Form>
    </Page>
  )
}
