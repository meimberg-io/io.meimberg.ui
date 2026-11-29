'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { Toaster, UiProviders } from '@meimberg/ui'
import { de } from '@meimberg/ui/i18n/de'

export function Providers({ children }: { children: ReactNode }) {
  return (
    // `next/link` once for navigation, breadcrumbs, the user menu, actions and row links.
    <UiProviders {...de} linkComponent={Link}>
      {children}
      {/* Innerhalb von UiProviders, damit der Toaster dem Theme folgt. */}
      <Toaster />
    </UiProviders>
  )
}
