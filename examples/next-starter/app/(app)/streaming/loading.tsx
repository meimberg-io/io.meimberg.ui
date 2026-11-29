import { Page } from '@meimberg/ui'
import { Skeleton } from '@meimberg/ui/ui/skeleton'

export default function Loading() {
  return (
    <Page title="Streaming" description=" ">
      <Skeleton className="h-24 w-full" />
    </Page>
  )
}
