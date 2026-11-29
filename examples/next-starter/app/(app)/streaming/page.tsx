// Integration check for streamed rendering inside the AppShell, loaded by
// `check-hydration.mjs`: the route has a `loading.tsx`, the page awaits data
// before it renders, and each section streams in its own Suspense boundary. The
// delays vary per request so that boundaries resolve in different orders and at
// different moments of hydration.

import { Suspense } from 'react'
import { connection } from 'next/server'
import { Page } from '@meimberg/ui'
import { Skeleton } from '@meimberg/ui/ui/skeleton'

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min))

async function Section({ index }: { index: number }) {
  await wait(between(50, 500))
  return (
    <section className="rounded-md border border-border p-4">
      <h2 className="heading-3">Section {index}</h2>
      <p className="body text-muted-foreground">Streamed from the server.</p>
    </section>
  )
}

export default async function StreamingPage() {
  await connection()
  await wait(between(200, 700))
  return (
    <Page title="Streaming" description="Route with loading.tsx and streamed sections.">
      <div className="space-y-3">
        {[1, 2, 3, 4].map(index => (
          <Suspense key={index} fallback={<Skeleton className="h-20 w-full" />}>
            <Section index={index} />
          </Suspense>
        ))}
      </div>
    </Page>
  )
}
