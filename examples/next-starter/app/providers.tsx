'use client'

import type { ReactNode } from 'react'
import { Toaster, UiProviders } from '@meimberg/ui'
import { de } from '@meimberg/ui/i18n/de'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <UiProviders {...de}>
      {children}
      {/* Innerhalb von UiProviders, damit der Toaster dem Theme folgt. */}
      <Toaster />
    </UiProviders>
  )
}
