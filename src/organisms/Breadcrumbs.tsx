'use client'

// Renders an already RESOLVED list of crumbs.
//
// Deliberately dumb: resolving path segments to labels (vocabulary, IDs,
// resource titles) belongs to the consumer and happens BEFORE this component.
// Only presentation here (root + separators + links + current page) via the
// shadcn breadcrumb primitives. Links render through the link component of
// `UiProviders` or the `linkComponent` slot (default `<a>`).
//
// Below `md` the trail is one line: a back link to the parent (the nearest
// linked entry before the current page) and the current page. It is the same
// list; the other entries are hidden there, so nothing renders twice.

import {Fragment, type ComponentType, type ReactNode} from 'react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../ui/breadcrumb'
import {ChevronLeft} from '../particles/icons'
import {useLabels} from '../i18n/context'
import {useLinkComponent} from '../hooks/link-context'
import {cn} from '../lib/cn'

export interface BreadcrumbEntry {
  label: ReactNode
  /** Without href → not linked (usually the current page). */
  href?: string
}

export type BreadcrumbLinkComponent = ComponentType<{
  href: string
  className?: string
  children: ReactNode
}>

export interface BreadcrumbsLabels {
  /** aria-label of the nav landmark. */
  navigation: string
}

const defaultLabels: BreadcrumbsLabels = {
  navigation: 'Breadcrumb',
}

export interface BreadcrumbsProps {
  /** Resolved crumbs; the last entry is rendered as the current page. */
  items: BreadcrumbEntry[]
  /** Optional root entry on the far left (e.g. product name → `/`). */
  rootLabel?: ReactNode
  rootHref?: string
  /** Link renderer, e.g. `next/link`. Default: the link component of `UiProviders`, else `<a>`. */
  linkComponent?: BreadcrumbLinkComponent
  className?: string
  labels?: Partial<BreadcrumbsLabels>
}

const LINK_CLS = 'text-muted-foreground hover:text-foreground'
/** Hides an entry in the narrow form. */
const WIDE_ONLY = 'max-md:hidden'
/** Lets a label shrink with an ellipsis in the narrow form, where the list is one line. */
const NARROW_TRUNCATE = 'max-md:min-w-0 max-md:truncate'
const ROOT = -1

export function Breadcrumbs(props: BreadcrumbsProps) {
  const linkComponent = useLinkComponent(props.linkComponent)
  return <BreadcrumbsView {...props} linkComponent={linkComponent} />
}

function BreadcrumbsView({
  items,
  rootLabel,
  rootHref = '/',
  linkComponent: Link,
  className,
  labels,
}: BreadcrumbsProps & {linkComponent: BreadcrumbLinkComponent}) {
  const l = useLabels('breadcrumbs', defaultLabels, labels)
  const last = items.length - 1
  // The entry the narrow form links back to: the nearest linked one before the current page.
  let parent: number | null = null
  for (let i = last - 1; i >= 0 && parent === null; i--) {
    if (items[i].href) parent = i
  }
  if (parent === null && rootLabel != null && items.length > 0) parent = ROOT
  const back = <ChevronLeft aria-hidden data-slot="back" className="size-3.5 shrink-0 md:hidden" />

  return (
    <Breadcrumb className={cn('min-w-0', className)} aria-label={l.navigation}>
      <BreadcrumbList className="max-md:flex-nowrap">
        {rootLabel != null ? (
          <BreadcrumbItem className={cn(parent === ROOT ? 'max-md:min-w-0' : items.length > 0 && WIDE_ONLY)}>
            <BreadcrumbLink asChild className={cn(LINK_CLS, parent === ROOT && 'inline-flex items-center gap-1 max-md:min-w-0')}>
              <Link href={rootHref}>
                {parent === ROOT ? back : null}
                {parent === ROOT ? <span className={NARROW_TRUNCATE}>{rootLabel}</span> : rootLabel}
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
        ) : null}
        {items.map((c, i) => {
          const isLast = i === last
          const isParent = i === parent
          const shownNarrow = isLast || isParent
          return (
            <Fragment key={i}>
              {(rootLabel != null || i > 0) && (
                // In the narrow form only the separator between the back link and the current page stays.
                <BreadcrumbSeparator className={cn(!(isLast && parent !== null) && WIDE_ONLY)} />
              )}
              <BreadcrumbItem className={cn(shownNarrow ? 'max-md:min-w-0' : WIDE_ONLY)}>
                {isLast || !c.href ? (
                  <BreadcrumbPage className={cn(isLast && NARROW_TRUNCATE)}>{c.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild className={cn(LINK_CLS, isParent && 'inline-flex items-center gap-1 max-md:min-w-0')}>
                    <Link href={c.href}>
                      {isParent ? back : null}
                      {isParent ? <span className={NARROW_TRUNCATE}>{c.label}</span> : c.label}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
