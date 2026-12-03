// The key figures of an order as data for the record page: hours planned, booked and left, the order value and the
// utilisation. Each takes its label, format and tone from the figure's field definition, so it reads as the column
// of the order list reads. The figures are those of the stored order and change when it is saved.

import {formatFieldText, getFieldTone, getFieldValue, type FieldDefinition, type RecordKpi} from '../../index'
import {orderFigureFields, type OrderRecord} from './fields'

const figure = (id: string): FieldDefinition<OrderRecord> => orderFigureFields.find(field => field.id === id)!

const IDS = ['hoursPlanned', 'hoursBooked', 'hoursLeft', 'value', 'utilisation'] as const

export function orderKpis(order: OrderRecord, locale: string): RecordKpi[] {
  const text = (id: string) => formatFieldText(figure(id), getFieldValue(figure(id), order), {locale})
  return IDS.map(id => {
    const field = figure(id)
    const raw = getFieldValue(field, order)
    return {
      label: field.label,
      value: text(id),
      of: id === 'hoursPlanned' ? `${text('hoursSold')} verkauft` : undefined,
      progress: id === 'utilisation' && typeof raw === 'number' ? ((field.type === 'percent' && field.basis === 'percent') ? raw / 100 : raw) : undefined,
      tone: getFieldTone(field, raw, order),
    }
  })
}
