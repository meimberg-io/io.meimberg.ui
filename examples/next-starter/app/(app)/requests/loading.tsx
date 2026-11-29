import { ListPageSkeleton } from '@meimberg/ui'

// What the route shows while the server reads the requests: the list page with its zones as placeholders, so the
// list replaces it without a jump. The skeleton holds no state and renders here, in a server component.
export default function Loading() {
  return (
    <ListPageSkeleton
      title="Anfragen"
      description="Client-Betrieb: Ansicht, Filter, Suche und Sortierung stehen in der Adresse. Eine Zeile ist ein Verweis auf die Anfrage."
      views={3}
      columns={6}
    />
  )
}
