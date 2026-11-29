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
