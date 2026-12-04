// The classification of a record in the secondary area of its card: its keywords and the fields of a section's `footer`.
// The keywords of a record in the secondary area of its card. A section card whose fields include a field with
// `input: 'tags'` shows that field's tags at the foot of the card (E-12): the field's label muted at the left, the tags,
// and for an editable field the dashed place that adds one, in the form of a tag. The field then stands no more as a row among the others.
//
// A field with its own place that a row cannot give up stays where it is: one that is `collapsed` or has a `span`
// beyond one column is left in the section's rows.

import type {ReactNode} from 'react'
import {useWatch} from 'react-hook-form'
import {useRecordFormContext} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {fieldPlacementOf, isFieldVisible, type FieldPlacement} from '../lib/form'
import {isSeparator, type RecordSectionEntry} from '../lib/record'
import type {FieldDefinition} from '../lib/fields'
import {DEFAULT_RECORD_FIELD_LABELS, RecordField} from '../molecules/RecordField'
import {CardSecondary} from '../ui/card'
import {TagsAreaContext} from './tags-area'
import {multiSelectInputOf} from './multi-select-input'

/** Whether a field is a field of keywords. */
export function isTagField<Row>(field: FieldDefinition<Row> | undefined): boolean {
  return field !== undefined && field.type === 'multiSelect' && multiSelectInputOf(field) === 'tags'
}

export interface TagSplit {
  /** The entries that stay among the section's rows, separators included. */
  rows: readonly RecordSectionEntry[]
  /** The placements of the fields that stand in the secondary area. */
  tags: readonly FieldPlacement[]
}

/** Splits the entries of a section into those that stay rows and the tag fields. */
export function splitTagEntries<Row>(fields: readonly FieldDefinition<Row>[], entries: readonly RecordSectionEntry[]): TagSplit {
  const rows: RecordSectionEntry[] = []
  const tags: FieldPlacement[] = []
  for (const entry of entries) {
    if (isSeparator(entry)) {
      rows.push(entry)
      continue
    }
    const placement = fieldPlacementOf(entry)
    const field = fields.find(candidate => candidate.id === placement.field)
    if (isTagField(field) && placement.collapsed === undefined && (placement.span === undefined || placement.span === 1)) tags.push(placement)
    else rows.push(entry)
  }
  return {rows, tags}
}

/**
 * The secondary area holding the tag fields and the fields of a footer, each as its label and a chip in one row; closed
 * when none of them stands. A field whose `visibleWhen` does not hold
 * renders nothing, so it leaves nothing but its label behind.
 */
export function RecordTagsArea<Row>({fields, tags}: {fields: readonly FieldDefinition<Row>[]; tags: readonly FieldPlacement[]}): ReactNode {
  const form = useRecordFormContext()
  const l = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS)
  const values = useWatch({control: form?.methods.control, disabled: form === null}) as Record<string, unknown> | undefined
  const current = values ?? (form === null ? {} : (form.methods.getValues() as Record<string, unknown>))
  const standing = tags.filter(({field: id}) => {
    const field = fields.find(candidate => candidate.id === id)
    return field === undefined || isFieldVisible(field, current)
  })
  if (standing.length === 0) return null
  return (
    <CardSecondary open>
      <TagsAreaContext.Provider value>
        {standing.map(({field: id, ...placement}) => {
          const field = fields.find(candidate => candidate.id === id)
          return (
            <div key={id} data-slot="record-tags-field" data-field={id} className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span aria-hidden className="caption shrink-0 text-muted-foreground">
                {field?.label}
              </span>
              {/* The label stands beside the chip, so an empty chip asks for a value instead of repeating it. */}
              <RecordField name={id} {...placement} placeholder={placement.placeholder ?? (field?.type === 'boolean' ? undefined : isTagField(field) ? l.addValue : l.choose)} appearance="chip" />
            </div>
          )
        })}
      </TagsAreaContext.Provider>
    </CardSecondary>
  )
}
