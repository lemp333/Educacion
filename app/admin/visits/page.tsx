'use client'
import { useState, useEffect } from 'react'
import { fetchTechnicalVisits, approveTechnicalVisit, rejectTechnicalVisit, getUsers } from '@/lib/data-service'
import { TechnicalVisitRequest, UserProfile } from '@/lib/types'
import { ClipboardList, CheckCircle2, XCircle, Clock, Calendar, User, MapPin, AlertCircle, FileText, ArrowRight } from 'lucide-react'

export default function AdminTechnicalVisitsPage() {
  const [solicitudes, setSolicitudes] = useState<TechnicalVisitRequest[]>([])
  const [educadores, setEducadores] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; success: boolean } | null>(null)
  const [filterEstado, setFilterEstado] = useState<string>('pendiente')

  // Modals state
  const [modifyingSol, setModifyingSol] = useState<TechnicalVisitRequest | null>(null)
  const [modFecha, setModFecha] = useState('')
  const [modHoraInicio, setModHoraInicio] = useState('')
  const [modHoraFin, setModHoraFin] = useState('')
  const [modEducadorId, setModEducadorId] = useState<number | ''>('')

  const [rejectingSol, setRejectingSol] = useState<TechnicalVisitRequest | null>(null)
  const [motivoRechazo, setMotivoRechazo] = useState('')

  useEffect(() => {
    loadData()
  }, [filterEstado])

  async function loadData() {
    try {
      const list = await fetchTechnicalVisits(filterEstado !== 'all' ? { estado: filterEstado } : {})
      setSolicitudes(list)
      const users = getUsers()
      setEducadores(users.filter(u => u.role === 'educator' && u.is_active))
    } catch (e) {
      console.error(e)
    }
  }

  function openApproveModal(sol: TechnicalVisitRequest) {
    setModifyingSol(sol)
    setModFecha(sol.fecha_visita ? sol.fecha_visita.split('T')[0] : '')
    setModHoraInicio(sol.hora_inicio ? sol.hora_inicio.slice(0, 5) : '09:00')
    setModHoraFin(sol.hora_fin ? sol.hora_fin.slice(0, 5) : '12:00')
    setModEducadorId(sol.id_educador)
  }

  async function handleApproveSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!modifyingSol) return
    setLoading(true)
    setFeedback(null)

    try {
      await approveTechnicalVisit(modifyingSol.id_solicitud, {
        fecha_visita: modFecha,
        hora_inicio: modHoraInicio,
        hora_fin: modHoraFin,
        id_educador: Number(modEducadorId),
        id_administrador: 1 // default admin
      })
      setFeedback({ text: 'Solicitud aprobada con éxito. Ya figura en el cronograma del educador.', success: true })
      setModifyingSol(null)
      await loadData()
    } catch (err: any) {
      setFeedback({ text: err.message || 'Error al aprobar solicitud.', success: false })
    } finally {
      setLoading(false)
      setTimeout(() => setFeedback(null), 5000)
    }
  }

  async function handleRejectSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!rejectingSol || !motivoRechazo.trim()) return
    setLoading(true)
    setFeedback(null)

    try {
      await rejectTechnicalVisit(rejectingSol.id_solicitud, motivoRechazo.trim(), 1)
      setFeedback({ text: 'Solicitud rechazada y motivo registrado en el historial.', success: true })
      setRejectingSol(null)
      setMotivoRechazo('')
      await loadData()
    } catch (err: any) {
      setFeedback({ text: err.message || 'Error al rechazar solicitud.', success: false })
    } finally {
      setLoading(false)
      setTimeout(() => setFeedback(null), 5000)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-950 tracking-tight">
            Solicitudes de Visitas Técnicas Comerciales
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Revisión, reasignación de fecha/educador y aprobación centralizada para integración al cronograma.
          </p>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${feedback.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {feedback.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Filtro por estado */}
      <div className="flex items-center gap-2">
        {['pendiente', 'aprobada', 'rechazada', 'all'].map(st => (
          <button
            key={st}
            onClick={() => setFilterEstado(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition uppercase tracking-wider ${
              filterEstado === st
                ? 'bg-black text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            {st === 'all' ? 'Todas' : st}
          </button>
        ))}
      </div>

      {/* Grid de Solicitudes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {solicitudes.map(sol => (
          <div
            key={sol.id_solicitud}
            className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4 hover:shadow-sm transition flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-black bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                  {sol.marca_nombre || 'Marca Sabama'}
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                    sol.estado === 'aprobada'
                      ? 'bg-emerald-100 text-emerald-800'
                      : sol.estado === 'rechazada'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-zinc-100 text-zinc-800 border border-zinc-300'
                  }`}
                >
                  {sol.estado}
                </span>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-zinc-950 leading-tight">
                  {sol.actividad}
                </h3>
                <span className="text-xs text-zinc-600 font-semibold block mt-0.5">
                  Acción Técnica: {sol.accion_tecnica}
                </span>
              </div>

              <div className="p-3 bg-zinc-50 rounded-xl space-y-1.5 text-xs border border-zinc-100">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 text-[11px]">Cliente / Salón:</span>
                  <span className="font-bold text-zinc-900">{sol.cliente_nombre}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 text-[11px]">Teléfono:</span>
                  <span className="text-zinc-700">{sol.cliente_telefono || 'No registrado'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 text-[11px]">Dirección:</span>
                  <span className="text-zinc-800 font-medium text-right max-w-[200px] truncate">{sol.direccion_cliente}</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-zinc-200/60">
                  <span className="text-zinc-500 text-[11px]">Comercial Solicitante:</span>
                  <span className="font-semibold text-zinc-900">{sol.comercial_nombre}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-zinc-50 rounded-lg border border-zinc-100">
                  <span className="text-[10px] text-zinc-400 block uppercase font-bold">Fecha Solicitada</span>
                  <span className="font-bold text-zinc-900 flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                    {sol.fecha_visita ? sol.fecha_visita.split('T')[0] : ''}
                  </span>
                </div>
                <div className="p-2.5 bg-zinc-50 rounded-lg border border-zinc-100">
                  <span className="text-[10px] text-zinc-400 block uppercase font-bold">Horario</span>
                  <span className="font-bold text-zinc-900 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-zinc-500" />
                    {sol.hora_inicio?.slice(0, 5)} - {sol.hora_fin?.slice(0, 5)}
                  </span>
                </div>
              </div>

              <div className="text-xs">
                <span className="text-[10px] text-zinc-400 block uppercase font-bold">Educador Solicitado:</span>
                <span className="font-bold text-zinc-900">{sol.educador_nombre}</span>
              </div>

              {sol.lineas && sol.lineas.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-400 block uppercase font-bold">Líneas a Presentar:</span>
                  <div className="flex flex-wrap gap-1">
                    {sol.lineas.map((l: any, idx: number) => (
                      <span key={l.id_linea || l.id || idx} className="text-[10px] font-semibold bg-white border border-zinc-300 text-zinc-800 px-2 py-0.5 rounded">
                        {l.nombre || l.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {sol.observaciones && (
                <div className="text-xs bg-zinc-50 p-2.5 rounded-lg border border-zinc-100 text-zinc-600 italic">
                  &ldquo;{sol.observaciones}&rdquo;
                </div>
              )}

              {sol.estado === 'rechazada' && sol.motivo_rechazo && (
                <div className="text-xs bg-red-50 p-3 rounded-lg border border-red-200 text-red-800">
                  <strong>Motivo de rechazo:</strong> {sol.motivo_rechazo}
                </div>
              )}
            </div>

            {/* Acciones de Aprobación / Rechazo (Solo si está pendiente) */}
            {sol.estado === 'pendiente' && (
              <div className="pt-3 border-t border-zinc-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => {
                    setRejectingSol(sol)
                    setMotivoRechazo('')
                  }}
                  className="px-3 py-1.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold transition flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Rechazar
                </button>
                <button
                  onClick={() => openApproveModal(sol)}
                  className="px-4 py-1.5 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold transition shadow-sm flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Revisar y Aprobar
                </button>
              </div>
            )}
          </div>
        ))}

        {solicitudes.length === 0 && (
          <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-zinc-200 text-zinc-500 text-xs">
            No se registran solicitudes de visitas técnicas en esta categoría.
          </div>
        )}
      </div>

      {/* Modal para Modificar Fecha/Educador y Aprobar (Punto 5) */}
      {modifyingSol && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div>
              <h2 className="text-lg font-black text-zinc-950">Aprobar Visita Técnica</h2>
              <p className="text-xs text-zinc-500">
                Puedes ajustar la fecha, horario o el educador asignado antes de confirmar la aprobación.
              </p>
            </div>

            <form onSubmit={handleApproveSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Educador Asignado *
                </label>
                <select
                  value={modEducadorId}
                  onChange={e => setModEducadorId(Number(e.target.value))}
                  required
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-black font-semibold"
                >
                  {educadores.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.full_name} ({e.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Fecha de la Visita *
                </label>
                <input
                  type="date"
                  value={modFecha}
                  onChange={e => setModFecha(e.target.value)}
                  required
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-black font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Hora Inicio *
                  </label>
                  <input
                    type="time"
                    value={modHoraInicio}
                    onChange={e => setModHoraInicio(e.target.value)}
                    required
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Hora Fin *
                  </label>
                  <input
                    type="time"
                    value={modHoraFin}
                    onChange={e => setModHoraFin(e.target.value)}
                    required
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div className="p-3 bg-zinc-50 rounded-xl text-zinc-600 text-[11px] border border-zinc-200">
                Al confirmar, la actividad se publicará automáticamente en el cronograma del educador y quedará bloqueada en su agenda.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setModifyingSol(null)}
                  className="px-3.5 py-2 rounded-xl border border-zinc-300 text-zinc-700 font-bold hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-xl bg-black hover:bg-zinc-800 text-white font-bold shadow-sm disabled:opacity-50"
                >
                  {loading ? 'Aprobando...' : 'Confirmar Aprobación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para Rechazar con Motivo Obligatorio */}
      {rejectingSol && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div>
              <h2 className="text-lg font-black text-red-600">Rechazar Solicitud de Visita</h2>
              <p className="text-xs text-zinc-500">
                Debes especificar el motivo del rechazo. El comercial deberá generar una nueva solicitud desde cero si desea reprogramar.
              </p>
            </div>

            <form onSubmit={handleRejectSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Motivo de Rechazo *
                </label>
                <textarea
                  value={motivoRechazo}
                  onChange={e => setMotivoRechazo(e.target.value)}
                  rows={3}
                  required
                  placeholder="Ej: No hay disponibilidad técnica en la zona para la fecha solicitada..."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setRejectingSol(null)}
                  className="px-3.5 py-2 rounded-xl border border-zinc-300 text-zinc-700 font-bold hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || !motivoRechazo.trim()}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-sm disabled:opacity-50"
                >
                  {loading ? 'Rechazando...' : 'Confirmar Rechazo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
