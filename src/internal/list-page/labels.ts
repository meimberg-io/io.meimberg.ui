export interface ListPageLabels {
  /** Title of the aside when the page names none. */
  aside: string
  /** Said by `ListPageSkeleton` while the list it stands for is loading. */
  loading: string
}

export const defaultListPageLabels: ListPageLabels = {
  aside: 'Breakdown',
  loading: 'Loading the list',
}
