'use client'

// The form "Anfrage anlegen". It saves explicitly: the footer, Cmd+S or Ctrl+S
// send the whole request to the server action `createRequest`, which checks it
// again, answers with the errors per field when it is not valid, and otherwise
// redirects to the record page of the new request. Cancel and every link ask
// first while the form holds input.

import Link from 'next/link'
import { FormPage, formValuesOf, useRecordForm, type FormPageSection } from '@meimberg/ui'
import { createRequest } from '../actions'
import { requestFields, requestSchema, type RequestValues } from '../requests'

const sections: FormPageSection[] = [
  {
    id: 'request',
    title: 'Anfrage',
    fields: [{ field: 'title', required: true, placeholder: 'Was ist zu tun, und wo?' }, 'priority', { field: 'due', required: true, actions: ['now'] }],
  },
  {
    id: 'assignment',
    title: 'Zuständigkeit',
    description: 'Die zuständige Person muss im gewählten Team arbeiten; das prüft der Server.',
    fields: [{ field: 'team', required: true, placeholder: 'Team wählen…' }, 'owner'],
    columns: 2,
  },
  {
    id: 'effort',
    title: 'Aufwand und Kosten',
    fields: [{ field: 'estimate', required: true }, { field: 'cost', required: true }],
    columns: 2,
  },
]

const defaultValues: Partial<RequestValues> = { ...formValuesOf(requestFields, undefined), status: 'new', priority: 'normal' }

export default function NewRequestPage() {
  const form = useRecordForm({
    fields: requestFields,
    defaultValues,
    schema: requestSchema,
    save: { mode: 'explicit', submit: values => createRequest(values) },
  })

  return (
    <FormPage
      title="Anfrage anlegen"
      description="Die Anfrage wird beim Speichern im Speicher des Starters angelegt und öffnet sich danach."
      linkComponent={Link}
      form={form}
      sections={sections}
      submitLabel="Anfrage anlegen"
      cancel={{ href: '/requests' }}
    />
  )
}
