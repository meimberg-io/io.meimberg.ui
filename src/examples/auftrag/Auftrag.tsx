'use client'

// Auftrag — the record page (ST-03) of one order, saving explicitly: back to
// the order list and paging through it, the header with number, title and
// status, the key figures of the stored order as tiles, the customer and the
// contract as sections beside the order data in the property column, the
// positions below them over the whole width as editable, numbered and movable
// child rows with their sum, and the history.
//
// The page holds nothing about the form: values, validation, errors, the save
// bar, Cmd+S and the question before leaving are the form's. It defines the
// fields, the sections, the actions and what the server answers.

import {RecordPage, RecordRows, recordPaging, useRecordForm, useUiLocale, type FieldEntry, type RecordSection} from '../../index'
import {ExampleFrame} from '../frame'
import {announceSaved, orderActions} from './actions'
import {HOURLY_RATE, NOW, listIds, order, orderHistory} from './data'
import {orderRecordFields, positionFields, type OrderPosition, type OrderRecord} from './fields'
import {orderKpis} from './order-kpis'
import {orderSchema, type OrderOutput, type OrderValues} from './schema'
import {saveOrder} from './server'

const now = () => NOW

const newPosition = (): OrderPosition => ({title: '', unit: 'hours', quantity: 1, price: HOURLY_RATE})

const POSITIONS = (
  <RecordRows<OrderPosition>
    name="positions"
    fields={positionFields}
    createRow={newPosition}
    rowLabel={(position, index) => position.title.trim() || `Position ${index + 1}`}
    aria-label="Positionen"
    numbered
    reorderable
    labels={{
      rowCount: '{count} Positionen',
      rowCountOne: '{count} Position',
      add: 'Position hinzufügen',
      delete: 'Position löschen',
      empty: 'Noch keine Positionen',
      deleteTitle: 'Position löschen?',
      deleteDescription: 'Die Position wird aus dem Auftrag entfernt, sobald er gespeichert ist.',
    }}
  />
)

// The positions stand below the main area and the property column, so the wide table keeps every column.
const SECTIONS: RecordSection[] = [
  {id: 'customer', title: 'Kunde', width: 'half', fields: ['customer', 'project', 'contact', 'customerOrderNumber']},
  {id: 'contract', title: 'Vertrag', width: 'half', fields: ['contract', 'billingCycle', 'proof', 'paymentTerms', 'target', 'contracts']},
  {id: 'positions', title: 'Positionen', description: 'Die Summe der Positionen ist der Auftragswert.', placement: 'below', content: POSITIONS},
  {id: 'history', title: 'Verlauf', placement: 'below', history: {entries: orderHistory, timeZone: 'Europe/Berlin', now}},
]

const PROPERTIES: FieldEntry[] = ['type', 'owner', 'orderedOn', 'start', {field: 'end', actions: ['clear']}]

export interface AuftragProps {
  /** The order as stored. Default: the order AU-2609 of the order list. */
  record?: OrderRecord
}

/** The page in the frame of the application. The frame provides language and tooltips, so the page reads them like a page of an app does. */
export function Auftrag({record = order}: AuftragProps) {
  return (
    <ExampleFrame currentPath="/auftraege" crumbs={[{label: 'Aufträge', href: '/auftraege'}, {label: record.id}]}>
      <AuftragPage record={record} />
    </ExampleFrame>
  )
}

function AuftragPage({record}: {record: OrderRecord}) {
  const form = useRecordForm<OrderRecord, OrderValues, OrderOutput>({
    fields: orderRecordFields,
    record,
    recordKey: record.id,
    // The positions have no field definition of their own; the form takes them from the record by their name.
    defaultValues: {positions: []},
    schema: orderSchema,
    save: {
      mode: 'explicit',
      submit: async values => {
        const result = await saveOrder(record, values)
        if (result?.ok) announceSaved(record)
        return result
      },
    },
  })
  const stored = form.record ?? record
  const locale = useUiLocale()

  return (
    <RecordPage
      form={form}
      identifier={stored.id}
      title={stored.title}
      titleField="title"
      // The status reads as a chip of the record's head row; it changes through the actions.
      status={[{kind: 'field', name: 'status', readOnly: true}]}
      actions={orderActions(stored)}
      back={{label: 'Aufträge', href: '/auftraege'}}
      paging={recordPaging(listIds, stored.id, {href: id => `/auftraege/${id}`})}
      kpis={orderKpis(stored, locale)}
      sections={SECTIONS}
      properties={{title: 'Auftragsdaten', fields: PROPERTIES}}
    />
  )
}
