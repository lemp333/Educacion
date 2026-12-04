'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  FileCheck2,
  Calendar,
  Clock,
  MapPin,
  Building,
  User,
  Users,
  Search,
  Filter,
  Eye,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Lock,
  Camera,
  X,
} from 'lucide-react'

interface DailyReportItem {
  id_informe: number
  tipo_origen: string
  tipo_actividad: string
  marca_nombre: string
  id_marca: number
  fecha_actividad: string
  educador_nombre: string
  educador_correo: string
  hora_inicio: string
  hora_fin: string
  cliente_nombre: string
  codigo_sap?: string
  ciudad?: string
  clase_cliente?: string
  tipo_cliente?: string
  lugar_accion?: string
  accion_tecnica?: string
  curso_nombre?: string
  numero_asistentes: number
  numero_modelos: number
  tintes_detalle?: string
  ampolletas_detalle?: string
  decolorante_gramos: number
  observaciones?: string
  evidencia_foto_1?: string
  evidencia_foto_2?: string
  estado: string
  vendedores?: Array<{ id_usuario: number; nombre: string }>
  lineas?: Array<{ id_linea: number; nombre: string }>
}

export default function AdminDailyReportsPage() {
  const [reports, setReports] = useState<DailyReportItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterBrand, setFilterBrand] = useState<string>('todos')

  // Selected report for view
  const [viewReport, setViewReport] = useState<DailyReportItem | null>(null)

  // Selected report for admin edit
  const [editReport, setEditReport] = useState<DailyReportItem | null>(null)
  const [editFormData, setEditFormData] = useState<any>({})
  const [savingEdit, setSavingEdit] = useState(false)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const loadReports = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/informes-diarios')
      const data = await res.json()
      if (data.success && data.informes) {
        setReports(data.informes)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  function handleStartEdit(report: DailyReportItem) {
    setEditReport(report)
    setEditFormData({
      ciudad: report.ciudad || '',
      clase_cliente: report.clase_cliente || 'A',
      tipo_cliente: report.tipo_cliente || 'Salón Exclusivo',
      lugar_accion: report.lugar_accion || '',
      accion_tecnica: report.accion_tecnica || '',
      numero_asistentes: report.numero_asistentes || 0,
      numero_modelos: report.numero_modelos || 0,
      tintes_detalle: report.tintes_detalle || '',
      ampolletas_detalle: report.ampolletas_detalle || '',
      decolorante_gramos: report.decolorante_gramos || 0,
      observaciones: report.observaciones || '',
    })
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editReport) return

    try {
      setSavingEdit(true)
      setNotification(null)

      const res = await fetch(`/api/informes-diarios/${editReport.id_informe}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFormData),
      })

      const data = await res.json()
      if (data.success) {
        setNotification({
          type: 'success',
          message: `Informe #${editReport.id_informe} modificado y actualizado exitosamente por Administración.`,
        })
        setEditReport(null)
        loadReports()
      } else {
        setNotification({ type: 'error', message: data.error || 'Error al actualizar informe.' })
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error de conexión.' })
    } finally {
      setSavingEdit(false)
    }
  }

  const filtered = reports.filter(r => {
    if (filterBrand !== 'todos' && r.marca_nombre !== filterBrand) return false
    const term = searchTerm.toLowerCase()
    return (
      r.educador_nombre?.toLowerCase().includes(term) ||
      r.cliente_nombre?.toLowerCase().includes(term) ||
      r.tipo_actividad?.toLowerCase().includes(term) ||
      r.codigo_sap?.toLowerCase().includes(term)
    )
  })

  // Distinct brand names
  const brandList = Array.from(new Set(reports.map(r => r.marca_nombre).filter(Boolean)))

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-zinc-200 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
              <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
                Auditoría & Radicación Técnica
              </p>
            </div>
            <h1 className="text-2xl font-black text-black tracking-tight mt-1">
              Informes Diarios de Educadores
            </h1>
            <p className="text-sm text-zinc-600 mt-0.5">
              Supervisión de informes técnicos radicados tras cursos, talleres, demostrativos y visitas. Por regla de negocio, solo el Administrador cuenta con permisos para modificar registros bloqueados.
            </p>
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

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar por educador, cliente o actividad..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-1 focus:ring-black"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Marca:</span>
          <select
            value={filterBrand}
            onChange={e => setFilterBrand(e.target.value)}
            className="px-3 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-semibold focus:ring-1 focus:ring-black"
          >
            <option value="todos">Todas las Marcas</option>
            {brandList.map(b => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="p-12 text-center text-zinc-400 text-sm">Cargando informes radicados...</div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-white border border-zinc-200 rounded-2xl">
          <FileCheck2 className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
          <p className="font-bold text-zinc-900 text-base">No hay informes diarios registrados</p>
          <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
            A medida que los educadores técnicos cierren sus actividades en el portal, sus informes consolidados aparecerán listados aquí.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">ID / Fecha</th>
                  <th className="px-4 py-3">Educador & Marca</th>
                  <th className="px-4 py-3">Actividad / Lugar</th>
                  <th className="px-4 py-3">Cliente / Ciudad</th>
                  <th className="px-4 py-3 text-center">Asistentes / Modelos</th>
                  <th className="px-4 py-3 text-center">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-medium text-zinc-800">
                {filtered.map(r => (
                  <tr key={r.id_informe} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-mono">
                      <div className="text-[10px] text-zinc-400">#INF-{r.id_informe}</div>
                      <div className="font-bold text-black">
                        {new Date(r.fecha_actividad).toLocaleDateString('es-CO', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-black">{r.educador_nombre}</div>
                      <span className="text-[10px] uppercase font-bold text-zinc-500">
                        {r.marca_nombre}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-black">{r.tipo_actividad}</div>
                      <div className="text-[11px] text-zinc-500 truncate max-w-xs">
                        {r.lugar_accion || 'Salón de cliente'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-black">{r.cliente_nombre}</div>
                      <div className="text-[11px] text-zinc-500">
                        {r.ciudad || 'Bogotá'} · {r.codigo_sap ? `SAP: ${r.codigo_sap}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-mono">
                      <strong>{r.numero_asistentes}</strong> asist. / <strong>{r.numero_modelos}</strong> mod.
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-100 text-zinc-800 border border-zinc-200">
                        <Lock className="w-2.5 h-2.5 text-zinc-600" />
                        Bloqueado
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => setViewReport(r)}
                        className="px-2.5 py-1 text-xs font-bold text-zinc-700 hover:text-black hover:bg-zinc-100 rounded-lg transition"
                      >
                        Ver Detalle
                      </button>
                      <button
                        onClick={() => handleStartEdit(r)}
                        className="px-2.5 py-1 text-xs font-bold bg-black text-white hover:bg-zinc-800 rounded-lg transition inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {viewReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-zinc-200 p-6 space-y-5 animate-in fade-in zoom-in-95 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                  Informe Diario #{viewReport.id_informe} · Vista Detallada
                </p>
                <h3 className="font-black text-lg text-black">
                  {viewReport.tipo_actividad} — {viewReport.marca_nombre}
                </h3>
              </div>
              <button
                onClick={() => setViewReport(null)}
                className="text-zinc-400 hover:text-black font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-100">
                <span className="text-[10px] font-bold uppercase text-zinc-400 block">Educador</span>
                <span className="font-bold text-black">{viewReport.educador_nombre}</span>
              </div>
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-100">
                <span className="text-[10px] font-bold uppercase text-zinc-400 block">Fecha & Horario</span>
                <span className="font-mono font-bold text-black">
                  {new Date(viewReport.fecha_actividad).toLocaleDateString('es-CO')}
                </span>
                <span className="text-[10px] text-zinc-500 font-mono block">
                  {viewReport.hora_inicio?.slice(0, 5)} - {viewReport.hora_fin?.slice(0, 5)}
                </span>
              </div>
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-100">
                <span className="text-[10px] font-bold uppercase text-zinc-400 block">Cliente</span>
                <span className="font-bold text-black truncate block">{viewReport.cliente_nombre}</span>
                <span className="text-[10px] text-zinc-400 font-mono">Clase {viewReport.clase_cliente || 'A'}</span>
              </div>
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-100">
                <span className="text-[10px] font-bold uppercase text-zinc-400 block">Métricas</span>
                <span className="font-bold text-black">
                  {viewReport.numero_asistentes} asist. · {viewReport.numero_modelos} mod.
                </span>
              </div>
            </div>

            {/* Vendedores & Líneas */}
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-zinc-400 font-bold uppercase text-[10px] block mb-1">
                  Vendedores Comerciales Participantes
                </span>
                <div className="flex flex-wrap gap-1">
                  {viewReport.vendedores && viewReport.vendedores.length > 0 ? (
                    viewReport.vendedores.map(v => (
                      <span key={v.id_usuario} className="px-2 py-0.5 bg-zinc-100 rounded text-zinc-800 font-semibold border border-zinc-200">
                        {v.nombre}
                      </span>
                    ))
                  ) : (
                    <span className="text-zinc-400 italic">No asociados</span>
                  )}
                </div>
              </div>

              <div>
                <span className="text-zinc-400 font-bold uppercase text-[10px] block mb-1">
                  Líneas de Producto Presentadas
                </span>
                <div className="flex flex-wrap gap-1">
                  {viewReport.lineas && viewReport.lineas.length > 0 ? (
                    viewReport.lineas.map(l => (
                      <span key={l.id_linea} className="px-2 py-0.5 bg-black text-white rounded font-bold text-[10px]">
                        {l.nombre}
                      </span>
                    ))
                  ) : (
                    <span className="text-zinc-400 italic">No especificadas</span>
                  )}
                </div>
              </div>
            </div>

            {/* Consumo técnico */}
            <div className="border border-zinc-200 rounded-xl p-3.5 bg-zinc-50 text-xs space-y-1">
              <span className="font-bold uppercase tracking-wider text-zinc-700 block">Consumo Técnico Registrado</span>
              <p><strong>Tintes:</strong> {viewReport.tintes_detalle || 'Ninguno'}</p>
              <p><strong>Ampolletas:</strong> {viewReport.ampolletas_detalle || 'Ninguna'}</p>
              <p><strong>Decolorante:</strong> <span className="font-mono">{viewReport.decolorante_gramos} g</span></p>
              {viewReport.observaciones && (
                <p className="pt-2 border-t border-zinc-200 text-zinc-600 italic">
                  <strong>Observaciones:</strong> {viewReport.observaciones}
                </p>
              )}
            </div>

            {/* Fotos */}
            {(viewReport.evidencia_foto_1 || viewReport.evidencia_foto_2) && (
              <div>
                <span className="text-zinc-400 font-bold uppercase text-[10px] block mb-2">Evidencias Fotográficas</span>
                <div className="grid grid-cols-2 gap-3">
                  {viewReport.evidencia_foto_1 && (
                    <img src={viewReport.evidencia_foto_1} alt="Evidencia 1" className="h-40 w-full object-cover rounded-xl border border-zinc-200" />
                  )}
                  {viewReport.evidencia_foto_2 && (
                    <img src={viewReport.evidencia_foto_2} alt="Evidencia 2" className="h-40 w-full object-cover rounded-xl border border-zinc-200" />
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-zinc-100">
              <button
                onClick={() => {
                  const rep = viewReport
                  setViewReport(null)
                  handleStartEdit(rep)
                }}
                className="px-4 py-2 bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-zinc-800"
              >
                Modificar como Administrador
              </button>
              <button
                onClick={() => setViewReport(null)}
                className="px-4 py-2 bg-zinc-100 text-zinc-800 rounded-xl text-xs font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL (ADMIN ONLY) */}
      {editReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-zinc-200 p-6 space-y-5 animate-in fade-in zoom-in-95 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] uppercase font-black text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block mb-1">
                  Modo Corrección Administrativa
                </div>
                <h3 className="font-black text-lg text-black">
                  Editar Informe Diario #{editReport.id_informe}
                </h3>
              </div>
              <button
                onClick={() => setEditReport(null)}
                className="text-zinc-400 hover:text-black font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Ciudad
                  </label>
                  <input
                    type="text"
                    value={editFormData.ciudad}
                    onChange={e => setEditFormData({ ...editFormData, ciudad: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Lugar de la Actividad
                  </label>
                  <input
                    type="text"
                    value={editFormData.lugar_accion}
                    onChange={e => setEditFormData({ ...editFormData, lugar_accion: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Acción Técnica
                  </label>
                  <input
                    type="text"
                    value={editFormData.accion_tecnica}
                    onChange={e => setEditFormData({ ...editFormData, accion_tecnica: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Clase de Cliente
                  </label>
                  <select
                    value={editFormData.clase_cliente}
                    onChange={e => setEditFormData({ ...editFormData, clase_cliente: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  >
                    <option value="A">Clase A</option>
                    <option value="B">Clase B</option>
                    <option value="C">Clase C</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Número de Asistentes
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editFormData.numero_asistentes}
                    onChange={e => setEditFormData({ ...editFormData, numero_asistentes: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Número de Modelos
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editFormData.numero_modelos}
                    onChange={e => setEditFormData({ ...editFormData, numero_modelos: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono font-bold"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-zinc-100">
                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Detalle de Tintes
                  </label>
                  <input
                    type="text"
                    value={editFormData.tintes_detalle}
                    onChange={e => setEditFormData({ ...editFormData, tintes_detalle: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Detalle de Ampolletas
                  </label>
                  <input
                    type="text"
                    value={editFormData.ampolletas_detalle}
                    onChange={e => setEditFormData({ ...editFormData, ampolletas_detalle: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Decolorante en Gramos (g)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={editFormData.decolorante_gramos}
                    onChange={e => setEditFormData({ ...editFormData, decolorante_gramos: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Observaciones Administrativas
                  </label>
                  <textarea
                    rows={2}
                    value={editFormData.observaciones}
                    onChange={e => setEditFormData({ ...editFormData, observaciones: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setEditReport(null)}
                  className="px-4 py-2 font-bold text-zinc-600 hover:bg-zinc-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 font-bold uppercase tracking-wider bg-black text-white rounded-xl hover:bg-zinc-800 disabled:opacity-50 transition"
                >
                  {savingEdit ? 'Guardando...' : 'Guardar Modificación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
