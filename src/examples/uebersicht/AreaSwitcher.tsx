'use client'

// The strip of areas at the top of the overview: one selectable tile per
// area with its mark, its name and what is open in it, and a button that
// adds an area.

import {Button, Stack, TileGrid, toast} from '../../index'
import {AddIcon} from '../../particles/icons'
import {CONTEXT_ICONS} from '../ContextGlyph'
import {CONTEXTS, type ContextId} from '../contexts'

/** What a tile says about its area. */
export interface AreaCount {
  undertakings: number
  openTasks: number
}

export interface AreaSwitcherProps {
  value: ContextId
  onChange: (next: ContextId) => void
  counts: Record<ContextId, AreaCount>
}

export function AreaSwitcher({value, onChange, counts}: AreaSwitcherProps) {
  const options = CONTEXTS.map(context => {
    const Icon = CONTEXT_ICONS[context.value]
    return {
      id: context.value,
      glyph: <Icon aria-hidden className="size-5" />,
      label: context.label,
      description: `${counts[context.value].undertakings} Vorhaben · ${counts[context.value].openTasks} offen`,
    }
  })
  return (
    <Stack gap="sm" align="start">
      <TileGrid cols={4} value={value} options={options} onChange={onChange} className="w-full" />
      <Button variant="outline" size="md" icon={AddIcon} onClick={() => void toast('Hier öffnet das Formular für einen neuen Bereich.')}>
        Bereich
      </Button>
    </Stack>
  )
}
