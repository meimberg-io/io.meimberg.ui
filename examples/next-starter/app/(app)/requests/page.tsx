import { Suspense } from 'react'
import { connection } from 'next/server'
import { RequestsList } from './requests-list'
import { listRequests } from './store'

// The rows come from the store on every request, so a change on the record page shows here. `useUrlCollection`
// reads the query string, so the list renders on the client inside the boundary.
export default async function RequestsPage() {
  await connection()
  return (
    <Suspense>
      <RequestsList rows={listRequests()} />
    </Suspense>
  )
}
