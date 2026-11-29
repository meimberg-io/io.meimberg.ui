'use client'

// FileField — the files of a record (gap 38). A list with name, size and
// remove; a button and a drop area add files. The field never reads a file's
// content: it checks type and size, hands each accepted file to the app's
// `upload` on its own and lists what the app stored. While a file uploads its
// row shows the progress the upload reports and a cancel that aborts it; a
// cancelled file is gone, a failed one keeps its row with the message and a
// retry.

import {useEffect, useId, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode} from 'react'
import {useLabels, useUiLocale} from '../i18n/context'
import {fillLabel} from '../internal/data-table/labels'
import {cn} from '../lib/cn'
import type {FieldFile} from '../lib/fields'
import {formatNumber, formatPercent} from '../lib/format'
import type {FileFieldLabels, FileFieldProps} from '../lib/record-components'
import type {ActionLinkComponent} from '../molecules/ActionButton'
import {useFormFieldId, useFormFieldLabelId} from '../molecules/FormField'
import {CloseIcon, FileText, LoaderCircle, RotateCw, Upload} from '../particles/icons'
import {Button} from './Button'
import {IconButton} from './IconButton'

export type {FileFieldLabels, FileFieldProps} from '../lib/record-components'

const defaultLabels: FileFieldLabels = {
  add: 'Add files',
  drop: 'Drop files here',
  remove: 'Remove {name}',
  uploading: 'Uploading…',
  tooLarge: '{name} is larger than {size}.',
  wrongType: '{name} is of a type this field does not take.',
  uploadFailed: 'Upload failed',
  retry: 'Retry',
  cancel: 'Cancel upload of {name}',
  empty: 'No files',
}

const DefaultLink: ActionLinkComponent = props => <a {...props} />

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const
const STEP = 1024

/** A size in bytes as people read it: `512 B`, `1.5 MB`; one fraction digit below 10 of a unit, none above. */
export function formatFileSize(bytes: number, locale: string): string {
  let size = Math.max(0, bytes)
  let unit = 0
  while (size >= STEP && unit < UNITS.length - 1) {
    size /= STEP
    unit += 1
  }
  const factor = unit === 0 || size >= 10 ? 1 : 10
  return `${formatNumber(Math.round(size * factor) / factor, {locale})} ${UNITS[unit]}`
}

/**
 * Whether a file matches `accept` as `<input accept>` reads it: a list of extensions (`.pdf`), media types
 * (`application/pdf`) and type families (`image/*`). No `accept` takes every file.
 */
export function acceptsFile(file: Pick<File, 'name' | 'type'>, accept: string | undefined): boolean {
  const tokens = (accept ?? '').split(',').map(token => token.trim().toLowerCase()).filter(token => token !== '')
  if (tokens.length === 0) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return tokens.some(token => {
    if (token.startsWith('.')) return name.endsWith(token)
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1))
    return type === token
  })
}

interface PendingUpload {
  key: string
  file: File
  status: 'uploading' | 'error'
  /** Share done from 0 to 1, once the upload reports it. */
  progress: number | null
  message?: string
}

interface Rejection {
  key: string
  message: string
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : typeof error === 'string' ? error : ''
}

export function FileField({
  value,
  onChange,
  upload,
  accept,
  multiple = true,
  maxSize,
  disabled = false,
  readOnly = false,
  invalid = false,
  linkComponent: Link = DefaultLink,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  className,
  labels,
}: FileFieldProps) {
  const l = useLabels('fileField', defaultLabels, labels)
  const locale = useUiLocale()
  const contextId = useFormFieldId()
  const contextLabelId = useFormFieldLabelId()
  const messagesId = useId()
  const keyBase = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // Uploads that end after another one has changed the files add to the files as they are by then.
  const valueRef = useRef(value)
  const counter = useRef(0)
  // After a remove, the focus goes to the remove button at this index, else to the one before, else to "add".
  const focusAfterRemove = useRef<number | null>(null)
  // The running uploads by key; aborting one cancels it.
  const controllers = useRef(new Map<string, AbortController>())
  const [pending, setPending] = useState<readonly PendingUpload[]>([])
  const [rejected, setRejected] = useState<readonly Rejection[]>([])
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    valueRef.current = value
  }, [value])

  const canAdd = upload !== undefined && !disabled && !readOnly
  const canRemove = !disabled && !readOnly

  useLayoutEffect(() => {
    const index = focusAfterRemove.current
    if (index === null) return
    focusAfterRemove.current = null
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-slot="file-remove"]') ?? []
    const target = buttons[Math.min(index, buttons.length - 1)] ?? addRef.current
    target?.focus()
  }, [value, pending])

  const nextKey = () => `${keyBase}-${(counter.current += 1)}`

  const updatePending = (key: string, update: (entry: PendingUpload) => PendingUpload) =>
    setPending(previous => previous.map(entry => (entry.key === key ? update(entry) : entry)))

  const startUpload = (file: File, key: string) => {
    if (!upload) return
    const controller = new AbortController()
    controllers.current.set(key, controller)
    const settled = () => controllers.current.delete(key)
    setPending(previous => [...previous.filter(entry => entry.key !== key), {key, file, status: 'uploading', progress: null}])
    const onProgress = (fraction: number) => {
      if (controller.signal.aborted || !Number.isFinite(fraction)) return
      const progress = Math.min(1, Math.max(0, fraction))
      updatePending(key, entry => (entry.progress !== null && Math.round(entry.progress * 100) === Math.round(progress * 100) ? entry : {...entry, progress}))
    }
    upload([file], {onProgress, signal: controller.signal}).then(
      stored => {
        settled()
        if (controller.signal.aborted) return
        setPending(previous => previous.filter(entry => entry.key !== key))
        const next = multiple ? [...valueRef.current, ...stored] : stored.slice(-1)
        valueRef.current = next
        onChange(next)
      },
      (error: unknown) => {
        settled()
        if (controller.signal.aborted) return
        const message = errorText(error) || l.uploadFailed
        updatePending(key, entry => ({...entry, status: 'error', progress: null, message}))
      },
    )
  }

  const cancelUpload = (key: string, index: number) => {
    controllers.current.get(key)?.abort()
    controllers.current.delete(key)
    dismissPending(key, index)
  }

  const addFiles = (chosen: readonly File[]) => {
    if (!canAdd || chosen.length === 0) return
    const files = multiple ? chosen : chosen.slice(0, 1)
    const rejections: Rejection[] = []
    for (const file of files) {
      if (!acceptsFile(file, accept)) {
        rejections.push({key: nextKey(), message: fillLabel(l.wrongType, {name: file.name})})
      } else if (maxSize !== undefined && file.size > maxSize) {
        rejections.push({key: nextKey(), message: fillLabel(l.tooLarge, {name: file.name, size: formatFileSize(maxSize, locale)})})
      } else {
        startUpload(file, nextKey())
      }
    }
    setRejected(rejections)
  }

  const removeFile = (index: number) => {
    focusAfterRemove.current = index
    const next = value.filter((_, position) => position !== index)
    valueRef.current = next
    onChange(next)
  }

  const dismissPending = (key: string, index: number) => {
    focusAfterRemove.current = index
    setPending(previous => previous.filter(entry => entry.key !== key))
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!canAdd) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setDragging(true)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!canAdd) return
    event.preventDefault()
    setDragging(false)
    addFiles(Array.from(event.dataTransfer.files))
  }

  const hasRows = value.length > 0 || pending.length > 0
  const describedBy = [ariaDescribedBy, rejected.length > 0 ? messagesId : undefined].filter(Boolean).join(' ') || undefined

  return (
    <div
      role="group"
      data-slot="file-field"
      data-invalid={invalid || undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel === undefined ? contextLabelId : undefined}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      className={cn('flex min-w-0 flex-col gap-2', disabled && 'opacity-50', className)}
    >
      {hasRows ? (
        <ul
          ref={listRef}
          className={cn('flex flex-col divide-y divide-border rounded-md border border-border bg-card', invalid && 'border-destructive')}
        >
          {value.map((file, index) => (
            <FileRow key={file.id} file={file} link={Link} locale={locale}>
              {canRemove && (
                <IconButton data-slot="file-remove" size="xs" aria-label={fillLabel(l.remove, {name: file.name})} title={fillLabel(l.remove, {name: file.name})} onClick={() => removeFile(index)}>
                  <CloseIcon />
                </IconButton>
              )}
            </FileRow>
          ))}
          {pending.map((entry, index) => (
            <li key={entry.key} data-slot="file-pending" data-status={entry.status} className="flex min-h-10 items-center gap-2 px-3 py-1.5">
              {entry.status === 'uploading' ? (
                <LoaderCircle className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
              ) : (
                <FileText className="size-4 shrink-0 text-destructive-text" aria-hidden="true" />
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span id={`${entry.key}-name`} className="body-sm truncate text-foreground">
                  {entry.file.name}
                </span>
                {entry.status === 'uploading' ? (
                  <span className="flex items-center gap-2">
                    <span role="status" className="caption shrink-0 text-muted-foreground">
                      {l.uploading}
                    </span>
                    {entry.progress !== null && (
                      <>
                        <span
                          role="progressbar"
                          aria-labelledby={`${entry.key}-name`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(entry.progress * 100)}
                          className="relative h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-secondary"
                        >
                          <span className="motion-move block h-full rounded-full bg-primary" style={{width: `${Math.round(entry.progress * 100)}%`}} />
                        </span>
                        <span className="caption shrink-0 tabular-nums text-muted-foreground" aria-hidden="true">
                          {formatPercent(entry.progress, {locale})}
                        </span>
                      </>
                    )}
                  </span>
                ) : (
                  <span role="alert" className="caption text-destructive-text">
                    {entry.message}
                  </span>
                )}
              </span>
              {entry.status === 'uploading' && (
                <IconButton data-slot="file-remove" size="xs" aria-label={fillLabel(l.cancel, {name: entry.file.name})} title={fillLabel(l.cancel, {name: entry.file.name})} onClick={() => cancelUpload(entry.key, value.length + index)}>
                  <CloseIcon />
                </IconButton>
              )}
              {entry.status === 'error' && (
                <>
                  <IconButton size="xs" aria-label={l.retry} title={l.retry} onClick={() => startUpload(entry.file, entry.key)}>
                    <RotateCw />
                  </IconButton>
                  <IconButton data-slot="file-remove" size="xs" aria-label={fillLabel(l.remove, {name: entry.file.name})} title={fillLabel(l.remove, {name: entry.file.name})} onClick={() => dismissPending(entry.key, value.length + index)}>
                    <CloseIcon />
                  </IconButton>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !canAdd && <p className="body-sm text-muted-foreground">{l.empty}</p>
      )}

      {rejected.length > 0 && (
        // The alert wraps the list: a `ul` keeps its list role, or its items stand outside a list.
        <div id={messagesId} role="alert">
          <ul className="flex flex-col gap-0.5">
            {rejected.map(entry => (
              <li key={entry.key} className="caption text-destructive-text">
                {entry.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {canAdd && (
        <div
          data-slot="file-drop"
          data-dragging={dragging || undefined}
          onDragOver={handleDragOver}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-dashed border-border px-3 py-2',
            'data-dragging:border-primary data-dragging:bg-primary/5',
            invalid && !hasRows && 'border-destructive',
          )}
        >
          {/* The label of a surrounding FormField points here and names the group; the button keeps its own name. */}
          <Button ref={addRef} id={id ?? contextId} type="button" variant="outline" size="sm" icon={Upload} aria-label={l.add} onClick={() => inputRef.current?.click()}>
            {l.add}
          </Button>
          <span className="caption text-muted-foreground">{l.drop}</span>
          <input
            ref={inputRef}
            type="file"
            data-slot="file-input"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            accept={accept}
            multiple={multiple}
            onChange={event => {
              addFiles(Array.from(event.target.files ?? []))
              event.target.value = ''
            }}
          />
        </div>
      )}
    </div>
  )
}

function FileRow({file, link: Link, locale, children}: {file: FieldFile; link: ActionLinkComponent; locale: string; children?: ReactNode}) {
  return (
    <li data-slot="file" className="flex min-h-10 items-center gap-2 px-3 py-1.5">
      <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="body-sm min-w-0 flex-1 truncate">
        {file.url ? (
          <Link href={file.url} className="text-foreground underline-offset-2 hover:underline focus-ring rounded-sm" target="_blank" rel="noopener noreferrer">
            {file.name}
          </Link>
        ) : (
          <span className="text-foreground">{file.name}</span>
        )}
      </span>
      {file.size !== undefined && <span className="caption shrink-0 tabular-nums text-muted-foreground">{formatFileSize(file.size, locale)}</span>}
      {children}
    </li>
  )
}
