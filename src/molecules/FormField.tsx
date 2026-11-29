'use client'

// FormField — label, hint, description, control and error in one spacing.
// The caller passes the control as `children`.
//
// Label and control: the field id reaches the control in two ways —
//   1. through context (`useFormFieldId`), which the library's controls
//      (TextField, DatePicker, Select, …) read,
//   2. through `cloneElement`, when the only child is an element without an
//      `id` of its own and no `htmlFor` is set, so raw `<input>`, `<textarea>`
//      and `ui/input` work as well.
// A child with an `id` of its own is what the label points to.
//
// With `name` inside a `Form` the field binds to the form: it shows the
// field's error from the schema and the server, the hint of a dependent field
// (R-27), and a function as `children` receives the binding. The hint of a
// dependent field names the fields it still waits for as their places name
// them, where a `RecordField` placed one with a `label` of its own.
//
// The error, else the note, stands under the control with an id; controls
// that point their `aria-describedby` at `useFormFieldMessageId` are
// described by it.

import {Children, Fragment, cloneElement, createContext, isValidElement, useCallback, useContext, useId} from 'react'
import type {ReactElement, ReactNode} from 'react'
import {useController} from 'react-hook-form'
import {recordFormShared, useRecordFormContext, type AnyRecordForm} from '../hooks/form-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {cn} from '../lib/cn'
import {lockingDependencies} from '../lib/form'
import {fillLabel} from '../internal/collection/labels'
import type {FormFieldBinding, FormFieldBindingProps, RecordFieldLabels} from '../lib/record-components'

export type {FormFieldBinding, FormFieldBindingProps} from '../lib/record-components'

interface FormFieldContextValue {
  id: string
  labelId: string
  /** Id of the error or note under the control while one stands. */
  messageId: string | undefined
}
const FormFieldContext = createContext<FormFieldContextValue | null>(null)

/** Field id of the surrounding `<FormField>`; controls set it as their `id` when they have none of their own. */
export function useFormFieldId(): string | undefined {
  return useContext(FormFieldContext)?.id
}

/**
 * Id of the label of the surrounding `<FormField>`, for controls that are not a labelable element (such as
 * `div role="combobox"`) and take their name through `aria-labelledby`.
 */
export function useFormFieldLabelId(): string | undefined {
  return useContext(FormFieldContext)?.labelId
}

/** Id of the error or the note under the control of the surrounding `<FormField>` while one stands, for `aria-describedby`. */
export function useFormFieldMessageId(): string | undefined {
  return useContext(FormFieldContext)?.messageId
}

/** Elements a `<label for>` activates itself; the label moves the focus to anything else. */
const LABELABLE = 'input, select, textarea, button, meter, output, progress'

/** The hints of a bound dependent field; app-wide they come from `recordField`. */
export type FormFieldLabels = Pick<RecordFieldLabels, 'locked' | 'cleared'>

const defaultLabels: FormFieldLabels = {
  locked: 'Choose {field} first',
  cleared: 'Cleared because {field} changed',
}

export interface FormFieldProps extends FormFieldBindingProps {
  /** Label text or node. */
  label: ReactNode
  /** Small hint beside the label, e.g. a unit. A field that may stay empty says so with `optional`, not here. */
  hint?: ReactNode
  /** Red asterisk after the label (through CSS, not part of the accessible name). */
  required?: boolean
  /** Marks the field as one that may stay empty, beside the label in the fixed words of the label `optional`. */
  optional?: boolean
  /** Error text below the control; wins over the error of a bound field. */
  error?: ReactNode
  /** Description below the label, above the control. */
  description?: ReactNode
  className?: string
  /** Explicit control id, when the control sits deeper. Default: the child's `id`, else `useId()`. */
  htmlFor?: string
  /** A hint under the control while there is no error, e.g. why it is disabled; wins over the hints of a dependent field. */
  note?: string
  /** A bound field: locks the binding as a field waiting for the one it depends on does. */
  disabled?: boolean
  labels?: Partial<FormFieldLabels>
}

type IdProps = {id?: string}

/** The only child when it is a real element (no fragment, no text, no list). */
function singleElement(children: ReactNode): ReactElement<IdProps> | null {
  if (Children.count(children) !== 1 || !isValidElement<IdProps>(children)) return null
  return children.type === Fragment ? null : children
}

export function FormField(props: FormFieldProps) {
  const form = useRecordFormContext()
  if (props.name !== undefined && form !== null) return <BoundFormField {...props} name={props.name} form={form} />
  if (typeof props.children === 'function') {
    throw new Error('FormField with a function as children needs `name` inside a <Form>.')
  }
  return <FormFieldFrame {...props} content={props.children} />
}

/** The label of a field as its place names it: what a `RecordField` registered for its name, else the definition's. */
function placedLabel(form: AnyRecordForm, id: string | null | undefined): string {
  if (id === null || id === undefined) return ''
  return recordFormShared(form).labels.get(id)?.(id) ?? form.fields.find(candidate => candidate.id === id)?.label ?? id
}

function BoundFormField({form, name, children, error, labels, note: givenNote, disabled = false, ...rest}: FormFieldProps & {name: string; form: AnyRecordForm}) {
  const l = useLabels('recordField', defaultLabels, labels)
  const locale = useUiLocale()
  const {field, fieldState} = useController({name, control: form.methods.control})
  const {setFieldValue, commitField, saveMode, isLocked, clearedBy, fields} = form
  const locked = isLocked(name)
  const definition = fields.find(candidate => candidate.id === name)
  // The fields it still waits for, e.g. "Account and Area".
  const waitingFor = locked && definition !== undefined ? lockingDependencies(definition, form.methods.getValues() as Record<string, unknown>) : []
  const dependsOnLabel = new Intl.ListFormat(locale, {type: 'conjunction'}).format(waitingFor.map(id => placedLabel(form, id)))
  const cause = clearedBy(name)
  const causeLabel = placedLabel(form, cause)
  const fieldRef = field.ref
  const ref = useCallback(
    (element: HTMLElement | null) => {
      fieldRef(element)
      const elements = recordFormShared(form).elements
      if (element === null) elements.delete(name)
      else elements.set(name, element)
    },
    [fieldRef, form, name],
  )
  const fieldOnBlur = field.onBlur
  const binding: FormFieldBinding = {
    name,
    value: field.value,
    onChange: value => setFieldValue(name, value),
    onBlur: () => {
      fieldOnBlur()
      if (saveMode === 'field') void commitField(name)
    },
    ref,
    invalid: fieldState.error !== undefined,
    disabled: locked || disabled,
  }
  const content = typeof children === 'function' ? children(binding) : children
  const message = error ?? fieldState.error?.message
  const note = givenNote !== undefined
    ? givenNote
    : locked
    ? fillLabel(l.locked, {field: dependsOnLabel})
    : cause !== null
      ? fillLabel(l.cleared, {field: causeLabel})
      : undefined
  return <FormFieldFrame {...rest} error={message} note={note} content={content} />
}

interface FormFieldFrameProps extends Omit<FormFieldProps, 'children' | 'name' | 'labels' | 'disabled'> {
  content: ReactNode
}

const OPTIONAL_LABELS: Pick<RecordFieldLabels, 'optional'> = {optional: 'optional'}

function FormFieldFrame({label, hint, required, optional = false, error, description, content: children, className, htmlFor, note}: FormFieldFrameProps) {
  const autoId = useId()
  const {optional: optionalLabel} = useLabels('recordField', OPTIONAL_LABELS)
  const child = singleElement(children)
  const childId = child?.props.id
  const id = htmlFor ?? childId ?? autoId
  const labelId = `${autoId}-label`
  const messageId = error || note !== undefined ? `${autoId}-message` : undefined
  // With an explicit `htmlFor` the caller sets the id itself (a nested control).
  const content = child && childId == null && htmlFor == null ? cloneElement(child, {id}) : children
  return (
    <FormFieldContext.Provider value={{id, labelId, messageId}}>
      <div className={cn('min-w-0', className)}>
        {/* The label text is a direct child, so `getByLabelText('Title')` matches its text content. The required
         *  asterisk comes from CSS `::after` (`form-field-required`) and stays out of the accessible name. */}
        <label
          id={labelId}
          htmlFor={id}
          onClick={event => {
            // A control without a labelable element (`div role="combobox"`) gets the focus from the label.
            const target = document.getElementById(id)
            if (target && !target.matches(LABELABLE) && !event.defaultPrevented) target.focus()
          }}
          className={cn('caption text-muted-foreground mb-1.5 block', required && 'form-field-required')}
        >
          {label}
          {optional && !required && (
            <span data-slot="form-field-optional" className="ml-1.5 text-muted-foreground font-normal">
              {optionalLabel}
            </span>
          )}
          {hint && <span className="ml-1.5 text-muted-foreground font-normal">{hint}</span>}
        </label>
        {description && (
          <p className="caption text-muted-foreground mb-1.5 leading-relaxed">{description}</p>
        )}
        {content}
        {error ? (
          <p id={messageId} className="caption text-destructive-text mt-1.5">
            {error}
          </p>
        ) : (
          note !== undefined && (
            <p id={messageId} data-slot="form-field-note" className="caption text-muted-foreground mt-1.5">
              {note}
            </p>
          )
        )}
      </div>
    </FormFieldContext.Provider>
  )
}
