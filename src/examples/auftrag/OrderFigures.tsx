'use client'

// The key figures of an order as tiles above its sections: hours planned,
// booked and left, the order value and the utilisation. Each tile takes its
// label, format and tone from the figure's field definition, so it reads as
// the column of the order list reads; a tone shows as the bar at its edge.
// The figures are those of the stored order and change when it is saved.

import {Grid, KpiTile, formatFieldText, getFieldTone, getFieldValue, useUiLocale, type FieldDefinition, type IconComponent} from '../../index'
import {Euro, Gauge, Hourglass, ListChecks, Timer} from '../../particles/icons'
import {orderFigureFields, type OrderRecord} from './fields'

const figure = (id: string): FieldDefinition<OrderRecord> => orderFigureFields.find(field => field.id === id)!

const TILES: {id: string; icon: IconComponent; note?: (text: (id: string) => string) => string}[] = [
  {id: 'hoursPlanned', icon: ListChecks, note: text => `von ${text('hoursSold')} verkauft`},
  {id: 'hoursBooked', icon: Timer},
  {id: 'hoursLeft', icon: Hourglass},
  {id: 'value', icon: Euro, note: text => `${text('delivered')} geleistet`},
  {id: 'utilisation', icon: Gauge},
]

export function OrderFigures({order}: {order: OrderRecord}) {
  const locale = useUiLocale()
  const text = (id: string) => formatFieldText(figure(id), getFieldValue(figure(id), order), {locale})
  return (
    <Grid minItemWidth="9.5rem" fill="auto-fit" gap="md" data-slot="order-figures">
      {TILES.map(tile => {
        const field = figure(tile.id)
        return (
          <KpiTile
            key={tile.id}
            data-figure={tile.id}
            field={field}
            row={order}
            title={field.description}
            icon={tile.icon}
            sublabel={tile.note?.(text)}
            accentBar={getFieldTone(field, getFieldValue(field, order), order) !== undefined}
          />
        )
      })}
    </Grid>
  )
}
