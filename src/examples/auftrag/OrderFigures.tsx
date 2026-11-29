'use client'

// The key figures of an order as tiles above its sections: hours planned,
// booked and left, the order value and the utilisation. Each tile takes its
// label, format and tone from the figure's field definition, so it reads as
// the column of the order list reads; a tone shows as the bar at its edge.
// The figures are those of the stored order and change when it is saved.

import {Grid, KpiTile, Text, formatCurrency, formatDuration, formatPercent, getFieldTone, getFieldValue, useUiLocale, type FieldDefinition, type IconComponent} from '../../index'
import {Euro, Gauge, Hourglass, ListChecks, Timer} from '../../particles/icons'
import {orderFigureFields, type OrderRecord} from './fields'

const figure = (id: string): FieldDefinition<OrderRecord> => orderFigureFields.find(field => field.id === id)!

function figureText(field: FieldDefinition<OrderRecord>, value: unknown, locale: string): string {
  const number = typeof value === 'number' ? value : null
  switch (field.type) {
    case 'duration':
      return formatDuration(number, {locale})
    case 'currency':
      return formatCurrency(number, {locale, currency: field.currency, decimals: field.decimals})
    case 'percent':
      return formatPercent(number, {locale, decimals: field.decimals})
    default:
      return String(value ?? '')
  }
}

const TILES: {id: string; icon: IconComponent; note?: (text: (id: string) => string) => string}[] = [
  {id: 'hoursPlanned', icon: ListChecks, note: text => `von ${text('hoursSold')} verkauft`},
  {id: 'hoursBooked', icon: Timer},
  {id: 'hoursLeft', icon: Hourglass},
  {id: 'value', icon: Euro, note: text => `${text('delivered')} geleistet`},
  {id: 'utilisation', icon: Gauge},
]

export function OrderFigures({order}: {order: OrderRecord}) {
  const locale = useUiLocale()
  const text = (id: string) => figureText(figure(id), getFieldValue(figure(id), order), locale)
  return (
    <Grid minItemWidth="9.5rem" gap="md" data-slot="order-figures">
      {TILES.map(tile => {
        const field = figure(tile.id)
        const tone = getFieldTone(field, getFieldValue(field, order), order)
        return (
          <KpiTile
            key={tile.id}
            data-figure={tile.id}
            label={field.label}
            title={field.description}
            value={text(tile.id)}
            icon={tile.icon}
            tone={tone}
            accentBar={tone !== undefined}
          >
            {tile.note && <Text variant="caption" tone="neutral">{tile.note(text)}</Text>}
          </KpiTile>
        )
      })}
    </Grid>
  )
}
