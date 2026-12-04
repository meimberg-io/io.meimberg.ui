'use client'

// The provider contract of @meimberg/ui.
//
// Some primitives need React contexts:
//   • Theme (next-themes): ThemeToggle reads and sets the theme; dark mode
//     hangs on the class `.dark`.
//   • Tooltip (Radix TooltipProvider): Select.IconTrigger and others render tooltips.
//   • Language (UiI18nProvider): labels, number and date format.
//   • Link (UiLinkProvider): the app's link component for navigation,
//     breadcrumbs, the user menu, actions and rows.
//   • Current person (UiCurrentPersonProvider): who uses the app, for the
//     field action `me`.
//
// `UiProviders` bundles exactly these contexts, so an app mounts the package
// with one wrapper. The app puts the <Toaster> inside UiProviders, else it
// does not follow the theme.

import type {ReactNode} from 'react'
import type {Locale} from 'date-fns'
import {ThemeProvider} from 'next-themes'
import {TooltipProvider} from './ui/tooltip'
import {UiI18nProvider, type UiMessagesOverride} from './i18n/context'
import {UiLinkProvider, type LinkComponent} from './hooks/link-context'
import {UiCurrentPersonProvider} from './hooks/current-person-context'
import type {FieldReference} from './lib/fields'
import {ActionConfirmHostProvider} from './internal/action-confirm/ActionConfirmHostProvider'

type ThemeConfig = {
  defaultTheme?: 'light' | 'dark' | 'system'
  enableSystem?: boolean
  disableTransitionOnChange?: boolean
}

export interface UiProvidersProps {
  children: ReactNode
  /** next-themes-Konfiguration. Default: `system` / enableSystem / disableTransitionOnChange. */
  theme?: ThemeConfig
  /** Radix-Tooltip `delayDuration` in ms. Default 300. */
  tooltipDelayDuration?: number
  /** BCP-47-Locale für Zahlen und Daten. Default `en-US`. */
  locale?: string
  /** date-fns-Locale für Kalender und Datumsmuster. Default `enUS`. */
  dateLocale?: Locale
  /** The user's time zone (IANA), for `datetime` fields; see `UiI18nProvider`. Default: the runtime's. */
  timeZone?: string
  /** App-weite Label-Overrides, z. B. `de.messages` aus `@meimberg/ui/i18n/de`. */
  messages?: UiMessagesOverride
  /**
   * The app's link component, e.g. `next/link`, for navigation, breadcrumbs, the user menu, actions with `href`, row
   * links and "open fully". A `linkComponent` on a single component wins. Default: a plain anchor.
   */
  linkComponent?: LinkComponent
  /** The person who uses the app: what the field action `me` sets on a `person` field. Without it `me` is not offered. */
  currentPerson?: FieldReference
}

const DEFAULT_THEME: ThemeConfig = {
  defaultTheme: 'system',
  enableSystem: true,
  disableTransitionOnChange: true,
}

/**
 * Minimaler Context-Wrapper, den @meimberg/ui voraussetzt. Die App mountet
 * `<UiProviders>` einmal am Root. Deutsch: `<UiProviders {...de}>` mit
 * `import {de} from '@meimberg/ui/i18n/de'`.
 */
export function UiProviders({
  children,
  theme,
  tooltipDelayDuration = 300,
  locale,
  dateLocale,
  timeZone,
  messages,
  linkComponent,
  currentPerson,
}: UiProvidersProps) {
  const tooltips = (
    <TooltipProvider delayDuration={tooltipDelayDuration}>
      <ActionConfirmHostProvider>{children}</ActionConfirmHostProvider>
    </TooltipProvider>
  )
  const content = currentPerson === undefined ? tooltips : <UiCurrentPersonProvider currentPerson={currentPerson}>{tooltips}</UiCurrentPersonProvider>
  return (
    <ThemeProvider attribute="class" {...DEFAULT_THEME} {...theme}>
      <UiI18nProvider locale={locale} dateLocale={dateLocale} timeZone={timeZone} messages={messages}>
        {linkComponent === undefined ? content : <UiLinkProvider linkComponent={linkComponent}>{content}</UiLinkProvider>}
      </UiI18nProvider>
    </ThemeProvider>
  )
}
