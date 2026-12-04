'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  MapPin,
  ArrowRightLeft,
  UserCheck,
  Send,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Building,
  Users,
  Search,
  Sparkles,
} from 'lucide-react'

interface QuotaItem {
  id_cupo: number
  id_grupo: number
  codigo_grupo: string
  curso_nombre: string
  marca_nombre: string
  regional_nombre?: string
  fecha_inicio: string
  fecha_fin: string
  cupos_asignados: number
  cupos_utilizados: number
  cupos_disponibles: number
  modalidad?: string
  lugar?: string
}

interface Colleague {
  id_usuario: number
  nombre: string
  correo: string
  regional_nombre?: string
}

interface TransferRecord {
  id_transferencia: number
  curso_nombre: string
  codigo_grupo: string
  origen_nombre: string
  destino_nombre: string
  cantidad: number
  motivo?: string
  fecha_transferencia: string
  id_vendedor_origen: number
  id_vendedor_destino: number
}

export default function VendorQuotasPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [quotas, setQuotas] = useState<QuotaItem[]>([])
  const [colleagues, setColleagues] = useState<Colleague[]>([])
  const [history, setHistory] = useState<TransferRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  // Interactive decision modal
  const [decisionModal, setDecisionModal] = useState<QuotaItem | null>(null)
  const [transferModal, setTransferModal] = useState<QuotaItem | null>(null)

  // Transfer form state
  const [transferTargetId, setTransferTargetId] = useState<string>('')
  const [transferAmount, setTransferAmount] = useState<number>(1)
  const [transferReason, setTransferReason] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const loadData = useCallback(async (userId: number) => {
    try {
      setLoading(true)
      const [resQuotas, resColleagues, resHistory] = await Promise.all([
        fetch(`/api/cupos/vendedor/${userId}/todos`),
        fetch(`/api/cupos/vendedor/${userId}/colegas`),
        fetch(`/api/cupos/historial?id_vendedor=${userId}`),
      ])

      const dataQuotas = await resQuotas.json()
      const dataColleagues = await resColleagues.json()
      const dataHistory = await resHistory.json()

      if (dataQuotas.success) setQuotas(dataQuotas.cupos || [])
      if (dataColleagues.success) setColleagues(dataColleagues.vendedores || [])
      if (dataHistory.success) setHistory(dataHistory.historial || [])
    } catch (err: any) {
      console.error('Error cargando cupos:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    try {
      const stored = localStorage.getItem('sabama_user')
      if (stored) {
        const u = JSON.parse(stored)
        setCurrentUser(u)
        loadData(u.id_usuario)
      } else {
        router.push('/login')
      }
    } catch {
      router.push('/login')
    }
  }, [router, loadData])

  async function handleTransferSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!transferModal || !currentUser) return
    if (!transferTargetId) {
      setNotification({ type: 'error', message: 'Selecciona al vendedor receptor de tu misma regional.' })
      return
    }
    if (transferAmount < 1 || transferAmount > transferModal.cupos_disponibles) {
      setNotification({
        type: 'error',
        message: `La cantidad debe ser entre 1 y ${transferModal.cupos_disponibles} cupos disponibles.`,
      })
      return
    }

    try {
      setSubmitting(true)
      setNotification(null)
      const res = await fetch('/api/cupos/transferir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_grupo: transferModal.id_grupo,
          id_vendedor_origen: currentUser.id_usuario,
          id_vendedor_destino: parseInt(transferTargetId, 10),
          cantidad: transferAmount,
          motivo: transferReason,
        }),
      })

      const result = await res.json()
      if (result.success) {
        setNotification({
          type: 'success',
          message: `Transferencia de ${transferAmount} cupo(s) realizada con éxito. Saldo actualizado.`,
        })
        setTransferModal(null)
        setTransferTargetId('')
        setTransferAmount(1)
        setTransferReason('')
        loadData(currentUser.id_usuario)
      } else {
        setNotification({ type: 'error', message: result.error || 'Error al procesar transferencia.' })
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error de conexión.' })
    } finally {
      setSubmitting(false)
    }
  }

  const filteredQuotas = quotas.filter(q =>
    q.curso_nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    q.codigo_grupo?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-zinc-200 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
              <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
                Gestión de Cupos & Asignaciones
              </p>
            </div>
            <h1 className="text-2xl font-black text-black tracking-tight mt-1">
              Mis Cupos Asignados
            </h1>
            <p className="text-sm text-zinc-600 mt-0.5">
              Consulta tus cupos disponibles por curso en tu regional. Puedes utilizarlos para invitar clientes o cederlos a un colega de tu misma regional.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-zinc-100 border border-zinc-200 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-700">
            <MapPin className="w-4 h-4 text-zinc-900" />
            <span>{currentUser?.regional_nombre || 'Regional Asignada'}</span>
          </div>
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-sm ${
            notification.type === 'success'
              ? 'bg-zinc-900 text-white border-black'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs uppercase tracking-wider underline font-bold opacity-80 hover:opacity-100"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Search / Filter */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar por curso o código de grupo..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black"
          />
        </div>
      </div>

      {/* Quotas List */}
      {loading ? (
        <div className="p-12 text-center text-zinc-400 text-sm">Cargando cupos asignados...</div>
      ) : filteredQuotas.length === 0 ? (
        <div className="p-12 text-center bg-white border border-zinc-200 rounded-2xl">
          <MapPin className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
          <p className="font-bold text-zinc-900 text-base">No tienes cupos asignados en este momento</p>
          <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
            El administrador de tu regional asignará cupos cuando se abran nuevos cursos o talleres para tu marca.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredQuotas.map(q => {
            const hasAvailable = q.cupos_disponibles > 0
            return (
              <div
                key={q.id_cupo}
                className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-black transition flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 bg-zinc-100 text-zinc-800 rounded-md">
                      {q.marca_nombre}
                    </span>
                    <span className="text-xs font-mono font-bold text-zinc-500">
                      {q.codigo_grupo}
                    </span>
                  </div>

                  <h3 className="font-black text-black text-base leading-snug line-clamp-2 mb-2">
                    {q.curso_nombre}
                  </h3>

                  <div className="space-y-1.5 text-xs text-zinc-600 mb-4">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{q.fecha_inicio ? new Date(q.fecha_inicio).toLocaleDateString('es-CO') : 'Por definir'}</span>
                    </div>
                    {q.lugar && (
                      <div className="flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="truncate">{q.lugar}</span>
                      </div>
                    )}
                  </div>

                  {/* Quota metric */}
                  <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 grid grid-cols-3 text-center gap-2 mb-4">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-zinc-400">Asignados</p>
                      <p className="text-base font-black text-zinc-800">{q.cupos_asignados}</p>
                    </div>
                    <div className="border-x border-zinc-200">
                      <p className="text-[10px] uppercase font-bold text-zinc-400">Usados</p>
                      <p className="text-base font-black text-zinc-800">{q.cupos_utilizados}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-zinc-400">Disponibles</p>
                      <p className={`text-base font-black ${hasAvailable ? 'text-black' : 'text-zinc-400'}`}>
                        {q.cupos_disponibles}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <button
                  onClick={() => setDecisionModal(q)}
                  disabled={!hasAvailable}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    hasAvailable
                      ? 'bg-black text-white hover:bg-zinc-800'
                      : 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                  }`}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  Gestionar Cupo ({q.cupos_disponibles} disponibles)
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Decision Modal: "¿Deseas utilizar tus cupos asignados?" */}
      {decisionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-zinc-200 p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                  {decisionModal.codigo_grupo}
                </p>
                <h3 className="font-black text-base text-black">
                  {decisionModal.curso_nombre}
                </h3>
              </div>
              <button
                onClick={() => setDecisionModal(null)}
                className="text-zinc-400 hover:text-black text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-center">
              <p className="text-xs text-zinc-500 uppercase tracking-wider font-bold">Tienes disponibles</p>
              <p className="text-3xl font-black text-black mt-1">
                {decisionModal.cupos_disponibles} <span className="text-sm font-normal text-zinc-600">cupos</span>
              </p>
              <p className="text-sm font-bold text-zinc-800 mt-3">
                ¿Deseas utilizar tus cupos asignados?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => {
                  const gId = decisionModal.id_grupo
                  setDecisionModal(null)
                  router.push(`/vendor/invitations/new?groupId=${gId}`)
                }}
                className="w-full py-3 px-4 rounded-xl bg-black text-white font-black text-xs uppercase tracking-wider hover:bg-zinc-800 transition flex flex-col items-center justify-center gap-1"
              >
                <Send className="w-4 h-4" />
                <span>SÍ, Utilizar</span>
                <span className="text-[9px] font-normal opacity-70">Invitar clientes</span>
              </button>

              <button
                onClick={() => {
                  const item = decisionModal
                  setDecisionModal(null)
                  setTransferModal(item)
                  setTransferAmount(1)
                }}
                className="w-full py-3 px-4 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-black text-xs uppercase tracking-wider transition flex flex-col items-center justify-center gap-1 border border-zinc-200"
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>NO, Transferir</span>
                <span className="text-[9px] font-normal text-zinc-500">Ceder a colega regional</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {transferModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-zinc-200 p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                  Transferencia Directa de Cupos
                </p>
                <h3 className="font-black text-base text-black">
                  {transferModal.curso_nombre}
                </h3>
              </div>
              <button
                onClick={() => setTransferModal(null)}
                className="text-zinc-400 hover:text-black text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-xl p-3">
              <strong>Regla Sabama:</strong> Puedes ceder cupos únicamente a vendedores de tu misma regional (
              <span className="font-semibold text-black">{currentUser?.regional_nombre || 'Misma Regional'}</span>).
              La transferencia es inmediata y no requiere aprobación administrativa.
            </div>

            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                  Vendedor Receptor (Misma Regional) *
                </label>
                {colleagues.length === 0 ? (
                  <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">
                    No se encontraron otros vendedores registrados en tu misma regional.
                  </p>
                ) : (
                  <select
                    value={transferTargetId}
                    onChange={e => setTransferTargetId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black"
                  >
                    <option value="">-- Seleccionar colega receptor --</option>
                    {colleagues.map(c => (
                      <option key={c.id_usuario} value={c.id_usuario}>
                        {c.nombre} ({c.correo})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Cantidad a Transferir *
                  </label>
                  <span className="text-xs text-zinc-500 font-mono">
                    Máx disponible: <strong>{transferModal.cupos_disponibles}</strong>
                  </span>
                </div>
                <input
                  type="number"
                  min="1"
                  max={transferModal.cupos_disponibles}
                  value={transferAmount}
                  onChange={e => setTransferAmount(Math.max(1, parseInt(e.target.value) || 1))}
                  required
                  className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                  Motivo / Observación (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Salón en Medellín tiene alta demanda este mes"
                  value={transferReason}
                  onChange={e => setTransferReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setTransferModal(null)}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 hover:bg-zinc-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || colleagues.length === 0}
                  className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider bg-black text-white rounded-xl hover:bg-zinc-800 disabled:opacity-50 transition"
                >
                  {submitting ? 'Transfiriendo...' : 'Confirmar Transferencia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Historial de Transferencias */}
      <div className="pt-6 border-t border-zinc-200">
        <h2 className="text-base font-black text-black tracking-tight mb-4 flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-zinc-600" />
          Historial de Transferencias en las que has participado
        </h2>

        {history.length === 0 ? (
          <p className="text-xs text-zinc-400 bg-white p-4 rounded-xl border border-zinc-200">
            Aún no has cedido ni recibido cupos de otros colegas.
          </p>
        ) : (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Curso / Grupo</th>
                    <th className="px-4 py-3">Colega</th>
                    <th className="px-4 py-3 text-center">Cantidad</th>
                    <th className="px-4 py-3">Motivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 font-medium text-zinc-800">
                  {history.map(h => {
                    const isSender = h.id_vendedor_origen === currentUser?.id_usuario
                    return (
                      <tr key={h.id_transferencia} className="hover:bg-zinc-50">
                        <td className="px-4 py-3 text-zinc-500 font-mono">
                          {new Date(h.fecha_transferencia).toLocaleDateString('es-CO', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isSender ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                            }`}
                          >
                            {isSender ? 'Cediste' : 'Recibiste'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-black">{h.curso_nombre}</div>
                          <div className="text-[10px] text-zinc-500 font-mono">{h.codigo_grupo}</div>
                        </td>
                        <td className="px-4 py-3">
                          {isSender ? `A: ${h.destino_nombre}` : `De: ${h.origen_nombre}`}
                        </td>
                        <td className="px-4 py-3 text-center font-black font-mono">
                          {h.cantidad}
                        </td>
                        <td className="px-4 py-3 text-zinc-500 italic max-w-xs truncate">
                          {h.motivo || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
