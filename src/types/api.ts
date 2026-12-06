export interface PaginationMeta {
  total: number
  count: number
  per_page: number
  current_page: number
  total_pages: number
}

/** Collection envelope: `{ data: [...], meta: { paginate } }`. */
export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    paginate: PaginationMeta
  }
}

/** Single resource envelope: `{ data: {...} }`. */
export interface DataResponse<T> {
  data: T
}

/** `PanelAuthResource` payload returned by `POST /panel/auth/login`. */
export interface PanelAuthPayload {
  user: import('./panel').PanelUser
  token: string
}

/** Body of `api_success()` responses. */
export interface SuccessPayload {
  success: boolean
}
