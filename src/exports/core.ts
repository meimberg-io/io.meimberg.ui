// Owned by area core — utilities, providers, i18n, toast, buttons, icons and
// the shared control vocabulary. Add exports of components in this area here.
export { cn } from '../lib/cn'
export { useIsMobile } from '../hooks/use-mobile'
export * from '../hooks/use-collection'
export * from '../hooks/collection-context'
export * from '../hooks/use-local-storage-views'
export type { Breakpoint, ControlSize, IconComponent, Tone } from '../lib/variants'
export { CONTEXT_TINTS, PRESSURES, dueDaysOf, dueStatusOf } from '../lib/visual-language'
export type { ContextTint, DueOptions, DueStatus, Pressure } from '../lib/visual-language'

// Provider-Contract (Contexts, die @meimberg/ui voraussetzt).
export { UiProviders } from '../providers'
export { ActionConfirmHostProvider, type ActionConfirmLabels } from '../internal/action-confirm/ActionConfirmHostProvider'
export type { UiProvidersProps } from '../providers'
export { UiLinkProvider, useLinkComponent } from '../hooks/link-context'
export type { LinkComponent, UiLinkProviderProps } from '../hooks/link-context'
export { UiCurrentPersonProvider, useCurrentPerson } from '../hooks/current-person-context'
export type { UiCurrentPersonProviderProps } from '../hooks/current-person-context'

// Sprache: Labels, Locale. Deutsches Paket: `@meimberg/ui/i18n/de`.
export { UiI18nProvider, useUiLocale, useDateLocale, useUiTimeZone, useLabels } from '../i18n/context'
export type { UiI18nProviderProps, UiMessagesOverride } from '../i18n/context'
export type { UiMessages } from '../i18n/messages'

// Toast: <Toaster> und toast() (sonner) kuratiert aus dem Root-Barrel. sonner
// ist Peer-Dependency, damit App und DS denselben Toast-Store teilen.
export { Toaster, toast } from '../ui/sonner'

export * from '../atoms/Button'
export * from '../atoms/IconButton'
export * from '../atoms/DragHandle'
export { Icon } from '../particles/Icon'
export type { IconProps, IconSize } from '../particles/Icon'
export * from '../particles/IconByName'
export * from '../particles/Spinner'

export { Text } from '../particles/Text'
export type { TextProps, TextElement, TextVariant, TextTone, TextWeight, TextAlign } from '../particles/Text'
export { Heading } from '../particles/Heading'
export type { HeadingProps, HeadingLevel, HeadingElement, HeadingTone } from '../particles/Heading'
export { Surface } from '../layout/Surface'
export type {
  SurfaceProps,
  SurfaceLevel,
  SurfaceRadius,
  SurfaceElevation,
  SurfacePadding,
} from '../layout/Surface'
export { Stack } from '../layout/Stack'
export type { StackProps, StackDirection, StackGap, StackAlign, StackJustify } from '../layout/Stack'
export { Grid } from '../layout/Grid'
export type { GridProps, GridColumns, GridGap, GridBreakpoint, GridResponsiveColumns } from '../layout/Grid'
export { Logo } from '../particles/Logo'
export type { LogoProps, LogoSize } from '../particles/Logo'

export * from '../lib/format'
export { dayStartInstant, formatDateTimeValue, formatDateValue, formatMonthValue, formatTimeValue, zonedDayOf, zonedInstantOf, zonedTimeOf } from '../lib/datetime'
export * from '../lib/fields'
export * from '../lib/actions'
export * from '../lib/collection'
