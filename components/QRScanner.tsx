'use client'
import { useState, useEffect, useRef } from 'react'
import { scanSessionQR, getGroups } from '@/lib/data-service'
import { CourseGroup, AttendanceRecord, SessionQRPass } from '@/lib/types'
import { QrCode, CheckCircle2, AlertCircle, Camera, Sparkles, RefreshCw, Calendar } from 'lucide-react'

export default function QRScanner() {
  const [groups, setGroups] = useState<CourseGroup[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState('')
  const [manualToken, setManualToken] = useState('')
  const [result, setResult] = useState<{
    success: boolean
    message: string
    attendance?: AttendanceRecord
    pass?: SessionQRPass
  } | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [educatorId] = useState(() => {
    if (typeof window === 'undefined') return ''
    const storedUser = window.localStorage.getItem('sabama_user')
    if (!storedUser) return ''

    try {
      const user = JSON.parse(storedUser)
      return String(user.id_usuario || '')
    } catch {
      return ''
    }
  })
  const scannerRef = useRef<any>(null)

  useEffect(() => {
    const allGroups = getGroups().filter(g => !g.is_cancelled)
    setGroups(allGroups)
    if (allGroups.length > 0 && allGroups[0].sessions.length > 0) {
      setSelectedSessionId(allGroups[0].sessions[0].id)
    }
  }, [])

  // Start Camera with html5-qrcode
  async function startCamera() {
    setCameraError(null)
    setCameraActive(true)

    try {
      const { Html5QrcodeScanner } = await import('html5-qrcode')
      if (scannerRef.current) {
        try {
          await scannerRef.current.clear()
        } catch {}
      }

      const scanner = new Html5QrcodeScanner(
        'reader',
        { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1 },
        false
      )
      scannerRef.current = scanner

      scanner.render(
        (decodedText: string) => {
          void handleProcessDecoded(decodedText)
        },
        () => {}
      )
    } catch {
      setCameraError('No se pudo acceder a la cámara o no hay permisos concedidos en este navegador.')
      setCameraActive(false)
    }
  }

  function stopCamera() {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(() => {})
    }
    setCameraActive(false)
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {})
      }
    }
  }, [])

  async function handleProcessDecoded(text: string) {
    if (!selectedSessionId) {
      setResult({ success: false, message: 'Selecciona la sesión para registrar la asistencia.' })
      return
    }
    const res = await scanSessionQR(text.trim(), selectedSessionId, educatorId)
    setResult(res)
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!manualToken.trim()) return
    void handleProcessDecoded(manualToken)
    setManualToken('')
  }

  return (
    <div className="space-y-6">
      {/* Session selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Selecciona la Sesión / Día que se está Dictando (RF-32) *
          </label>
          <select
            value={selectedSessionId}
            onChange={e => setSelectedSessionId(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/20"
          >
            {groups.flatMap(g =>
              g.sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {g.group_code} — Día {s.day_number}: {s.module_title} ({s.date} de {s.start_time} a {s.end_time})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2 border-t border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-pink-600" />
              Lector de Código QR
            </h2>
            <p className="text-xs text-slate-500">
              Escanea el QR exclusivo del participante correspondiente a esta fecha.
            </p>
          </div>

          <div>
            {!cameraActive ? (
              <button
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 bg-pink-600 hover:bg-pink-700 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-sm transition"
              >
                <Camera className="w-4 h-4" />
                Activar Cámara
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 bg-slate-700 text-white font-medium text-xs px-4 py-2 rounded-xl transition"
              >
                Desactivar Cámara
              </button>
            )}
          </div>
        </div>

        {/* Camera container */}
        <div
          id="reader"
          className={`overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 ${
            cameraActive ? 'min-h-[280px]' : 'hidden'
          }`}
        />

        {cameraError && (
          <div className="bg-amber-50 text-amber-800 p-3 rounded-xl text-xs">
            {cameraError}
          </div>
        )}

        {/* Input manual */}
        <form onSubmit={handleManualSubmit} className="flex gap-2 pt-2">
          <input
            type="text"
            value={manualToken}
            onChange={e => setManualToken(e.target.value)}
            placeholder="Pegar token de QR o simular..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/20"
          />
          <button
            type="submit"
            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-4 py-2 rounded-xl transition"
          >
            Validar
          </button>
        </form>
      </div>

      {/* Result Card */}
      {result && (
        <div
          className={`p-5 rounded-2xl border shadow-sm transition ${
            result.success
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
              : 'bg-rose-50/80 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.success ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-6 h-6 text-rose-600 shrink-0" />
            )}
            <div className="space-y-1">
              <div className="font-bold text-sm leading-snug">{result.message}</div>
              {result.pass && (
                <div className="text-xs opacity-80">
                  Participante: <strong>{result.pass.participant_name}</strong> (C.C. {result.pass.participant_cedula}) · Grupo: {result.pass.group_code} · Día {result.pass.day_number}
                </div>
              )}
              <button
                onClick={() => setResult(null)}
                className="text-[11px] font-semibold underline pt-1 block opacity-75 hover:opacity-100"
              >
                Cerrar aviso
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulation tests */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-pink-600" />
          Simulación de Pruebas RF-32 & RF-34:
        </span>
        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          <button
            onClick={() => handleProcessDecoded('PASS_GRP-LOR-2026-01_D1_1020304050')}
            className="p-2.5 rounded-xl border border-emerald-100 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-900 font-semibold text-left transition"
          >
            ✓ Probar QR Válido Día 1 (Paola Gómez)
          </button>
          <button
            onClick={() => handleProcessDecoded('QR_INCORRECTO_DE_OTRO_GRUPO')}
            className="p-2.5 rounded-xl border border-rose-100 bg-rose-50/40 hover:bg-rose-50 text-rose-900 font-semibold text-left transition"
          >
            ✕ Probar QR Inválido o de otra fecha
          </button>
        </div>
      </div>
    </div>
  )
}
