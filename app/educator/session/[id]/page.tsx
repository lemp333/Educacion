'use client'
import { useState, useEffect, use, useRef, useCallback } from 'react'
import type { Html5QrcodeScanner } from 'html5-qrcode'
import Link from 'next/link'
import {
  syncFromDatabase,
  getSessionDetails,
  scanSessionQR,
  registerManualAttendance,
  getSessionAttendanceRoster,
} from '@/lib/data-service'
import { CourseGroup, CourseSession, AttendanceRecord, SessionQRPass, Enrollment } from '@/lib/types'
import {
  ArrowLeft,
  Camera,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  FileEdit,
  Sparkles,
} from 'lucide-react'

export default function EducatorSessionPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: sessionId } = use(params)
  const [currentEducatorId] = useState(() => {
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

  const [session, setSession] = useState<CourseSession | null>(null)
  const [group, setGroup] = useState<CourseGroup | null>(null)
  const [loadingSession, setLoadingSession] = useState(true)
  const [sessionLoadError, setSessionLoadError] = useState('')
  const [reloadSession, setReloadSession] = useState(0)
  const [manualToken, setManualToken] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [scanResult, setScanResult] = useState<{
    success: boolean
    message: string
    attendance?: AttendanceRecord
    pass?: SessionQRPass
  } | null>(null)

  // Manual Attendance modal state (RF-35)
  const [showManualModal, setShowManualModal] = useState(false)
  const [manualParticipantId, setManualParticipantId] = useState('')
  const [manualJustification, setManualJustification] = useState('')
  const [manualError, setManualError] = useState('')

  // Roster state (RF-36)
  const [roster, setRoster] = useState<{
    totalEnrolled: number
    presentCount: number
    absentCount: number
    attendees: Array<{ enrollment: Enrollment; attendance: AttendanceRecord }>
    absents: Enrollment[]
  } | null>(null)

  const scannerRef = useRef<Html5QrcodeScanner | null>(null)

  const applySessionDetails = useCallback((details: { session: CourseSession; group: CourseGroup }) => {
    setSession(details.session)
    setGroup(details.group)
    setRoster(getSessionAttendanceRoster(details.session.id, details.group.id))
    setSessionLoadError('')
  }, [])

  const refreshData = useCallback(() => {
    void syncFromDatabase()
      .then(() => getSessionDetails(sessionId))
      .then(applySessionDetails)
      .catch(error => {
        console.error('Error actualizando la sesión de asistencia:', error)
        setSessionLoadError('No se pudo actualizar la sesión. Verifica tu conexión e inténtalo de nuevo.')
      })
  }, [applySessionDetails, sessionId])

  useEffect(() => {
    let active = true
    syncFromDatabase()
      .then(() => getSessionDetails(sessionId))
      .then(details => {
        if (active) applySessionDetails(details)
      })
      .catch(error => {
        if (!active) return
        console.error('Error cargando la sesión para escanear asistencia:', error)
        setSessionLoadError('No se pudo cargar la sesión. Verifica tu conexión e inténtalo de nuevo.')
        setSession(null)
        setGroup(null)
        setRoster(null)
      })
      .finally(() => {
        if (active) setLoadingSession(false)
      })
    return () => {
      active = false
    }
  }, [applySessionDetails, reloadSession, sessionId])

  // Camera integration
  async function startCamera() {
    setCameraError(null)
    if (!window.isSecureContext) {
      setCameraError('Para usar la cámara desde el celular, abre esta página con una dirección HTTPS. Los navegadores bloquean la cámara en conexiones HTTP.')
      return
    }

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
          void handleProcessQR(decodedText)
        },
        () => {}
      )
    } catch {
      setCameraError('No se pudo acceder a la cámara en este dispositivo.')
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

  async function handleProcessQR(tokenText: string) {
    if (!session) return
    const res = await scanSessionQR(tokenText.trim(), session.id, currentEducatorId)
    setScanResult(res)
    if (res.success) refreshData()
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!manualToken.trim()) return
    void handleProcessQR(manualToken)
    setManualToken('')
  }

  function handleSaveManualJustified(e: React.FormEvent) {
    e.preventDefault()
    if (!session || !manualParticipantId) return
    setManualError('')

    const res = registerManualAttendance(
      manualParticipantId,
      session.id,
      currentEducatorId,
      manualJustification
    )

    if (!res.success) {
      setManualError(res.message)
      return
    }

    setScanResult({
      success: true,
      message: res.message,
      attendance: res.attendance,
    })
    setShowManualModal(false)
    setManualJustification('')
    setManualParticipantId('')
    refreshData()
  }

  if (loadingSession) {
    return <div className="py-16 text-center text-sm text-zinc-500">Cargando la sesión...</div>
  }

  if (!session || !group) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-zinc-500">
          {sessionLoadError || 'Sesión no encontrada. Actualiza el cronograma y vuelve a intentarlo.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setSessionLoadError('')
            setLoadingSession(true)
            setReloadSession(value => value + 1)
          }}
          className="mx-auto block text-zinc-800 font-bold text-xs hover:underline"
        >
          Reintentar
        </button>
        <Link href="/educator" className="text-zinc-800 font-bold text-xs hover:underline">
          ← Volver al listado
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <Link
          href="/educator"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-medium mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a mis sesiones
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-zinc-700 bg-zinc-100 px-2.5 py-0.5 rounded-md">
                {group.group_code} · Día {session.day_number}
              </span>
              <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
                {session.module_title}
              </h1>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Curso: <strong>{group.course_name}</strong> ({group.brand_name}) · Fecha: {session.date} ({session.start_time} - {session.end_time}) · {session.location}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowManualModal(true)}
              className="inline-flex items-center gap-1.5 bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700 font-semibold text-xs px-3.5 py-2 rounded-xl transition"
            >
              <FileEdit className="w-4 h-4 text-zinc-600" />
              Asistencia Manual (RF-35)
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Scanner & Live Rosters */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: QR Scanner & Test Simulation */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-zinc-600" />
                Escaneo de Código QR en Puerta
              </h2>

              {!cameraActive ? (
                <button
                  onClick={startCamera}
                  className="bg-black hover:bg-zinc-800 text-white font-semibold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition"
                >
                  <Camera className="w-4 h-4" />
                  Activar Cámara
                </button>
              ) : (
                <button
                  onClick={stopCamera}
                  className="bg-zinc-700 text-white font-semibold text-xs px-3 py-2 rounded-xl transition"
                >
                  Desactivar Cámara
                </button>
              )}
            </div>

            <div
              id="reader"
              className={`overflow-hidden rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 ${
                cameraActive ? 'min-h-[280px]' : 'hidden'
              }`}
            />

            <p className="mb-3 text-xs text-zinc-500">
              Escanea el QR principal del cliente. Se registrará la asistencia de todos sus participantes inscritos para esta sesión.
            </p>

            {cameraError && (
              <div className="bg-amber-50 text-amber-800 p-3 rounded-xl text-xs mb-3">
                {cameraError}
              </div>
            )}

            {/* Input manual */}
            <form onSubmit={handleManualSubmit} className="flex gap-2 pt-2">
              <input
                type="text"
                value={manualToken}
                onChange={e => setManualToken(e.target.value)}
                placeholder="Pegar o escribir código QR..."
                className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30 focus:border-zinc-400"
              />
              <button
                type="submit"
                className="bg-zinc-900 hover:bg-black text-white font-semibold text-xs px-4 py-2 rounded-xl transition"
              >
                Validar
              </button>
            </form>
          </div>

          {/* Feedback Card (RF-34) */}
          {scanResult && (
            <div
              className={`p-5 rounded-2xl border shadow-sm transition ${
                scanResult.success
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : 'bg-red-50/80 border-red-200 text-red-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {scanResult.success ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-red-600 shrink-0" />
                )}
                <div className="space-y-1">
                  <div className="font-bold text-sm leading-snug">{scanResult.message}</div>
                  {scanResult.pass && (
                    <div className="text-xs opacity-80">
                      Participante: <strong>{scanResult.pass.participant_name}</strong> (C.C. {scanResult.pass.participant_cedula}) · Grupo: {scanResult.pass.group_code} · Día {scanResult.pass.day_number}
                    </div>
                  )}
                  <button
                    onClick={() => setScanResult(null)}
                    className="text-[11px] font-semibold underline pt-1 block opacity-75 hover:opacity-100"
                  >
                    Cerrar aviso
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick Simulation Buttons for Testing RF-32, RF-34 */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-sm space-y-3">
            <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-zinc-500" />
              Simulador de Escaneo Rápido (1 Clic):
            </span>
            <p className="text-[11px] text-zinc-400">
              Prueba los tres casos de validación del RF-32 y RF-34:
            </p>

            <div className="space-y-2">
              <button
                onClick={() => handleProcessQR(`PASS_${group.group_code}_D${session.day_number}_1020304050`)}
                className="w-full text-left p-2.5 rounded-xl border border-emerald-100 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold flex items-center justify-between transition"
              >
                <span>✅ QR Válido del Día {session.day_number} (Paola Andrea Gómez)</span>
                <span className="text-[10px] bg-emerald-200 px-2 py-0.5 rounded">Probar</span>
              </button>

              <button
                onClick={() => handleProcessQR(`PASS_${group.group_code}_D99_INCORRECTO`)}
                className="w-full text-left p-2.5 rounded-xl border border-amber-100 bg-amber-50/40 hover:bg-amber-50 text-amber-900 text-xs font-semibold flex items-center justify-between transition"
              >
                <span>⚠️ QR de Otro Día/Módulo (Validar Rechazo RF-34)</span>
                <span className="text-[10px] bg-amber-200 px-2 py-0.5 rounded">Probar</span>
              </button>

              <button
                onClick={() => handleProcessQR('QR_FALSO_INEXISTENTE_XYZ')}
                className="w-full text-left p-2.5 rounded-xl border border-zinc-200 bg-zinc-50/40 hover:bg-zinc-100 text-zinc-700 text-xs font-semibold flex items-center justify-between transition"
              >
                <span>❌ QR Inválido o Falso (RF-34)</span>
                <span className="text-[10px] bg-zinc-200 px-2 py-0.5 rounded">Probar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Roster (Asistentes y Ausentes RF-36) */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-100">
              <div>
                <h2 className="text-base font-bold text-zinc-900">
                  Control de Asistencia de la Sesión
                </h2>
                <p className="text-xs text-zinc-400">
                  RF-36: Lista en vivo de asistentes y ausentes
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold text-zinc-700">
                  {roster?.presentCount} / {roster?.totalEnrolled} presentes
                </span>
                <span className="block text-[10px] text-zinc-400">
                  {roster?.absentCount} ausentes
                </span>
              </div>
            </div>

            {/* Attendees list */}
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block mb-2">
                  ✓ Asistieron ({roster?.presentCount})
                </span>
                <div className="space-y-2">
                  {roster?.attendees && roster.attendees.length > 0 ? (
                    roster.attendees.map(({ enrollment, attendance }) => (
                      <div
                        key={attendance.id}
                        className="p-3 rounded-xl bg-emerald-50/40 border border-emerald-100 text-xs flex items-center justify-between"
                      >
                        <div>
                          <span className="font-bold text-zinc-900 block">
                            {attendance.participant_name}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            C.C. {attendance.participant_cedula} · Salón: {enrollment.client_name}
                          </span>
                          {attendance.is_manual && (
                            <span className="text-[10px] text-amber-700 font-semibold block mt-0.5">
                              Manual: {attendance.justification}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full font-bold">
                          {new Date(attendance.scanned_at).toLocaleTimeString('es-CO', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-zinc-400 italic p-3 bg-zinc-50 rounded-xl">
                      Aún no hay participantes registrados en esta sesión.
                    </div>
                  )}
                </div>
              </div>

              {/* Absents list */}
              <div>
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-2">
                  Ausentes / Pendientes por Llegar ({roster?.absentCount})
                </span>
                <div className="space-y-2">
                  {roster?.absents && roster.absents.length > 0 ? (
                    roster.absents.map(enr => (
                      <div
                        key={enr.id}
                        className="p-3 rounded-xl bg-zinc-50 border border-zinc-100 text-xs flex items-center justify-between"
                      >
                        <div>
                          <span className="font-semibold text-zinc-800 block">
                            {enr.participant_name}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            C.C. {enr.participant_cedula} · Salón: {enr.client_name}
                          </span>
                        </div>
                        <button
                          onClick={() => {
                            setManualParticipantId(enr.id)
                            setShowManualModal(true)
                          }}
                          className="text-[11px] font-semibold text-zinc-700 hover:text-black hover:underline"
                        >
                          Registrar Manual
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-emerald-700 font-semibold p-3 bg-emerald-50 rounded-xl">
                      ¡Todos los participantes inscritos están presentes!
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RF-35: Manual Attendance Modal with Justification */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-zinc-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-zinc-900">
                Registro Manual de Asistencia (RF-35)
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Utiliza esta opción cuando la cámara o el teléfono del participante no permitan escanear el código QR. La justificación quedará registrada en auditoría.
              </p>
            </div>

            {manualError && (
              <div className="bg-red-50 text-red-700 p-3 rounded-xl text-xs font-medium">
                {manualError}
              </div>
            )}

            <form onSubmit={handleSaveManualJustified} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1">
                  Selecciona Participante *
                </label>
                <select
                  required
                  value={manualParticipantId}
                  onChange={e => setManualParticipantId(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
                >
                  <option value="">Seleccionar participante ausente...</option>
                  {roster?.absents.map(enr => (
                    <option key={enr.id} value={enr.id}>
                      {enr.participant_name} (C.C. {enr.participant_cedula}) — {enr.client_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1">
                  Justificación Obligatoria *
                </label>
                <textarea
                  required
                  rows={3}
                  value={manualJustification}
                  onChange={e => setManualJustification(e.target.value)}
                  placeholder="Ej. Falla de batería en celular de la asistente, se verificó físicamente con documento de identidad original."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-black hover:bg-zinc-800 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-sm transition"
                >
                  Guardar Asistencia con Justificación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
