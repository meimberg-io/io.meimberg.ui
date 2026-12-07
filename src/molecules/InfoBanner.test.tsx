import {describe, expect, it, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {InfoBanner, type InfoBannerTone} from './InfoBanner'
import {Clock} from '../particles/icons'
import {UiI18nProvider} from '../i18n/context'
import {infoBanner as infoBannerDe} from '../i18n/de/infoBanner'

describe('InfoBanner', () => {
  it('renders its content with the muted default variant, italic', () => {
    render(<InfoBanner>Hint text</InfoBanner>)
    const el = screen.getByText('Hint text')
    expect(el.className).toContain('surface-sunken')
    expect(el.className).toContain('italic')
    expect(el.className).toContain('text-muted-foreground')
    expect(el).toHaveAttribute('data-tone', 'neutral')
  })

  it('variant subtle uses the card surface', () => {
    render(<InfoBanner variant="subtle" italic={false}>Info</InfoBanner>)
    const el = screen.getByText('Info')
    expect(el.className).toContain('bg-card')
    expect(el.className).not.toContain('italic')
  })

  it('merges className and passes HTML attributes through', () => {
    render(<InfoBanner className="mt-2" data-testid="hint" role="note">Info</InfoBanner>)
    const el = screen.getByTestId('hint')
    expect(el.className).toContain('mt-2')
    expect(el).toHaveAttribute('role', 'note')
  })

  it('is a status by default and takes another role', () => {
    const {rerender} = render(<InfoBanner tone="warning">Period closed</InfoBanner>)
    expect(screen.getByRole('status')).toHaveTextContent('Period closed')
    rerender(<InfoBanner tone="warning" role="alert">Period closed</InfoBanner>)
    expect(screen.getByRole('alert')).toHaveTextContent('Period closed')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('the neutral tone has no icon and keeps the text directly in the root', () => {
    const {container} = render(<InfoBanner>Hint text</InfoBanner>)
    expect(container.querySelector('svg')).toBeNull()
    expect(container.firstElementChild!.childElementCount).toBe(0)
  })

  it('tints the surface per tone, keeps the text in the foreground colour and shows the icon of the tone', () => {
    const cases: Array<[Exclude<InfoBannerTone, 'neutral'>, string, string]> = [
      ['info', 'tint-info', 'text-info-text'],
      ['success', 'tint-success', 'text-success-text'],
      ['warning', 'tint-warning', 'text-warning-text'],
      ['destructive', 'tint-destructive', 'text-destructive-text'],
      ['ai', 'tint-ai', 'text-ai-text'],
    ]
    for (const [tone, surface, iconClass] of cases) {
      const {unmount} = render(<InfoBanner tone={tone}>State of the page</InfoBanner>)
      const root = screen.getByRole('status')
      expect(root).toHaveAttribute('data-tone', tone)
      expect(root).toHaveClass('callout', surface, 'text-foreground')
      expect(root.className).not.toContain('italic')
      const icon = root.querySelector('[data-slot="icon"]')!
      expect(icon).toHaveAttribute('aria-hidden', 'true')
      expect(icon.getAttribute('class')).toContain(iconClass)
      unmount()
    }
  })

  it('icon overrides the icon of the tone and null removes it', () => {
    const {rerender} = render(<InfoBanner tone="info" icon={Clock}>Scheduled</InfoBanner>)
    expect(screen.getByRole('status').querySelector('[data-slot="icon"]')!.getAttribute('class')).toContain('lucide-clock')
    rerender(<InfoBanner tone="info" icon={null}>Scheduled</InfoBanner>)
    expect(screen.getByRole('status').querySelector('svg')).toBeNull()
  })

  it('shows an icon on the neutral tone when one is given', () => {
    render(<InfoBanner icon={Clock}>Scheduled</InfoBanner>)
    expect(screen.getByRole('status').querySelector('[data-slot="icon"]')!.getAttribute('class')).toContain('text-muted-foreground')
  })

  it('renders title, text and actions in that order', () => {
    render(
      <InfoBanner tone="warning" title="Period closed" actions={[{id: 'reopen', label: 'Reopen', run: () => {}}]}>
        Times can only be booked from 1 May on.
      </InfoBanner>,
    )
    const root = screen.getByRole('status')
    const title = screen.getByText('Period closed')
    expect(title).toHaveAttribute('data-slot', 'title')
    expect(title.parentElement).toHaveTextContent('Period closedTimes can only be booked from 1 May on.')
    const actions = root.querySelector('[data-slot="actions"]')!
    expect(actions).toContainElement(screen.getByRole('button', {name: 'Reopen'}))
    expect(title.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows a labelled close button only with onDismiss and calls it', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    const {rerender} = render(<InfoBanner tone="info">Synced</InfoBanner>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    rerender(<InfoBanner tone="info" onDismiss={onDismiss}>Synced</InfoBanner>)
    await user.click(screen.getByRole('button', {name: 'Dismiss'}))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('takes actions as data: two small buttons, the rest in a menu, each running its action', async () => {
    const user = userEvent.setup()
    const retry = vi.fn()
    const report = vi.fn()
    render(
      <InfoBanner
        tone="destructive"
        actions={[
          {id: 'retry', label: 'Retry', run: retry},
          {id: 'status', label: 'Status page', href: '/status'},
          {id: 'report', label: 'Report', run: report},
          {id: 'hidden', label: 'Hidden', hidden: true, run: () => {}},
        ]}
      >
        Interrupted
      </InfoBanner>,
    )
    const actions = screen.getByRole('status').querySelector('[data-slot="actions"]')!
    expect(actions.querySelectorAll('button, a')).toHaveLength(3)
    expect(screen.getByRole('link', {name: 'Status page'})).toHaveAttribute('href', '/status')
    await user.click(screen.getByRole('button', {name: 'Retry'}))
    expect(retry).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', {name: 'More actions'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Report'}))
    expect(report).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument()
  })

  it('shows no actions zone for actions that are all hidden', () => {
    render(<InfoBanner actions={[{id: 'gone', label: 'Gone', hidden: true, run: () => {}}]}>Plain</InfoBanner>)
    expect(document.querySelector('[data-slot="actions"]')).toBeNull()
  })

  it('the close button comes after the actions', () => {
    render(
      <InfoBanner actions={[{id: 'undo', label: 'Undo', run: () => {}}]} onDismiss={() => {}}>
        Archived
      </InfoBanner>,
    )
    expect(screen.getAllByRole('button').map(button => button.textContent || button.getAttribute('aria-label'))).toEqual(['Undo', 'Dismiss'])
  })

  it('overrides the close label via the labels prop and reads German labels from UiI18nProvider', () => {
    const {unmount} = render(<InfoBanner onDismiss={() => {}} labels={{dismiss: 'Hide'}}>Info</InfoBanner>)
    expect(screen.getByRole('button', {name: 'Hide'})).toBeInTheDocument()
    unmount()
    render(
      <UiI18nProvider messages={{infoBanner: infoBannerDe}}>
        <InfoBanner onDismiss={() => {}}>Info</InfoBanner>
      </UiI18nProvider>,
    )
    expect(screen.getByRole('button', {name: 'Hinweis schließen'})).toBeInTheDocument()
  })
})
