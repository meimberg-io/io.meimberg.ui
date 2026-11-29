'use client'

// The link component of the app, set once (`UiProviders linkComponent` or
// `UiLinkProvider`) and read by everything in the library that renders a
// link: navigation, breadcrumbs, the user menu, actions with `href`, row links
// and "open fully". A `linkComponent` prop on a single component wins over it.

import {createContext, useContext, type AnchorHTMLAttributes, type ComponentType, type ReactNode} from 'react'

/** Renders a link to `href`, e.g. `next/link`; it receives every attribute of an anchor. */
export type LinkComponent = ComponentType<AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}>

const PlainLink: LinkComponent = props => <a {...props} />

const LinkContext = createContext<LinkComponent | null>(null)

export interface UiLinkProviderProps {
  linkComponent: LinkComponent
  children: ReactNode
}

/** Sets the link component for everything inside. `UiProviders` sets it through its `linkComponent`. */
export function UiLinkProvider({linkComponent, children}: UiLinkProviderProps) {
  return <LinkContext.Provider value={linkComponent}>{children}</LinkContext.Provider>
}

/**
 * The link component to render with: `override` when given, else the one the providers set, else a plain anchor.
 * `override` may take fewer props than `LinkComponent`, as the link of a navigation does; the provided link takes
 * every attribute of an anchor, so it renders whatever such a component would be given.
 */
export function useLinkComponent(): LinkComponent
export function useLinkComponent<P extends {href: string}>(override: ComponentType<P> | undefined): ComponentType<P>
export function useLinkComponent<P extends {href: string}>(override?: ComponentType<P>): ComponentType<P> {
  const provided = useContext(LinkContext)
  return override ?? ((provided ?? PlainLink) as unknown as ComponentType<P>)
}
