'use client'
import { useState, useEffect } from 'react'
import { getGroups, getUsers, fetchVendorQuotas, assignQuota, fetchTransferHistory } from '@/lib/data-service'
import { CourseGroup, UserProfile, VendorQuota, QuotaTransfer } from '@/lib/types'
import { MapPin, Users, ArrowRightLeft, ShieldCheck, Plus, CheckCircle2, History, AlertCircle } from 'lucide-react'

export default function AdminQuotasPage() {
  const [groups, setGroups] = useState<CourseGroup[]>([])
  const [selectedGroupId, setSelectedGroupId] = useState<string>('')
  const [quotas, setQuotas] = useState<VendorQuota[]>([])
  const [history, setHistory] = useState<QuotaTransfer[]>([])
  const [vendors, setVendors] = useState<UserProfile[]>([])
  
  // Assignment modal / form
  const [selectedVendorId, setSelectedVendorId] = useState<string>('')
  const [slotsToAssign, setSlotsToAssign] = useState<number>(5)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; success: boolean } | null>(null)

  useEffect(() => {
    const grpList = getGroups()
    setGroups(grpList)
    if (grpList.length > 0) {
      setSelectedGroupId(grpList[0].id)
    }

    const allUsers = getUsers()
    const vendorList = allUsers.filter(u => u.role === 'vendor' && u.is_active)
    setVendors(vendorList)
    if (vendorList.length > 0) {
      setSelectedVendorId(vendorList[0].id)
    }
  }, [])

  useEffect(() => {
    if (selectedGroupId) {
      loadGroupQuotas(selectedGroupId)
    }
  }, [selectedGroupId])

  async function loadGroupQuotas(groupId: string) {
    try {
      const qList = await fetchVendorQuotas(groupId)
      setQuotas(qList)
      const hList = await fetchTransferHistory(groupId)
      setHistory(hList)
    } catch (e) {
      console.error(e)
    }
  }

  async function handleAssignSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedGroupId || !selectedVendorId || slotsToAssign <= 0) return
    setLoading(true)
    setFeedback(null)

    try {
      await assignQuota({
        id_grupo: parseInt(selectedGroupId, 10),
        id_vendedor: parseInt(selectedVendorId, 10),
        cupos_asignados: Number(slotsToAssign)
      })
      setFeedback({ text: 'Cupos asignados correctamente al vendedor.', success: true })
      await loadGroupQuotas(selectedGroupId)
    } catch (err: any) {
      setFeedback({ text: err.message || 'Error al asignar cupos.', success: false })
    } finally {
      setLoading(false)
      setTimeout(() => setFeedback(null), 4000)
    }
  }

  const selectedGroup = groups.find(g => g.id === selectedGroupId)
  const totalAssigned = quotas.reduce((acc, q) => acc + Number(q.cupos_asignados), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-950 tracking-tight">
            Administración de Cupos por Vendedor
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Asignación directa de cupos a comerciales por curso y regional, con trazabilidad de transferencias entre colegas.
          </p>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${feedback.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {feedback.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Selector de Grupo */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3">
        <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
          Seleccionar Curso / Grupo Académico:
        </label>
        <select
          value={selectedGroupId}
          onChange={e => setSelectedGroupId(e.target.value)}
          className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-3.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black font-semibold"
        >
          {groups.map(g => (
            <option key={g.id} value={g.id}>
              {g.group_code} — {g.course_name} ({g.brand_name || 'Marca'}) · Regional: {g.regional_name || 'General'} · Cupo total: {g.max_capacity}
            </option>
          ))}
        </select>

        {selectedGroup && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold">Capacidad Total</span>
              <span className="text-lg font-black text-zinc-900">{selectedGroup.max_capacity}</span>
            </div>
            <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold">Cupos Asignados</span>
              <span className="text-lg font-black text-zinc-900">{totalAssigned}</span>
            </div>
            <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold">Regional del Curso</span>
              <span className="text-sm font-bold text-zinc-900">{selectedGroup.regional_name || 'Todas'}</span>
            </div>
            <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] text-zinc-500 block uppercase font-bold">Modalidad</span>
              <span className="text-sm font-bold text-zinc-900 uppercase">{selectedGroup.modality}</span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario de Asignación */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
            <Plus className="w-4 h-4 text-zinc-700" />
            <h2 className="font-bold text-sm text-zinc-900">Asignar Cupos a Vendedor</h2>
          </div>

          <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Vendedor Comercial *
              </label>
              <select
                value={selectedVendorId}
                onChange={e => setSelectedVendorId(e.target.value)}
                required
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black font-medium"
              >
                {vendors.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.full_name} ({v.email}) {v.regional_name ? `· Reg: ${v.regional_name}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Cantidad de Cupos a Asignar *
              </label>
              <input
                type="number"
                min="1"
                max={selectedGroup?.max_capacity || 50}
                value={slotsToAssign}
                onChange={e => setSlotsToAssign(parseInt(e.target.value, 10) || 1)}
                required
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black font-semibold"
              />
              <span className="text-[10px] text-zinc-400 mt-1 block">
                Los cupos quedarán disponibles en el portal del vendedor para invitar clientes o ceder a colegas.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-black hover:bg-zinc-800 text-white font-bold py-2.5 rounded-xl transition text-xs shadow-sm disabled:opacity-50"
            >
              {loading ? 'Asignando...' : 'Asignar Cupos al Vendedor'}
            </button>
          </form>
        </div>

        {/* Tabla de Cupos Asignados */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-zinc-700" />
              <h2 className="font-bold text-sm text-zinc-900">Saldo de Cupos por Vendedor</h2>
            </div>
            <span className="text-xs text-zinc-500 font-medium">
              {quotas.length} comercial(es) asignado(s)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-700 font-bold uppercase text-[10px] tracking-wider border-b border-zinc-100">
                <tr>
                  <th className="py-2.5 px-3">Vendedor</th>
                  <th className="py-2.5 px-3">Regional</th>
                  <th className="py-2.5 px-3 text-center">Asignados</th>
                  <th className="py-2.5 px-3 text-center">Disponibles</th>
                  <th className="py-2.5 px-3 text-center">Utilizados</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {quotas.map(q => {
                  const used = Number(q.cupos_asignados) - Number(q.cupos_disponibles)
                  return (
                    <tr key={q.id_cupo} className="hover:bg-zinc-50/50 transition">
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-zinc-900 block">{q.vendedor_nombre}</span>
                        <span className="text-[10px] text-zinc-500">{q.vendedor_correo}</span>
                      </td>
                      <td className="py-2.5 px-3 text-zinc-600">
                        {q.regional_nombre || 'No asignada'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-zinc-900">
                        {q.cupos_asignados}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[11px] ${Number(q.cupos_disponibles) > 0 ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-400'}`}>
                          {q.cupos_disponibles}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-zinc-600">
                        {Math.max(0, used)}
                      </td>
                    </tr>
                  )
                })}

                {quotas.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-zinc-400 italic">
                      Aún no se han asignado cupos a vendedores para este grupo. Utiliza el formulario lateral para asignar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Historial de Transferencias entre Vendedores */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
          <History className="w-4 h-4 text-zinc-700" />
          <h2 className="font-bold text-sm text-zinc-900">Historial de Transferencias de Cupos entre Vendedores</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-700 font-bold uppercase text-[10px] tracking-wider border-b border-zinc-100">
              <tr>
                <th className="py-2.5 px-3">Fecha</th>
                <th className="py-2.5 px-3">Vendedor Emisor</th>
                <th className="py-2.5 px-3">Vendedor Receptor</th>
                <th className="py-2.5 px-3 text-center">Cantidad Transferida</th>
                <th className="py-2.5 px-3">Motivo / Observación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {history.map(h => (
                <tr key={h.id_transferencia} className="hover:bg-zinc-50/50 transition">
                  <td className="py-2.5 px-3 text-zinc-500 font-mono text-[11px]">
                    {new Date(h.fecha).toLocaleString('es-CO')}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-zinc-900">
                    {h.vendedor_origen_nombre}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-zinc-900">
                    {h.vendedor_destino_nombre}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="font-black text-black bg-zinc-100 px-2.5 py-0.5 rounded-full border border-zinc-200">
                      +{h.cantidad} cupos
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-zinc-600 italic">
                    {h.motivo || 'Cesión de cupos entre colegas de regional'}
                  </td>
                </tr>
              ))}

              {history.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-zinc-400 italic">
                    No se registran movimientos ni transferencias de cupos para este curso.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
