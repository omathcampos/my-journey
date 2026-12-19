import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'My Journey',
  description: 'Metas, hábitos e evolução contínua.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#2563eb' }

// Sets the theme before first paint to avoid a flash.
const THEME_SCRIPT = `try{var t=localStorage.getItem('journey.theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
