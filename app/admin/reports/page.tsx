'use client'
import Link from 'next/link'
import ReportsClient from '@/components/ReportsClient'
import { ArrowLeft } from 'lucide-react'

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-medium mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver al Dashboard
        </Link>
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
          Reportes Oficiales (RF-45 a RF-50)
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Asistencia por sesión/grupo, ocupación de aforos, grupos por marca, trazabilidad vendedor-cliente y certificados emitidos.
        </p>
      </div>

      <ReportsClient />
    </div>
  )
}
