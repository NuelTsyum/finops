'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { tokenStore } from '@/lib/api'

export default function RootPage() {
  const router = useRouter()
  useEffect(() => {
    // Cek token di memori — jika tidak ada, arahkan ke login
    const token = tokenStore.get()
    router.replace(token ? '/dashboard' : '/login')
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-cyan-DEFAULT border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
