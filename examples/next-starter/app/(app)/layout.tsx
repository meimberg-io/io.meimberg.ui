import type { ReactNode } from 'react'
import { connection } from 'next/server'
import { Shell, type ShellNotification } from '../shell'

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Stands for the data an app loads for its frame on every request (counts, notifications, contexts). It makes the
// RSC row of the frame larger than about 3 KB, so React sends the page below it (`children`) as a row of its own
// that may arrive while the frame hydrates; `check-hydration.mjs` relies on that.
async function loadNotifications(): Promise<ShellNotification[]> {
  await connection()
  await wait(20)
  return Array.from({ length: 40 }, (_, index) => ({
    id: `notification-${index}`,
    title: `Notification ${index}: a request was assigned to you and waits for an answer`,
  }))
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const notifications = await loadNotifications()
  return <Shell notifications={notifications}>{children}</Shell>
}
