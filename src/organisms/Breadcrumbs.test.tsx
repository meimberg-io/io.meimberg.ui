import {describe, expect, it} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {breadcrumbs as breadcrumbsDe} from '../i18n/de/breadcrumbs'
import {Breadcrumbs} from './Breadcrumbs'

describe('Breadcrumbs', () => {
  it('renders root link, intermediate links and the current page', () => {
    renderWithUi(
      <Breadcrumbs rootLabel="Home" items={[{label: 'Settings', href: '/settings'}, {label: 'Team'}]} />,
    )
    expect(screen.getByRole('navigation', {name: 'Breadcrumb'})).toBeInTheDocument()
    expect(screen.getByRole('link', {name: 'Home'})).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', {name: 'Settings'})).toHaveAttribute('href', '/settings')
    expect(screen.getByText('Team')).toHaveAttribute('aria-current', 'page')
  })

  it('overrides the nav label via the labels prop', () => {
    renderWithUi(<Breadcrumbs items={[{label: 'Projects'}]} labels={{navigation: 'You are here'}} />)
    expect(screen.getByRole('navigation', {name: 'You are here'})).toBeInTheDocument()
  })

  it('renders links through the linkComponent slot (root + intermediate, not the current page)', () => {
    const {container} = renderWithUi(
      <Breadcrumbs
        rootLabel="Home"
        rootHref="/start"
        items={[{label: 'Settings', href: '/settings'}, {label: 'Team', href: '/settings/team'}]}
        linkComponent={({href, children, className}) => (
          <a href={href} className={className} data-router-link>
            {children}
          </a>
        )}
      />,
    )
    // BreadcrumbPage is a span[role=link][aria-disabled] — real links are <a>.
    const links = Array.from(container.querySelectorAll('a'))
    expect(links.map(a => a.getAttribute('href'))).toEqual(['/start', '/settings'])
    links.forEach(a => {
      expect(a).toHaveAttribute('data-router-link')
      expect(a.className).toContain('text-muted-foreground')
    })
    // last entry is the current page even with href
    expect(screen.getByText('Team')).toHaveAttribute('aria-current', 'page')
  })

  it('renders entries without href as plain text and omits the root without rootLabel', () => {
    const {container} = renderWithUi(<Breadcrumbs items={[{label: 'Projects'}, {label: 'Alpha'}]} />)
    expect(container.querySelectorAll('a')).toHaveLength(0)
    expect(screen.getByText('Alpha')).toHaveAttribute('aria-current', 'page')
  })

  it('renders only list items as children of the list', () => {
    const {container} = renderWithUi(
      <Breadcrumbs rootLabel="Home" items={[{label: 'Settings', href: '/settings'}, {label: 'Team'}]} />,
    )
    const list = container.querySelector('ol')!
    expect(Array.from(list.children).map(child => child.tagName)).toEqual(['LI', 'LI', 'LI', 'LI', 'LI'])
    expect(container.querySelectorAll('li').length).toBe(list.children.length)
  })

  describe('narrow form (below md)', () => {
    const hiddenNarrow = (el: Element) => el.className.split(' ').includes('max-md:hidden')

    it('keeps the back link to the parent and the current page, hides the rest', () => {
      const {container} = renderWithUi(
        <Breadcrumbs
          rootLabel="Home"
          items={[{label: 'Projects', href: '/projects'}, {label: 'Website relaunch', href: '/projects/7'}, {label: 'Tasks'}]}
        />,
      )
      const item = (name: string) => screen.getByText(name).closest('li')!
      expect(hiddenNarrow(item('Home'))).toBe(true)
      expect(hiddenNarrow(item('Projects'))).toBe(true)
      expect(hiddenNarrow(item('Website relaunch'))).toBe(false)
      expect(hiddenNarrow(item('Tasks'))).toBe(false)

      const parent = screen.getByRole('link', {name: 'Website relaunch'})
      const back = parent.querySelector('[data-slot="back"]')!
      expect(back).toHaveAttribute('aria-hidden', 'true')
      expect(back.getAttribute('class')).toContain('md:hidden')
      expect(container.querySelectorAll('[data-slot="back"]')).toHaveLength(1)

      // Of the three separators only the one before the current page stays.
      const separators = Array.from(container.querySelectorAll('li[role="presentation"]'))
      expect(separators.map(hiddenNarrow)).toEqual([true, true, false])
    })

    it('goes back to the root when the current page is the only entry', () => {
      renderWithUi(<Breadcrumbs rootLabel="Home" rootHref="/start" items={[{label: 'Projects'}]} />)
      const root = screen.getByRole('link', {name: 'Home'})
      expect(root).toHaveAttribute('href', '/start')
      expect(root.querySelector('[data-slot="back"]')).not.toBeNull()
      expect(hiddenNarrow(root.closest('li')!)).toBe(false)
    })

    it('skips an entry without a link when it looks for the parent', () => {
      renderWithUi(<Breadcrumbs items={[{label: 'Projects', href: '/projects'}, {label: 'Archive'}, {label: 'Old site'}]} />)
      expect(screen.getByRole('link', {name: 'Projects'}).querySelector('[data-slot="back"]')).not.toBeNull()
      expect(hiddenNarrow(screen.getByText('Archive').closest('li')!)).toBe(true)
    })

    it('shows the current page alone when no entry before it is linked', () => {
      const {container} = renderWithUi(<Breadcrumbs items={[{label: 'Projects'}, {label: 'Alpha'}]} />)
      expect(container.querySelector('[data-slot="back"]')).toBeNull()
      expect(hiddenNarrow(screen.getByText('Projects').closest('li')!)).toBe(true)
      expect(hiddenNarrow(screen.getByText('Alpha').closest('li')!)).toBe(false)
      expect(hiddenNarrow(container.querySelector('li[role="presentation"]')!)).toBe(true)
    })

    it('keeps the root link as it is when it is the only entry', () => {
      const {container} = renderWithUi(<Breadcrumbs rootLabel="Home" items={[]} />)
      expect(container.querySelector('[data-slot="back"]')).toBeNull()
      expect(hiddenNarrow(screen.getByRole('link', {name: 'Home'}).closest('li')!)).toBe(false)
    })

    it('keeps the nav label', () => {
      renderWithUi(<Breadcrumbs rootLabel="Home" items={[{label: 'Projects'}]} />)
      expect(screen.getByRole('navigation', {name: 'Breadcrumb'})).toBeInTheDocument()
    })
  })

  it('reads app-wide German labels', () => {
    renderWithUi(<Breadcrumbs items={[{label: 'Projekte'}]} />, {messages: {breadcrumbs: breadcrumbsDe}})
    expect(screen.getByRole('navigation', {name: breadcrumbsDe.navigation})).toBeInTheDocument()
  })

  it('merges className on the nav', () => {
    renderWithUi(<Breadcrumbs items={[{label: 'Projects'}]} className="hidden md:block" />)
    expect(screen.getByRole('navigation').className).toContain('md:block')
  })
})
