import type { Metadata } from 'next'
import './globals.css'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: 'FinOps OS — AI Financial Terminal',
  description: 'Bloomberg-style AI-powered Financial Operating System',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <body className="bg-void text-text-primary antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
