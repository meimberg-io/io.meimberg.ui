'use client'

// The key figures of a record page (`RecordKpi`): as a strip inside a framed header under the identity line, or as
// tiles above the sections. Both read the same data and are passive: the figures are computed, never edited.

import {Grid} from '../layout/Grid'
import {KpiTile} from '../molecules/KpiTile'
import {PercentBar} from '../particles/PercentBar'
import {cn} from '../lib/cn'
import type {RecordKpi} from '../lib/record'
import type {RecordPageLabels} from '../lib/record-components'
import type {Tone} from '../lib/variants'
import {fillLabel} from './collection/labels'

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

interface RecordKpisProps {
  kpis: readonly RecordKpi[]
  labels: RecordPageLabels
}

const ofText = (kpi: RecordKpi, labels: RecordPageLabels) => (kpi.of === undefined ? undefined : fillLabel(labels.kpiOf, {value: String(kpi.of)}))

/** The figures as one strip: label, value, the whole it is part of and a bar, side by side and wrapping. */
export function RecordKpiStrip({kpis, labels}: RecordKpisProps) {
  return (
    <dl data-slot="kpis" data-variant="strip" className="m-0 flex flex-wrap gap-x-10 gap-y-4">
      {kpis.map(kpi => {
        const tone = kpi.tone ?? 'neutral'
        const of = ofText(kpi, labels)
        return (
          <div key={kpi.label} data-slot="kpi" data-tone={tone} className="flex min-w-28 flex-col gap-1">
            <dt className="eyebrow">{kpi.label}</dt>
            <dd className="m-0 flex flex-col gap-1.5">
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <span data-slot="value" className={cn('text-xl font-semibold leading-none tabular-nums', TONE_TEXT[tone])}>
                  {kpi.value}
                </span>
                {of !== undefined && (
                  <span data-slot="of" className="body-sm text-muted-foreground">
                    {of}
                  </span>
                )}
              </span>
              {kpi.progress !== undefined && <PercentBar data-slot="bar" share={kpi.progress} tone={tone} size="sm" className="w-full max-w-40" />}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

/** The figures as tiles of `KpiTile`, in a grid that shares the row among them. */
export function RecordKpiTiles({kpis, labels}: RecordKpisProps) {
  return (
    <div data-slot="kpis" data-variant="tiles">
      <Grid minItemWidth="9.5rem" fill="auto-fit" gap="md">
        {kpis.map(kpi => (
          <KpiTile key={kpi.label} data-slot="kpi" label={kpi.label} value={kpi.value} sublabel={ofText(kpi, labels)} tone={kpi.tone ?? 'neutral'}>
            {kpi.progress !== undefined && <PercentBar share={kpi.progress} tone={kpi.tone} />}
          </KpiTile>
        ))}
      </Grid>
    </div>
  )
}
