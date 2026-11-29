'use client'

// Kbd — a keyboard shortcut as the platform prints it: one key cap per key,
// `mod+k` as ⌘ K on macOS and Ctrl K elsewhere. The caps are `<kbd>` inside a
// `<kbd>`, the markup HTML gives a key combination.

import type {HTMLAttributes} from 'react'
import {useMacPlatform} from '../hooks/use-mac-platform'
import {cn} from '../lib/cn'
import {shortcutKeys} from '../lib/shortcut'

export interface KbdProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The shortcut in the notation of an `Action`: `mod+k`, `shift+enter`, `j`, `?`. */
  shortcut: string
  /** `default` stands on a surface; `quiet` beside the text of a menu item or a list entry. Default `default`. */
  variant?: 'default' | 'quiet'
}

const CAP_CLASS = {
  default: 'min-w-5 rounded border border-border bg-surface-1 px-1 text-foreground shadow-[inset_0_-1px_0_var(--border)]',
  quiet: 'min-w-4 rounded px-0.5 text-muted-foreground',
}

export function Kbd({shortcut, variant = 'default', className, ...rest}: KbdProps) {
  const mac = useMacPlatform()
  return (
    <kbd data-slot="kbd" className={cn('inline-flex shrink-0 items-center gap-0.5 font-sans', className)} {...rest}>
      {shortcutKeys(shortcut, mac).map((key, index) => (
        <kbd key={index} className={cn('inline-flex h-5 items-center justify-center caption font-medium leading-none', CAP_CLASS[variant])}>
          {key}
        </kbd>
      ))}
    </kbd>
  )
}
