import type {ReactNode} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import {actionInput, type FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {FileText} from '../particles/icons'
import {Page} from '../templates/Page'
import {DetailPanel} from './DetailPanel'

interface Request {
  id: string
  title: string
  status: string
  cost: number
}

const fields = defineFields<Request>([
  {id: 'title', label: 'Title', type: 'text', primary: true, editable: true},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      {value: 'new', label: 'New'},
      {value: 'done', label: 'Done'},
    ],
  },
  {id: 'cost', label: 'Cost', type: 'currency', currency: 'EUR'},
])

const request: Request = {id: 'SR-7', title: 'Replace the toner', status: 'new', cost: 120}

type Values = Record<string, unknown>

function ReadPanel(props: Partial<Parameters<typeof DetailPanel<Request, Values, Values>>[0]>) {
  return <DetailPanel<Request, Values, Values> title={request.title} identifier={request.id} fields={fields} record={request} {...(props as object)} />
}

function FormPanel({save, children}: {save: RecordSave<Values, Values>; children?: ReactNode}) {
  const form = useRecordForm<Request, Values>({fields, record: request, recordKey: request.id, save})
  return <DetailPanel title={request.title} form={form} content={children} />
}

const region = () => screen.getByRole('region', {name: 'Detail'})

describe('DetailPanel', () => {
  describe('header', () => {
    it('names its region and shows identifier, title and status', () => {
      render(<ReadPanel status={[{kind: 'badge', label: 'Open', dot: true}]} />)
      const panel = within(region())
      expect(panel.getByRole('heading', {level: 2, name: 'Replace the toner'})).toBeInTheDocument()
      expect(panel.getByText('SR-7')).toBeInTheDocument()
      expect(panel.getByText('Open')).toBeInTheDocument()
    })

    it('closes through onClose and has no close button without one outside a list with detail', async () => {
      const onClose = vi.fn()
      const {rerender} = render(<ReadPanel onClose={onClose} />)
      await userEvent.click(screen.getByRole('button', {name: 'Close'}))
      expect(onClose).toHaveBeenCalledOnce()
      rerender(<ReadPanel />)
      expect(screen.queryByRole('button', {name: 'Close'})).not.toBeInTheDocument()
    })

    it('opens fully as a link or through a callback', async () => {
      const {rerender} = render(<ReadPanel fullHref="/requests/SR-7" />)
      expect(screen.getByRole('link', {name: 'Open fully'})).toHaveAttribute('href', '/requests/SR-7')
      const onOpenFull = vi.fn()
      rerender(<ReadPanel onOpenFull={onOpenFull} />)
      await userEvent.click(screen.getByRole('button', {name: 'Open fully'}))
      expect(onOpenFull).toHaveBeenCalledOnce()
    })

    it('uses the German labels of the language pack', () => {
      render(
        <UiI18nProvider {...de}>
          <ReadPanel onClose={() => {}} fullHref="/requests/SR-7" />
        </UiI18nProvider>,
      )
      expect(screen.getByRole('region', {name: 'Detail'})).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Schließen'})).toBeInTheDocument()
      expect(screen.getByRole('link', {name: 'Vollständig öffnen'})).toBeInTheDocument()
    })
  })

  describe('read only', () => {
    it('shows every field with its value and no input', () => {
      render(<ReadPanel />)
      const panel = within(region())
      expect(panel.getByText('Title')).toBeInTheDocument()
      expect(panel.getByText('Replace the toner', {selector: '[data-slot="record-field"] *'})).toBeInTheDocument()
      expect(panel.getByText('New')).toBeInTheDocument()
      expect(panel.getByText('Cost')).toBeInTheDocument()
      expect(panel.queryByRole('textbox')).not.toBeInTheDocument()
      expect(panel.queryByRole('button', {name: /Edit/})).not.toBeInTheDocument()
    })

    it('shows the entries it is given, in their order, as the rows of a property column', () => {
      const {container} = render(<ReadPanel entries={['cost', {field: 'status', label: 'State'}]} />)
      expect(Array.from(container.querySelectorAll('label')).map(label => label.textContent)).toEqual(['Cost', 'State'])
      expect(container.querySelector('[data-slot="record-fields"]')).toHaveAttribute('data-layout', 'property')
    })

    it('shows the app content below the fields', () => {
      render(<ReadPanel content={<p>Linked asset: printer 3</p>} />)
      expect(within(region()).getByText('Linked asset: printer 3')).toBeInTheDocument()
    })
  })

  describe('with a form', () => {
    it('edits what the definitions mark editable and saves a field on its own', async () => {
      const saveField = vi.fn((): FormSaveResult => ({ok: true}))
      render(<FormPanel save={{mode: 'field', saveField}} />)
      const user = userEvent.setup()
      await user.click(screen.getByRole('button', {name: /^Edit Title/}))
      const input = screen.getByRole('textbox', {name: 'Title'})
      await user.clear(input)
      await user.type(input, 'Order toner{Enter}')
      await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'title', value: 'Order toner'})))
      expect(screen.queryByRole('textbox', {name: 'Status'})).not.toBeInTheDocument()
    })

    it('saves explicitly with the save bar and shows the server errors in the overview', async () => {
      const submit = vi.fn((): FormSaveResult => ({ok: false, fieldErrors: {title: ['Title is taken']}}))
      render(<FormPanel save={{mode: 'explicit', submit}} />)
      const user = userEvent.setup()
      expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument()
      // The rows read quietly in every form and open their input on click, as the record page's property column.
      await user.click(screen.getByRole('button', {name: /^Edit Title/}))
      await user.type(screen.getByRole('textbox', {name: 'Title'}), ' now')
      const bar = await screen.findByRole('region', {name: 'Unsaved changes'})
      await user.click(within(bar).getByRole('button', {name: 'Save'}))
      await waitFor(() => expect(submit).toHaveBeenCalledOnce())
      expect(await screen.findAllByText('Title is taken')).not.toHaveLength(0)
      expect(region().querySelector('[data-slot="form-error-summary"]')).not.toBeNull()
    })
  })

  describe('states', () => {
    it('shows a placeholder while loading, and no fields', () => {
      const {container} = render(<ReadPanel loading />)
      expect(container.querySelector('[data-slot="detail-skeleton"]')).not.toBeNull()
      expect(screen.queryByText('Cost')).not.toBeInTheDocument()
    })

    it('shows an error with retry in place of the fields and the actions', async () => {
      const onRetry = vi.fn()
      render(<ReadPanel error={{title: 'The request could not be loaded', onRetry}} actions={[{id: 'accept', label: 'Accept', run: () => {}}]} />)
      const alert = screen.getByRole('alert')
      expect(alert).toHaveTextContent('The request could not be loaded')
      expect(screen.queryByRole('button', {name: 'Accept'})).not.toBeInTheDocument()
      await userEvent.click(within(alert).getByRole('button', {name: 'Try again'}))
      expect(onRetry).toHaveBeenCalledOnce()
    })
  })

  describe('actions', () => {
    const actions = (run = vi.fn()): Action[] => [
      {id: 'accept', label: 'Accept', shortcut: 'a', run: () => run('accept')},
      {id: 'reject', label: 'Reject', shortcut: 'r', run: () => run('reject')},
      {id: 'defer', label: 'Defer', run: () => run('defer')},
      {id: 'spam', label: 'Mark as spam', shortcut: 'shift+s', run: () => run('spam')},
      {id: 'hidden', label: 'Hidden', hidden: true},
    ]

    it('shows the first as the primary button, two more as buttons, the rest in a menu, with their shortcuts', async () => {
      render(<ReadPanel actions={actions()} />)
      const bar = region().querySelector<HTMLElement>('[data-slot="detail-actions"]')!
      expect(within(bar).getAllByRole('button').map(button => button.textContent)).toEqual(['Accept', 'Reject', 'Defer', ''])
      expect(within(bar).getByText('A')).toBeInTheDocument()
      expect(within(bar).getByRole('button', {name: 'Accept'})).toHaveAttribute('aria-keyshortcuts', 'A')
      expect(within(bar).getByRole('button', {name: 'Defer'})).not.toHaveAttribute('aria-keyshortcuts')
      expect(within(bar).getByText('R')).toBeInTheDocument()
      await userEvent.click(within(bar).getByRole('button', {name: 'More actions'}))
      expect(await screen.findByRole('menuitem', {name: /Mark as spam/})).toBeInTheDocument()
      expect(screen.queryByRole('menuitem', {name: /Hidden/})).not.toBeInTheDocument()
    })

    it('fills the primary button with the accent and the others in grey, in a bar with 12 px above and below', () => {
      render(<ReadPanel actions={actions()} />)
      const bar = region().querySelector<HTMLElement>('[data-slot="detail-actions"]')!
      expect(bar).toHaveClass('py-3')
      expect(within(bar).getByRole('button', {name: 'Accept'})).toHaveClass('state-ink')
      expect(within(bar).getByRole('button', {name: 'Reject'})).toHaveClass('tint-secondary')
      expect(within(bar).getByRole('button', {name: 'Reject'})).not.toHaveClass('border')
    })

    it('split: leads with the actions marked primary in the accent and puts the others at the right in grey', () => {
      const run = vi.fn()
      render(
        <ReadPanel
          actionsAlign="split"
          actions={[
            {id: 'original', label: 'Original', primary: true, run},
            {id: 'pdf', label: 'PDF', primary: true, run},
            {id: 'open', label: 'Open', icon: FileText, href: '/file', external: true},
            {id: 'edit', label: 'Edit', run},
          ]}
        />,
      )
      const bar = region().querySelector<HTMLElement>('[data-slot="detail-actions"]')!
      const end = bar.querySelector<HTMLElement>('[data-slot="detail-actions-end"]')!
      expect(end).toHaveClass('ml-auto')
      expect(within(bar).getByRole('button', {name: 'Original'})).toHaveClass('state-ink')
      expect(within(bar).getByRole('button', {name: 'PDF'})).toHaveClass('state-ink')
      expect(end).not.toContainElement(within(bar).getByRole('button', {name: 'PDF'}))
      const open = within(end).getByRole('link', {name: /Open/})
      expect(open).toHaveClass('tint-secondary')
      // Its own icon says enough: no second mark, the words for a screen reader stay.
      expect(open.querySelector('[data-slot="external-mark"]')).toBeNull()
      expect(open).toHaveTextContent('opens in a new tab')
      expect(within(end).getByRole('button', {name: 'Edit'})).toHaveClass('tint-secondary')
    })

    it('runs an action on its shortcut, also one in the menu', async () => {
      const run = vi.fn()
      render(<ReadPanel actions={actions(run)} />)
      const user = userEvent.setup()
      await user.keyboard('r')
      expect(run).toHaveBeenLastCalledWith('reject')
      await user.keyboard('{Shift>}S{/Shift}')
      expect(run).toHaveBeenLastCalledWith('spam')
      await user.keyboard('x')
      expect(run).toHaveBeenCalledTimes(2)
    })

    it('runs no shortcut while the focus is in an input or a dialog, nor for a disabled action', async () => {
      const run = vi.fn()
      render(
        <>
          <input aria-label="Note" />
          <div role="dialog" aria-label="Other">
            <button type="button">Inside</button>
          </div>
          <ReadPanel actions={[...actions(run).slice(1), {id: 'off', label: 'Off', shortcut: 'o', disabled: 'Not now', run: () => run('off')}]} />
        </>,
      )
      const user = userEvent.setup()
      await user.type(screen.getByRole('textbox', {name: 'Note'}), 'r')
      screen.getByRole('button', {name: 'Inside'}).focus()
      await user.keyboard('r')
      ;(document.activeElement as HTMLElement).blur()
      await user.keyboard('o')
      expect(run).not.toHaveBeenCalled()
    })

    it('opens the form of an action with input through the page', async () => {
      const submit = vi.fn((): FormSaveResult => ({ok: true}))
      const comment = actionInput({
        fields: defineFields<{note: string}>([{id: 'note', label: 'Note', type: 'text'}]),
        submit,
      })
      render(
        <Page title="Requests">
          <ReadPanel actions={[{id: 'reply', label: 'Reply', shortcut: 'mod+enter', input: comment}]} />
        </Page>,
      )
      await userEvent.click(screen.getByRole('button', {name: 'Reply'}))
      expect(await screen.findByRole('dialog', {name: 'Reply'})).toBeInTheDocument()
    })
  })
})
