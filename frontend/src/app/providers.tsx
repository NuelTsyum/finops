'use client'
import { QueryClient, QueryClientProvider, MutationCache, QueryCache } from '@tanstack/react-query'
import { useState } from 'react'
import { authApi, tokenStore } from '@/lib/api'

/**
 * Tangani 401 secara terpusat di React Query.
 * Lebih aman daripada interceptor Axios karena:
 * - Tidak memodifikasi objek request asli (tidak ada _retry mutation)
 * - Tidak menyentuh storage dari dalam interceptor
 * - Alur refresh transparan dan bisa di-test
 */
function buatQueryClient() {
  const redirectKeLogin = () => {
    tokenStore.clear()
    if (typeof window !== 'undefined') window.location.replace('/login')
  }

  const tanganiError = async (error: unknown) => {
    const status = (error as any)?.response?.status
    if (status === 401) {
      const tokenBaru = await authApi.refresh()
      if (!tokenBaru) redirectKeLogin()
      // React Query akan otomatis retry query yang gagal
    }
  }

  return new QueryClient({
    queryCache: new QueryCache({
      onError: tanganiError,
    }),
    mutationCache: new MutationCache({
      onError: tanganiError,
    }),
    defaultOptions: {
      queries: {
        retry: (failCount, error) => {
          // Jangan retry untuk 401/403/404
          const status = (error as any)?.response?.status
          if (status === 401 || status === 403 || status === 404) return false
          return failCount < 2
        },
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  })
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(buatQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}
