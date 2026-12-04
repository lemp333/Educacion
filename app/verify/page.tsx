'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { verifyCertificate } from '@/lib/data-service'
import { Certificate } from '@/lib/types'
import { ShieldCheck, Award, AlertTriangle, CheckCircle2, Search, ArrowLeft, Printer, Sparkles } from 'lucide-react'

function VerifyContent() {
  const searchParams = useSearchParams()
  const [code, setCode] = useState('')
  const [result, setResult] = useState<{ isValid: boolean; certificate?: Certificate; reason?: string } | null>(null)

  useEffect(() => {
    const queryCode = searchParams.get('code')
    if (queryCode) {
      setCode(queryCode)
      setResult(verifyCertificate(queryCode))
    }
  }, [searchParams])

  function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setResult(verifyCertificate(code))
  }

  return (
    <div className="min-h-screen bg-zinc-100 py-12 px-4 flex flex-col items-center justify-center font-sans text-zinc-900">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al inicio
          </Link>
          <div className="h-12 w-12 rounded-2xl bg-black mx-auto flex items-center justify-center text-white shadow-md">
            <Award className="w-6 h-6" />
          </div>
      
        </div>

        {/* Verification Form */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-200 shadow-md">
          <form onSubmit={handleVerify} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Ingresa el código único (Ej. CERT-2026-ALFA-88102)"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-3 pl-10 pr-4 text-xs font-mono uppercase font-bold focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
            <button
              type="submit"
              className="bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-2xl transition shrink-0"
            >
              Consultar
            </button>
          </form>
        </div>

        {/* Result View */}
        {result && (
          <div>
            {result.isValid && result.certificate ? (
              /* Authentic Certificate Card */
              <div className="bg-white rounded-3xl border-4 border-double border-zinc-300 p-8 sm:p-10 shadow-2xl text-center space-y-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider px-6 py-1 rounded-bl-2xl flex items-center gap-1 shadow-sm">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Certificado Válido & Auténtico
                </div>

                <div className="space-y-1 pt-4">
                  <span className="text-[10px] font-black tracking-widest text-zinc-400 uppercase">
                    República de Colombia · SABAMA EDUCACIÓN
                  </span>
                  <h2 className="text-xl font-black text-black">
                    Certificado de Aprobación
                  </h2>
                </div>

                <div className="space-y-2 py-4 border-y border-zinc-200">
                  <span className="text-xs text-zinc-500">Se certifica formalmente que:</span>
                  <h3 className="text-2xl font-black text-black tracking-tight">
                    {result.certificate.participant_name}
                  </h3>
                  <span className="text-xs font-mono font-bold text-zinc-600 block">
                    Identificado con C.C. {result.certificate.participant_cedula}
                  </span>
                </div>

                <div className="space-y-2">
                  <span className="text-xs text-zinc-500">Completó con éxito el programa académico:</span>
                  <h4 className="text-lg font-black text-black">
                    {result.certificate.course_name}
                  </h4>
                  <span className="text-xs font-bold text-zinc-600 bg-zinc-100 px-3 py-1 rounded-full inline-block">
                    {result.certificate.brand_name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 text-xs text-zinc-600 border-t border-zinc-100">
                  <div>
                    <span className="text-zinc-400 block text-[10px] uppercase font-bold">Código de Registro</span>
                    <span className="font-mono font-bold text-black">{result.certificate.certificate_code}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 block text-[10px] uppercase font-bold">Fecha de Expedición</span>
                    <span className="font-mono font-bold text-black">{result.certificate.issue_date}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-600 hover:text-black border border-zinc-200 px-4 py-2 rounded-xl hover:bg-zinc-50 transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Imprimir / Guardar Copia en PDF
                  </button>
                </div>
              </div>
            ) : (
              /* Invalid or Revoked Certificate Card */
              <div className="bg-white rounded-3xl border border-red-200 p-8 text-center space-y-4 shadow-xl">
                <div className="h-12 w-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-red-900">
                    Certificado No Válido o Anulado
                  </h3>
                  <p className="text-xs text-red-700 mt-2 max-w-md mx-auto">
                    {result.reason ||
                      'El código ingresado no coincide con ningún registro emitido o fue revocado por auditoría técnica.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-zinc-400">Cargando validador...</div>}>
      <VerifyContent />
    </Suspense>
  )
}
