export interface ListPageLabels {
  /** Title of the aside when the page names none. */
  aside: string
  /** Name of the facet column and its sheet when the page names none. */
  facets: string
  /** Said by `ListPageSkeleton` while the list it stands for is loading. */
  loading: string
}

export const defaultListPageLabels: ListPageLabels = {
  aside: 'Breakdown',
  facets: 'Refine',
  loading: 'Loading the list',
}
