// Page — the skeleton of every top-level route: `PageContainer` >
// `aboveHeader` > `PageHeader` > `banner` > content. Apps compose pages through `Page` or one
// of the page types built on it instead of stacking `PageContainer` and
// `PageHeader` by hand, so the header cannot land outside the container (see
// `pageCompositionPaths` in `@meimberg/ui/eslint`).
//
// `contained={false}` when a layout already provides the container (e.g. a
// settings shell with `SubNavLayout`): no `PageContainer`, same header.
//
// The page is the host of actions with input (R-18): an action with `input`
// anywhere inside it, in the header, a row menu, the bulk bar or a detail,
// opens its small form in one `ActionInputDialog`.

import {isValidElement, type HTMLAttributes, type ReactNode} from 'react'
import {visibleActions, type Action} from '../lib/actions'
import {ActionButton, type ActionLinkComponent} from '../molecules/ActionButton'
import {ActionMenu} from '../molecules/ActionMenu'
import {PageHeader} from '../molecules/PageHeader'
import {ActionInputHostProvider} from '../organisms/ActionInputDialog'
import {PageContainer} from '../particles/PageContainer'

/** Actions shown as buttons beside the primary one; the rest moves into the menu. */
const MAX_SECONDARY_ACTIONS = 2

export interface PageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  title: ReactNode
  /** Line under the title (a string, or JSX with inline counts and highlights). */
  description?: ReactNode
  /** Glyph or avatar before the title block. */
  leading?: ReactNode
  /** Row under the description (badges, meta information). */
  meta?: ReactNode
  /**
   * The actions of the page. As data (`Action[]`): the first is the primary
   * button, up to two more are outline buttons, the rest sits in a menu. As
   * `ReactNode`: rendered as given.
   */
  actions?: Action[] | ReactNode
  /** Renders `href` actions of an `Action[]`; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  /**
   * A zone above the page header, e.g. a switcher of the context the page shows. It belongs to the page, not to the
   * header: it stays when the header is framed.
   */
  aboveHeader?: ReactNode
  /** Frames the page header as a panel, as a card around title, description, meta and actions. Default false. */
  framedHeader?: boolean
  /** A state of the page, e.g. an `InfoBanner`; sits directly under the header (R-23). */
  banner?: ReactNode
  /** Default `true`: wraps the page in a `PageContainer`. `false` when a layout provides the container. */
  contained?: boolean
  children?: ReactNode
}

function isActionList(actions: Action[] | ReactNode): actions is Action[] {
  return (
    Array.isArray(actions) &&
    actions.every(
      entry =>
        typeof entry === 'object' &&
        entry !== null &&
        !isValidElement(entry) &&
        typeof (entry as Action).id === 'string' &&
        typeof (entry as Action).label === 'string',
    )
  )
}

function HeaderActions({actions, linkComponent}: {actions: Action[]; linkComponent?: ActionLinkComponent}) {
  const [primary, ...others] = visibleActions(actions)
  if (primary === undefined) return null
  const secondary = others.slice(0, MAX_SECONDARY_ACTIONS)
  const overflow = others.slice(MAX_SECONDARY_ACTIONS)
  return (
    <>
      {secondary.map(action => (
        <ActionButton key={action.id} action={action} variant="outline" linkComponent={linkComponent} />
      ))}
      <ActionMenu actions={overflow} size="md" linkComponent={linkComponent} />
      <ActionButton action={primary} variant="solid" linkComponent={linkComponent} />
    </>
  )
}

export function Page({
  title,
  description,
  leading,
  meta,
  actions,
  linkComponent,
  aboveHeader,
  framedHeader = false,
  banner,
  contained = true,
  children,
  ...rest
}: PageProps) {
  const headerActions = isActionList(actions)
    ? visibleActions(actions).length > 0
      ? <HeaderActions actions={actions} linkComponent={linkComponent} />
      : undefined
    : actions
  const body = (
    <>
      {aboveHeader != null && aboveHeader !== false && (
        <div data-slot="above-header" className="mb-4 empty:hidden">
          {aboveHeader}
        </div>
      )}
      <PageHeader title={title} description={description} leading={leading} meta={meta} framed={framedHeader}>
        {headerActions}
      </PageHeader>
      {banner != null && banner !== false && (
        <div data-slot="banner" className="mb-6 empty:hidden">
          {banner}
        </div>
      )}
      {children}
    </>
  )
  return (
    <ActionInputHostProvider>
      {contained
        ? <PageContainer data-slot="page" {...rest}>{body}</PageContainer>
        : <div data-slot="page" {...rest}>{body}</div>}
    </ActionInputHostProvider>
  )
}
