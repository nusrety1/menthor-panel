import { QueryClient } from '@tanstack/react-query'
import axios from 'axios'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        // Client errors (401/403/404/422) are not worth retrying.
        if (axios.isAxiosError(error)) {
          const status = error.response?.status

          if (status && status >= 400 && status < 500) {
            return false
          }
        }

        return failureCount < 2
      },
    },
  },
})
