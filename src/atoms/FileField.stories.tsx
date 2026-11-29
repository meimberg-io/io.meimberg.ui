import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState, type ComponentProps} from 'react'
import {userEvent} from 'storybook/test'
import type {FieldFile, FieldUpload} from '../lib/fields'
import {FormField} from '../molecules/FormField'
import {FileField} from './FileField'

const meta: Meta<typeof FileField> = {
  title: '02 Atoms/FileField',
  parameters: {
    docs: {
      description: {
        component:
          'The files of a record (gap 38), the input of a `files` field. A list with name, size and remove; "Add files" and the drop area add. ' +
          'The field checks `accept` and `maxSize` before anything uploads and calls the app\'s `upload` once per file, so each file shows its own progress bar with cancel, ' +
          'its error and a retry. `readOnly` is the read view: links only.',
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof FileField>

const FILES: FieldFile[] = [
  {id: 'f1', name: 'Offer 2026-114.pdf', size: 245_760, type: 'application/pdf', url: '#offer'},
  {id: 'f2', name: 'Site photos.zip', size: 18_400_000, url: '#photos'},
  {id: 'f3', name: 'Notes.txt', size: 812},
]

/**
 * Fake storage that reports progress in ten steps over `duration` ms and honours cancel. A file whose name contains
 * "fail" fails halfway.
 */
function fakeUpload(duration: number): FieldUpload {
  return (files, {onProgress, signal}) =>
    new Promise<FieldFile[]>((resolve, reject) => {
      let step = 0
      const timer = setInterval(() => {
        step += 1
        onProgress(step / 10)
        if (step === 5 && files.some(file => file.name.toLowerCase().includes('fail'))) {
          clearInterval(timer)
          reject(new Error('The storage refused the file.'))
        } else if (step === 10) {
          clearInterval(timer)
          resolve(files.map(file => ({id: `${file.name}-${Date.now()}`, name: file.name, size: file.size, type: file.type})))
        }
      }, duration / 10)
      signal.addEventListener('abort', () => {
        clearInterval(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      })
    })
}

function Demo({initial = FILES, withUpload = true, ...props}: Partial<ComponentProps<typeof FileField>> & {initial?: FieldFile[]; withUpload?: boolean}) {
  const [value, setValue] = useState<FieldFile[]>(initial)
  const [upload] = useState(() => fakeUpload(4000))
  return (
    <div className="w-[28rem]">
      <FormField label="Attachments" description="PDF or images, up to 10 MB each.">
        <FileField {...props} value={value} onChange={setValue} upload={withUpload ? upload : undefined} />
      </FormField>
    </div>
  )
}

export const Default: Story = {
  render: () => <Demo accept="application/pdf,image/*,.zip,.txt" maxSize={10 * 1024 * 1024} />,
}

export const Empty: Story = {
  render: () => <Demo initial={[]} maxSize={10 * 1024 * 1024} />,
}

/** A slow upload: "scan.pdf" takes a minute and can be cancelled, "fail.pdf" fails halfway. */
function StatesDemo() {
  const [value, setValue] = useState<FieldFile[]>(FILES.slice(0, 1))
  const [upload] = useState(() => {
    const slow = fakeUpload(60_000)
    const quick = fakeUpload(1000)
    const choose: FieldUpload = (files, options) => (files[0].name.includes('fail') ? quick : slow)(files, options)
    return choose
  })
  return (
    <div className="w-[28rem]">
      <FileField aria-label="Attachments" value={value} onChange={setValue} upload={upload} maxSize={1024 * 1024} />
    </div>
  )
}

export const UploadStates: Story = {
  name: 'Slow upload with progress and cancel, failed, too large',
  play: async ({canvasElement}) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]')
    if (!input) return
    const big = new File(['x'], 'video.mov', {type: 'video/quicktime'})
    Object.defineProperty(big, 'size', {value: 40 * 1024 * 1024})
    await userEvent.upload(input, [new File(['x'], 'scan.pdf', {type: 'application/pdf'}), new File(['x'], 'fail.pdf', {type: 'application/pdf'})])
    await userEvent.upload(input, big)
  },
  render: () => <StatesDemo />,
}

export const SingleFile: Story = {
  render: () => <Demo initial={FILES.slice(0, 1)} multiple={false} />,
}

export const ReadOnly: Story = {
  name: 'Read only (read view)',
  render: () => <Demo readOnly />,
}

export const WithoutUpload: Story = {
  name: 'Without upload (list and remove only)',
  render: () => <Demo withUpload={false} />,
}

export const Invalid: Story = {
  render: () => <Demo initial={[]} invalid />,
}

export const Disabled: Story = {
  render: () => <Demo disabled />,
}

/** A picture that is chosen first and sent with the form's save, e.g. a profile picture. */
function HeldDemo({preview}: {preview: 'avatar' | 'image'}) {
  const [value, setValue] = useState<(FieldFile | File)[]>(
    preview === 'image' ? [{id: 'p1', name: 'Hall north.svg', type: 'image/svg+xml', url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="%232f6f8f"/></svg>'}] : [],
  )
  return (
    <div className="w-[28rem]">
      <FormField label={preview === 'avatar' ? 'Picture' : 'Photos'}>
        <FileField<FieldFile | File> deferred preview={preview} multiple={preview === 'image'} accept="image/*" value={value} onChange={setValue} />
      </FormField>
      <p className="caption mt-2 text-muted-foreground">Held until saving: {value.filter(file => file instanceof File).map(file => file.name).join(', ') || '–'}</p>
    </div>
  )
}

/** Gap 121: `deferred` holds the chosen file in the value as `File` until the form saves; `avatar` shows it round. */
export const HeldAsAvatar: Story = {
  name: 'Held until saving, as avatar',
  render: () => <HeldDemo preview="avatar" />,
}

/** Gap 121: `preview: 'image'` shows a thumbnail per image file, a held one from its object URL. */
export const HeldWithThumbnails: Story = {
  name: 'Held until saving, with thumbnails',
  render: () => <HeldDemo preview="image" />,
}

/** A picture served from an address without an extension: with `preview` it counts as an image. */
const PORTRAIT: FieldFile = {
  id: 'p2',
  name: 'portrait',
  url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="%23516b3a"/><circle cx="28" cy="22" r="10" fill="%23e8eadf"/><rect x="12" y="36" width="32" height="16" rx="8" fill="%23e8eadf"/></svg>',
}

/** A profile picture the server replaces but never deletes. */
function ReplaceOnlyDemo({initial}: {initial: FieldFile[]}) {
  const [value, setValue] = useState<FieldFile[]>(initial)
  const upload: FieldUpload = async files => files.map((file, index) => ({id: `u${index}`, name: file.name, url: PORTRAIT.url}))
  return (
    <div className="w-[28rem]">
      <FormField label="Picture">
        <FileField preview="avatar" multiple={false} removable={false} avatarName="Greta Musterwerk" accept="image/*" upload={upload} value={value} onChange={setValue} />
      </FormField>
    </div>
  )
}

/** Gap 146: no picture yet: the initials of `avatarName` stand; `removable={false}` offers change only. */
export const AvatarWithInitials: Story = {
  name: 'Avatar with initials, change only',
  render: () => <ReplaceOnlyDemo initial={[]} />,
}

/** Gap 146: a stored picture whose address names no image type still shows as the picture. */
export const AvatarFromAddress: Story = {
  name: 'Avatar from an address without extension',
  render: () => <ReplaceOnlyDemo initial={[PORTRAIT]} />,
}
