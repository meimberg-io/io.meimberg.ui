import { Suspense } from 'react'
import { RequestsList } from './requests-list'

// `useUrlCollection` reads the query string, so the list renders on the
// client; the boundary lets Next prerender the rest of the page.
export default function RequestsPage() {
  return (
    <Suspense>
      <RequestsList />
    </Suspense>
  )
}
