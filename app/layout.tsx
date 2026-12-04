import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Control de Asistencia — Cursos de Belleza Exclusivos',
  description: 'Sistema integral de gestión, invitación personalizada y confirmación de asistencia por QR para cursos de belleza.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" className="h-full bg-slate-50">
      <body className={`${inter.className} min-h-full flex flex-col text-slate-800 antialiased`}>
        {children}
      </body>
    </html>
  )
}
