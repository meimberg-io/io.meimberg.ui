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
//
// Header actions as data are the page's commands in the command palette and
// run on their `shortcut`; the action with `create` takes `C`.

import type {HTMLAttributes, ReactNode} from 'react'
import type {Action} from '../lib/actions'
import type {ActionLinkComponent} from '../atoms/ActionButton'
import type {MetaRowProps} from '../organisms/MetaRow'
import {PageHeader} from '../organisms/PageHeader'
import {ActionInputHostProvider} from '../organisms/ActionInputDialog'
import {PageContainer} from '../layout/PageContainer'

export interface PageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  title: ReactNode
  /** The field of the surrounding `Form` the title is, edited in place (`PageHeader titleField`); `title` shows while it is empty and cannot be edited. */
  titleField?: string
  /** Line under the title (a string, or JSX with inline counts and highlights). */
  description?: ReactNode
  /** Glyph or avatar before the title block. Passive: no controls. */
  leading?: ReactNode
  /** A line above the title that places the page (`PageHeader eyebrow`). */
  eyebrow?: ReactNode
  /** A decorative picture at the end of the header over its full height (`PageHeader visual`). */
  visual?: ReactNode
  /** A control on the line of the title, before it (`PageHeader titleLeading`), e.g. the circle that ticks a record off. */
  titleLeading?: ReactNode
  /** The row under the description as entries of a `MetaRow` (`PageHeader meta`); an action goes into `actions`. */
  meta?: MetaRowProps['items']
  /**
   * The actions of the page: the first is the primary button, up to two more
   * are outline buttons, the rest sits in a menu; they run on their
   * `shortcut`, the one with `create` on `C`, and the command palette offers
   * them.
   */
  actions?: Action[]
  /** Renders `href` actions; default the link component of `UiProviders`, else a plain anchor. */
  linkComponent?: ActionLinkComponent
  /**
   * A zone above the page header, e.g. a switcher of the context the page shows. It belongs to the page, not to the
   * header: it stays when the header is framed.
   */
  aboveHeader?: ReactNode
  /** Frames the page header as a panel, as a card around title, description, meta and actions. Default false. */
  framedHeader?: boolean
  /** A band inside the framed header under the identity line (`PageHeader strip`), e.g. key figures; needs `framedHeader`. */
  headerStrip?: ReactNode
  /** A state of the page, e.g. an `InfoBanner`; sits directly under the header (R-23). */
  banner?: ReactNode
  /** Default `true`: wraps the page in a `PageContainer`. `false` when a layout provides the container. */
  contained?: boolean
  children?: ReactNode
}

export function Page({
  title,
  titleField,
  titleLeading,
  description,
  leading,
  eyebrow,
  visual,
  meta,
  actions,
  linkComponent,
  aboveHeader,
  framedHeader = false,
  headerStrip,
  banner,
  contained = true,
  children,
  ...rest
}: PageProps) {
  const body = (
    <>
      {aboveHeader != null && aboveHeader !== false && (
        <div data-slot="above-header" className="mb-4 empty:hidden">
          {aboveHeader}
        </div>
      )}
      <PageHeader
        title={title}
        titleField={titleField}
        titleLeading={titleLeading}
        description={description}
        leading={leading}
        eyebrow={eyebrow}
        visual={visual}
        meta={meta}
        actions={actions}
        linkComponent={linkComponent}
        framed={framedHeader}
        strip={headerStrip}
      />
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
