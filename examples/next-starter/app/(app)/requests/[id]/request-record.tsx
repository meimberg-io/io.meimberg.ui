'use client'

// The client half of the record page. The form saves field by field: a field
// saves when the user is done with it, through the server action
// `saveRequestField`. What the action answers stands at the field, an error
// from the schema as well as one only the server finds, such as a person
// assigned to a team they do not work in. The history and the record come
// from the server again after each save, because the action revalidates the
// page.

import { useMemo } from 'react'
import Link from 'next/link'
import { RecordPage, useRecordForm, type RecordBack, type RecordHistoryEntry, type RecordPaging, type RecordSection } from '@meimberg/ui'
import { saveRequestField } from '../actions'
import { TIME_ZONE, requestFields, requestSchema, type ServiceRequest } from '../requests'

interface RequestRecordProps {
  id: string
  /** `null` when the store holds no request with this id. */
  request: ServiceRequest | null
  history: RecordHistoryEntry[]
  /** The moment the server rendered the page; the history reads its relative times from it on both sides. */
  renderedAt: string
  paging: RecordPaging | null
  back: RecordBack
}

// The title is edited in the header (`titleField`), so the sections leave it out.
const details: RecordSection = {
  id: 'details',
  title: 'Details',
  fields: [{ field: 'due', actions: ['now', 'clear'] }, 'estimate', 'cost'],
  columns: 2,
}

export function RequestRecord({ id, request, history, renderedAt, paging, back }: RequestRecordProps) {
  const form = useRecordForm({
    fields: requestFields,
    record: request ?? undefined,
    recordKey: id,
    schema: requestSchema,
    save: { mode: 'field', saveField: ({ name, value }) => saveRequestField(id, name, value) },
  })
  const now = useMemo(() => {
    const moment = new Date(renderedAt)
    return () => moment
  }, [renderedAt])
  const sections = useMemo<RecordSection[]>(
    () => [details, { id: 'history', area: 'log', title: 'Verlauf', history: { entries: history, timeZone: TIME_ZONE, now } }],
    [history, now],
  )

  return (
    <RecordPage
      form={form}
      linkComponent={Link}
      identifier={id}
      title={request?.title ?? ''}
      titleField="title"
      paging={paging}
      back={back}
      notFound={request === null}
      sections={sections}
      properties={{ fields: ['status', 'priority', 'team', 'owner'] }}
    />
  )
}
