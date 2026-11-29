'use client'

// How the keyboard navigates: a hidden link through the app's link component,
// clicked once it points at the target. A shortcut or a palette entry with
// `href` thereby goes the way a click on a link goes, with the app's router
// and its leave guards.

import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {useLinkComponent, type LinkComponent} from '../../hooks/link-context'
import {registerNavigator} from './registry'

export function LinkNavigator() {
  const link = useLinkComponent()
  const [target, setTarget] = useState<{href: string; count: number} | null>(null)
  useEffect(() => registerNavigator(href => setTarget(previous => ({href, count: (previous?.count ?? 0) + 1}))), [])
  return target === null ? null : <TargetLink key={target.count} link={link} href={target.href} />
}

/** The link to one target, clicked as soon as it is in the document. */
function TargetLink({link: Link, href}: {link: LinkComponent; href: string}) {
  const host = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    host.current?.querySelector('a')?.click()
  }, [])
  return (
    <span ref={host} hidden data-slot="link-navigator">
      <Link href={href} tabIndex={-1} aria-hidden>
        {href}
      </Link>
    </span>
  )
}
