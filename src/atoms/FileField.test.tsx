import {useState, type ComponentProps} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {fileField as fileFieldDe} from '../i18n/de/fileField'
import type {FieldFile} from '../lib/fields'
import {FormField} from '../molecules/FormField'
import {acceptsFile, FileField, formatFileSize} from './FileField'

const stored: FieldFile[] = [
  {id: 'f1', name: 'offer.pdf', size: 245_760, type: 'application/pdf', url: 'https://files.example/offer.pdf'},
  {id: 'f2', name: 'notes.txt', size: 812},
]

function Controlled({initial = stored, onChange, ...props}: Partial<ComponentProps<typeof FileField>> & {initial?: FieldFile[]}) {
  const [value, setValue] = useState<FieldFile[]>(initial)
  return (
    <FileField
      aria-label="Attachments"
      {...props}
      value={value}
      onChange={next => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

function file(name: string, size: number, type = ''): File {
  const created = new File(['x'], name, {type})
  Object.defineProperty(created, 'size', {value: size})
  return created
}

function fileInput(container: HTMLElement): HTMLInputElement {
  return container.querySelector('input[type="file"]') as HTMLInputElement
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return {promise, resolve, reject}
}

describe('formatFileSize', () => {
  it('names bytes, kilobytes and megabytes as people read them', () => {
    expect(formatFileSize(812, 'en-US')).toBe('812 B')
    expect(formatFileSize(1536, 'en-US')).toBe('1.5 KB')
    expect(formatFileSize(245_760, 'en-US')).toBe('240 KB')
    expect(formatFileSize(10 * 1024 * 1024, 'de-DE')).toBe('10 MB')
    expect(formatFileSize(1.25 * 1024 * 1024, 'de-DE')).toBe('1,3 MB')
  })
})

describe('acceptsFile', () => {
  it('reads extensions, media types and type families as <input accept> does', () => {
    expect(acceptsFile({name: 'a.PDF', type: ''}, '.pdf')).toBe(true)
    expect(acceptsFile({name: 'a.png', type: 'image/png'}, 'image/*,.pdf')).toBe(true)
    expect(acceptsFile({name: 'a.txt', type: 'text/plain'}, 'image/*, application/pdf')).toBe(false)
    expect(acceptsFile({name: 'a.txt', type: 'text/plain'}, undefined)).toBe(true)
  })
})

describe('FileField', () => {
  it('lists the files with name, size and a link', () => {
    renderWithUi(<Controlled />)
    const group = screen.getByRole('group', {name: 'Attachments'})
    const rows = within(group).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(within(rows[0]).getByRole('link', {name: 'offer.pdf'})).toHaveAttribute('href', 'https://files.example/offer.pdf')
    expect(rows[0]).toHaveTextContent('240 KB')
    expect(within(rows[1]).queryByRole('link')).not.toBeInTheDocument()
  })

  it('removes a file and moves the focus to the next remove button', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<Controlled onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Remove offer.pdf'}))
    expect(onChange).toHaveBeenLastCalledWith([stored[1]])
    expect(screen.getByRole('button', {name: 'Remove notes.txt'})).toHaveFocus()
  })

  it('offers nothing to add without upload and says so when empty', () => {
    renderWithUi(<Controlled initial={[]} />)
    expect(screen.queryByRole('button', {name: 'Add files'})).not.toBeInTheDocument()
    expect(screen.getByText('No files')).toBeInTheDocument()
  })

  it('uploads each chosen file on its own, shows its progress and adds what the app stored', async () => {
    const first = deferred<FieldFile[]>()
    const second = deferred<FieldFile[]>()
    const upload = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const onChange = vi.fn()
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={upload} onChange={onChange} />)
    await user.upload(fileInput(container), [file('a.pdf', 100, 'application/pdf'), file('b.pdf', 200, 'application/pdf')])
    expect(upload).toHaveBeenCalledTimes(2)
    expect(upload.mock.calls[0][0][0].name).toBe('a.pdf')
    expect(screen.getAllByRole('status').map(status => status.textContent)).toEqual(['Uploading…', 'Uploading…'])

    await act(async () => second.resolve([{id: 'b', name: 'b.pdf', size: 200}]))
    expect(onChange).toHaveBeenLastCalledWith([{id: 'b', name: 'b.pdf', size: 200}])
    await act(async () => first.resolve([{id: 'a', name: 'a.pdf', size: 100}]))
    expect(onChange).toHaveBeenLastCalledWith([
      {id: 'b', name: 'b.pdf', size: 200},
      {id: 'a', name: 'a.pdf', size: 100},
    ])
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows the progress the upload reports as a bar with percent', async () => {
    const pendingUpload = deferred<FieldFile[]>()
    let report: (fraction: number) => void = () => {}
    const upload = vi.fn((_files: File[], {onProgress}: {onProgress: (fraction: number) => void; signal: AbortSignal}) => {
      report = onProgress
      return pendingUpload.promise
    })
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={upload} />)
    await user.upload(fileInput(container), file('plan.pdf', 100))
    expect(screen.getByRole('status')).toHaveTextContent('Uploading…')
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    act(() => report(0.42))
    const bar = screen.getByRole('progressbar', {name: 'plan.pdf'})
    expect(bar).toHaveAttribute('aria-valuenow', '42')
    expect(screen.getByText('42%')).toBeInTheDocument()
    act(() => report(1.5))
    expect(bar).toHaveAttribute('aria-valuenow', '100')
    await act(async () => pendingUpload.resolve([{id: 'p', name: 'plan.pdf'}]))
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('cancels an upload: the signal aborts, the file is gone and no error shows', async () => {
    let signal: AbortSignal | undefined
    const upload = vi.fn(
      (_files: File[], options: {onProgress: (fraction: number) => void; signal: AbortSignal}) =>
        new Promise<FieldFile[]>((_resolve, reject) => {
          signal = options.signal
          options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        }),
    )
    const onChange = vi.fn()
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={upload} onChange={onChange} />)
    await user.upload(fileInput(container), file('big.mov', 100))
    await user.click(screen.getByRole('button', {name: 'Cancel upload of big.mov'}))
    expect(signal?.aborted).toBe(true)
    await act(async () => {})
    expect(screen.queryByText('big.mov')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('button', {name: 'Add files'})).toHaveFocus()
  })

  it('drops a cancelled file even when the upload still answers', async () => {
    const late = deferred<FieldFile[]>()
    const onChange = vi.fn()
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={() => late.promise} onChange={onChange} />)
    await user.upload(fileInput(container), file('late.pdf', 100))
    await user.click(screen.getByRole('button', {name: 'Cancel upload of late.pdf'}))
    await act(async () => late.resolve([{id: 'late', name: 'late.pdf'}]))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByText('late.pdf')).not.toBeInTheDocument()
  })

  it('still takes an upload with one argument', async () => {
    const upload = async (files: File[]) => files.map(chosen => ({id: chosen.name, name: chosen.name}))
    const onChange = vi.fn()
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={upload} onChange={onChange} />)
    await user.upload(fileInput(container), file('one.pdf', 10))
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([{id: 'one.pdf', name: 'one.pdf'}]))
  })

  it('rejects a file that is too large before the upload', async () => {
    const upload = vi.fn()
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={upload} maxSize={1024 * 1024} />)
    await user.upload(fileInput(container), file('scan.pdf', 3 * 1024 * 1024))
    expect(upload).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('scan.pdf is larger than 1 MB.')
    expect(screen.getByRole('group', {name: 'Attachments'})).toHaveAttribute('aria-describedby', screen.getByRole('alert').id)
  })

  it('announces the rejected files as a list inside the alert', async () => {
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={vi.fn()} maxSize={1024 * 1024} />)
    await user.upload(fileInput(container), file('scan.pdf', 3 * 1024 * 1024))
    const list = within(screen.getByRole('alert')).getByRole('list')
    expect(within(list).getAllByRole('listitem').map(item => item.textContent)).toEqual(['scan.pdf is larger than 1 MB.'])
  })

  it('rejects a file whose type is not accepted', () => {
    const upload = vi.fn()
    const {container} = renderWithUi(<Controlled initial={[]} upload={upload} accept="image/*" />)
    fireEvent.change(fileInput(container), {target: {files: [file('notes.txt', 10, 'text/plain')]}})
    expect(upload).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('notes.txt is of a type this field does not take.')
  })

  it('shows a failed upload with its message and uploads it again on retry', async () => {
    const upload = vi
      .fn()
      .mockRejectedValueOnce(new Error('Storage is full'))
      .mockRejectedValueOnce('')
      .mockResolvedValueOnce([{id: 'c', name: 'c.pdf'}])
    const onChange = vi.fn()
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={upload} onChange={onChange} />)
    await user.upload(fileInput(container), file('c.pdf', 10))
    expect(await screen.findByRole('alert')).toHaveTextContent('Storage is full')
    await user.click(screen.getByRole('button', {name: 'Retry'}))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Upload failed'))
    await user.click(screen.getByRole('button', {name: 'Retry'}))
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([{id: 'c', name: 'c.pdf'}]))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('dismisses a failed upload', async () => {
    const upload = vi.fn().mockRejectedValue(new Error('No'))
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={upload} />)
    await user.upload(fileInput(container), file('d.pdf', 10))
    await screen.findByRole('alert')
    await user.click(screen.getByRole('button', {name: 'Remove d.pdf'}))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Add files'})).toHaveFocus()
  })

  it('takes dropped files', async () => {
    const upload = vi.fn().mockResolvedValue([{id: 'e', name: 'e.png'}])
    const onChange = vi.fn()
    renderWithUi(<Controlled initial={[]} upload={upload} onChange={onChange} />)
    const zone = screen.getByText('Drop files here').parentElement as HTMLElement
    fireEvent.dragOver(zone, {dataTransfer: {files: [], dropEffect: 'none'}})
    expect(zone).toHaveAttribute('data-dragging')
    fireEvent.drop(zone, {dataTransfer: {files: [file('e.png', 10, 'image/png')]}})
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([{id: 'e', name: 'e.png'}]))
  })

  it('replaces the file without multiple', async () => {
    const upload = vi.fn().mockResolvedValue([{id: 'new', name: 'new.pdf'}])
    const onChange = vi.fn()
    const {container, user} = renderWithUi(<Controlled upload={upload} multiple={false} onChange={onChange} />)
    expect(fileInput(container)).not.toHaveAttribute('multiple')
    await user.upload(fileInput(container), file('new.pdf', 10))
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([{id: 'new', name: 'new.pdf'}]))
  })

  it('reads only with readOnly: links stay, adding and removing are gone', () => {
    renderWithUi(<Controlled upload={vi.fn()} readOnly />)
    expect(screen.getByRole('link', {name: 'offer.pdf'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: /Remove/})).not.toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Add files'})).not.toBeInTheDocument()
  })

  it('opens the file chooser from the add button, which the FormField label names', async () => {
    const {container, user} = renderWithUi(
      <FormField label="Documents">
        <FileField value={[]} onChange={() => {}} upload={vi.fn()} />
      </FormField>,
    )
    const click = vi.spyOn(fileInput(container), 'click')
    expect(screen.getByRole('group', {name: 'Documents'})).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Add files'}))
    expect(click).toHaveBeenCalled()
  })

  it('reads its labels from the app-wide messages', async () => {
    const {container, user} = renderWithUi(<Controlled initial={[]} upload={vi.fn()} maxSize={1024} />, {messages: {fileField: fileFieldDe}, locale: 'de-DE'})
    expect(screen.getByRole('button', {name: 'Dateien hinzufügen'})).toBeInTheDocument()
    await user.upload(fileInput(container), file('gross.pdf', 4096))
    expect(screen.getByRole('alert')).toHaveTextContent('gross.pdf ist größer als 1 KB.')
  })
})
