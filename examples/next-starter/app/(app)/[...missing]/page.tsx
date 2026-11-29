import { notFound } from 'next/navigation'

// Every address no route of the app takes lands here, below the layout of the frame, so the frame's `not-found.tsx`
// answers it with a 404 inside the frame instead of the bare page of the root.
export default function Missing() {
  notFound()
}
