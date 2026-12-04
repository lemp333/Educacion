import QRScanner from '@/components/QRScanner'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'

export default function AdminScanPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-medium mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver al Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
            Control de Asistencia en Puerta
          </h1>
          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            Anti-Duplicados
          </span>
        </div>
        <p className="text-xs text-zinc-500 mt-1">
          Escanea el código QR exclusivo generado para cada invitado o asistente delegado.
        </p>
      </div>

      <QRScanner />
    </div>
  )
}
