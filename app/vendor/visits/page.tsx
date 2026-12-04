'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  ClipboardList,
  Plus,
  Calendar,
  Clock,
  MapPin,
  Building,
  User,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react'

interface Brand {
  id_marca: number
  nombre: string
}

interface Educator {
  id_usuario: number
  nombre: string
  correo: string
  id_marca: number
}

interface Client {
  id_cliente: number
  nombre_propietario: string
  telefono?: string
  correo?: string
  direccion?: string
  codigo_sap?: string
}

interface CatalogItem {
  id_actividad?: number
  id_accion?: number
  nombre: string
}

interface ProductLine {
  id_linea: number
  id_marca: number
  nombre: string
}

interface VisitRequest {
  id_solicitud: number
  marca_nombre: string
  educador_nombre: string
  cliente_nombre: string
  fecha_visita: string
  hora_inicio: string
  hora_fin: string
  direccion_cliente: string
  actividad: string
  accion_tecnica: string
  observaciones?: string
  estado: 'pendiente' | 'aprobada' | 'rechazada'
  motivo_rechazo?: string
  revisor_nombre?: string
  lineas?: ProductLine[]
  created_at: string
}

export default function VendorVisitsPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [visits, setVisits] = useState<VisitRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('todos')
  const [showModal, setShowModal] = useState(false)

  // Catalogs for form
  const [brands, setBrands] = useState<Brand[]>([])
  const [educators, setEducators] = useState<Educator[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [actividades, setActividades] = useState<CatalogItem[]>([])
  const [acciones, setAcciones] = useState<CatalogItem[]>([])
  const [productLines, setProductLines] = useState<ProductLine[]>([])

  // Form State
  const [selectedBrand, setSelectedBrand] = useState<number>(0)
  const [selectedEducator, setSelectedEducator] = useState<string>('')
  const [visitDate, setVisitDate] = useState<string>('')
  const [startTime, setStartTime] = useState<string>('09:00')
  const [endTime, setEndTime] = useState<string>('11:00')
  const [selectedClient, setSelectedClient] = useState<string>('')
  const [manualAddress, setManualAddress] = useState<string>('')
  const [selectedActivity, setSelectedActivity] = useState<string>('')
  const [selectedAction, setSelectedAction] = useState<string>('')
  const [selectedLines, setSelectedLines] = useState<number[]>([])
  const [observations, setObservations] = useState<string>('')

  // Inline quick client registration
  const [showNewClientForm, setShowNewClientForm] = useState(false)
  const [newClientName, setNewClientName] = useState('')
  const [newClientPhone, setNewClientPhone] = useState('')
  const [newClientEmail, setNewClientEmail] = useState('')
  const [newClientAddress, setNewClientAddress] = useState('')
  const [newClientSap, setNewClientSap] = useState('')
  const [creatingClient, setCreatingClient] = useState(false)

  // Feedback
  const [submitting, setSubmitting] = useState(false)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Selected visit for inspection
  const [inspectVisit, setInspectVisit] = useState<VisitRequest | null>(null)

  // Compute allowed date range (today up to +8 calendar days)
  const todayStr = new Date().toISOString().split('T')[0]
  const maxDate = new Date()
  maxDate.setDate(maxDate.getDate() + 8)
  const maxDateStr = maxDate.toISOString().split('T')[0]

  const loadVisits = useCallback(async (userId: number) => {
    try {
      setLoading(true)
      const res = await fetch(`/api/visitas-tecnicas?id_comercial=${userId}`)
      const data = await res.json()
      if (data.success) {
        setVisits(data.solicitudes || [])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadCatalogs = useCallback(async (userId?: number) => {
    try {
      const clientUrl = userId ? `/api/clientes?id_vendedor=${userId}` : '/api/clientes'
      const [resBrands, resUsers, resClients, resCat, resLines] = await Promise.all([
        fetch('/api/marcas'),
        fetch('/api/users/educadores'),
        fetch(clientUrl),
        fetch('/api/lineas/catalogos'),
        fetch('/api/lineas'),
      ])

      const dBrands = await resBrands.json()
      const dUsers = await resUsers.json()
      const dClients = await resClients.json()
      const dCat = await resCat.json()
      const dLines = await resLines.json()

      if (dBrands.marcas) setBrands(dBrands.marcas)
      if (dUsers.educadores || dUsers.users) setEducators(dUsers.educadores || dUsers.users)
      if (dClients.clientes) setClients(dClients.clientes)
      if (dCat.actividades) setActividades(dCat.actividades)
      if (dCat.acciones) setAcciones(dCat.acciones)
      if (dLines.lineas) setProductLines(dLines.lineas)
    } catch (err) {
      console.error('Error cargando catálogos:', err)
    }
  }, [])

  useEffect(() => {
    try {
      const stored = localStorage.getItem('sabama_user')
      if (stored) {
        const u = JSON.parse(stored)
        setCurrentUser(u)
        if (u.id_marca) setSelectedBrand(u.id_marca)
        loadVisits(u.id_usuario)
        loadCatalogs(u.id_usuario)
      } else {
        router.push('/login')
      }
    } catch {
      router.push('/login')
    }
  }, [router, loadVisits, loadCatalogs])

  // Filter educators by selected brand (or multibrand educators)
  const filteredEducators = educators.filter(e => !selectedBrand || !e.id_marca || e.id_marca === selectedBrand)

  // Filter product lines by selected brand
  const filteredLines = productLines.filter(l => !selectedBrand || l.id_marca === selectedBrand)

  function toggleLine(id: number) {
    setSelectedLines(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  async function handleCreateClient(e: React.FormEvent) {
    e.preventDefault()
    if (!newClientName.trim() || !newClientEmail.trim()) {
      setNotification({ type: 'error', message: 'El nombre y el correo electrónico del cliente son obligatorios.' })
      return
    }

    try {
      setCreatingClient(true)
      const res = await fetch('/api/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre_propietario: newClientName,
          telefono: newClientPhone,
          correo: newClientEmail,
          direccion: newClientAddress,
          codigo_sap: newClientSap,
          id_vendedor: currentUser?.id_usuario,
        }),
      })

      const data = await res.json()
      if (data.cliente) {
        setClients(prev => [data.cliente, ...prev])
        setSelectedClient(String(data.cliente.id_cliente))
        if (newClientAddress) setManualAddress(newClientAddress)
        setShowNewClientForm(false)
        setNewClientName('')
        setNewClientPhone('')
        setNewClientEmail('')
        setNewClientAddress('')
        setNewClientSap('')
        setNotification({ type: 'success', message: 'Nuevo cliente registrado exitosamente.' })
      } else {
        setNotification({ type: 'error', message: data.error || 'Error creando cliente' })
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message })
    } finally {
      setCreatingClient(false)
    }
  }

  async function handleSubmitVisit(e: React.FormEvent) {
    e.preventDefault()
    if (!currentUser) return

    if (!selectedBrand || !selectedEducator || !visitDate || !selectedClient || !manualAddress || !selectedActivity || !selectedAction) {
      setNotification({ type: 'error', message: 'Por favor completa todos los campos requeridos (*).' })
      return
    }

    try {
      setSubmitting(true)
      setNotification(null)

      const payload = {
        id_comercial: currentUser.id_usuario,
        id_marca: selectedBrand,
        id_educador: parseInt(selectedEducator, 10),
        fecha_visita: visitDate,
        hora_inicio: startTime,
        hora_fin: endTime,
        id_cliente: parseInt(selectedClient, 10),
        direccion_cliente: manualAddress,
        actividad: selectedActivity,
        accion_tecnica: selectedAction,
        observaciones: observations,
        lineas: selectedLines,
      }

      const res = await fetch('/api/visitas-tecnicas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (data.success) {
        setNotification({
          type: 'success',
          message: 'Solicitud de visita técnica enviada exitosamente. Se encuentra en revisión por el Administrador.',
        })
        setShowModal(false)
        resetForm()
        loadVisits(currentUser.id_usuario)
      } else {
        setNotification({ type: 'error', message: data.error || 'No se pudo crear la solicitud.' })
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error de conexión.' })
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setSelectedEducator('')
    setVisitDate('')
    setSelectedClient('')
    setManualAddress('')
    setSelectedActivity('')
    setSelectedAction('')
    setSelectedLines([])
    setObservations('')
    setShowNewClientForm(false)
  }

  const filteredVisits = visits.filter(v => {
    if (filterStatus === 'todos') return true
    return v.estado === filterStatus
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-zinc-200 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
              <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
                Acompañamiento Técnico en Salón
              </p>
            </div>
            <h1 className="text-2xl font-black text-black tracking-tight mt-1">
              Solicitudes de Visitas Técnicas
            </h1>
            <p className="text-sm text-zinc-600 mt-0.5">
              Agenda el acompañamiento de un educador máster para demostraciones, diagnóstico y capacitación en salones de tu zona (máx. 8 días de anticipación).
            </p>
          </div>
          <button
            onClick={() => {
              setShowModal(true)
              setNotification(null)
            }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Nueva Solicitud de Visita
          </button>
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

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-3">
        {[
          { key: 'todos', label: 'Todas las Solicitudes' },
          { key: 'pendiente', label: 'Pendientes de Aprobación' },
          { key: 'aprobada', label: 'Aprobadas / Agendadas' },
          { key: 'rechazada', label: 'Rechazadas' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filterStatus === tab.key
                ? 'bg-black text-white'
                : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Visits Table */}
      {loading ? (
        <div className="p-12 text-center text-zinc-400 text-sm">Cargando solicitudes de visitas técnicas...</div>
      ) : filteredVisits.length === 0 ? (
        <div className="p-12 text-center bg-white border border-zinc-200 rounded-2xl">
          <ClipboardList className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
          <p className="font-bold text-zinc-900 text-base">No tienes solicitudes registradas en esta vista</p>
          <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
            Haz clic en "Nueva Solicitud de Visita" para solicitar el acompañamiento de un educador a un salón de tu cartera.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">ID / Fecha</th>
                  <th className="px-4 py-3">Horario</th>
                  <th className="px-4 py-3">Educador & Marca</th>
                  <th className="px-4 py-3">Cliente / Dirección</th>
                  <th className="px-4 py-3">Actividad & Acción</th>
                  <th className="px-4 py-3 text-center">Estado</th>
                  <th className="px-4 py-3 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-medium text-zinc-800">
                {filteredVisits.map(v => (
                  <tr key={v.id_solicitud} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className="font-mono text-zinc-400 text-[10px]">#VT-{v.id_solicitud}</div>
                      <div className="font-bold text-black">
                        {new Date(v.fecha_visita).toLocaleDateString('es-CO', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-600">
                      {v.hora_inicio?.slice(0, 5)} - {v.hora_fin?.slice(0, 5)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-black">{v.educador_nombre}</div>
                      <span className="text-[10px] uppercase font-bold text-zinc-500">
                        {v.marca_nombre}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-black">{v.cliente_nombre}</div>
                      <div className="text-[11px] text-zinc-500 truncate max-w-xs">
                        {v.direccion_cliente}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-zinc-900">{v.actividad}</div>
                      <div className="text-[11px] text-zinc-500">{v.accion_tecnica}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                          v.estado === 'aprobada'
                            ? 'bg-emerald-100 text-emerald-900'
                            : v.estado === 'rechazada'
                            ? 'bg-red-100 text-red-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {v.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setInspectVisit(v)}
                        className="px-2.5 py-1 text-xs font-bold text-black hover:bg-zinc-100 rounded-lg transition underline"
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inspect Visit Modal */}
      {inspectVisit && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-zinc-200 p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                  Detalle de Solicitud #{inspectVisit.id_solicitud}
                </p>
                <h3 className="font-black text-lg text-black">
                  {inspectVisit.actividad}
                </h3>
              </div>
              <button
                onClick={() => setInspectVisit(null)}
                className="text-zinc-400 hover:text-black font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {inspectVisit.estado === 'rechazada' && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-900">
                <p className="font-black uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-red-600" />
                  Motivo de Rechazo por el Administrador:
                </p>
                <p className="italic">{inspectVisit.motivo_rechazo || 'No se especificó motivo.'}</p>
                {inspectVisit.revisor_nombre && (
                  <p className="text-[10px] text-red-700 mt-1">Revisado por: {inspectVisit.revisor_nombre}</p>
                )}
              </div>
            )}

            {inspectVisit.estado === 'aprobada' && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Esta visita está confirmada e integrada al cronograma del educador {inspectVisit.educador_nombre}.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-zinc-400 uppercase font-bold text-[10px]">Marca</span>
                <p className="font-bold text-black">{inspectVisit.marca_nombre}</p>
              </div>
              <div>
                <span className="text-zinc-400 uppercase font-bold text-[10px]">Educador</span>
                <p className="font-bold text-black">{inspectVisit.educador_nombre}</p>
              </div>
              <div>
                <span className="text-zinc-400 uppercase font-bold text-[10px]">Fecha Programada</span>
                <p className="font-bold text-black">
                  {new Date(inspectVisit.fecha_visita).toLocaleDateString('es-CO', {
                    dateStyle: 'long',
                  })}
                </p>
              </div>
              <div>
                <span className="text-zinc-400 uppercase font-bold text-[10px]">Horario</span>
                <p className="font-mono font-bold text-black">
                  {inspectVisit.hora_inicio?.slice(0, 5)} - {inspectVisit.hora_fin?.slice(0, 5)}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-zinc-400 uppercase font-bold text-[10px]">Cliente & Dirección</span>
                <p className="font-bold text-black">{inspectVisit.cliente_nombre}</p>
                <p className="text-zinc-600 font-mono text-[11px]">{inspectVisit.direccion_cliente}</p>
              </div>
              <div className="col-span-2">
                <span className="text-zinc-400 uppercase font-bold text-[10px]">Acción Técnica</span>
                <p className="font-semibold text-zinc-800">{inspectVisit.accion_tecnica}</p>
              </div>

              {inspectVisit.lineas && inspectVisit.lineas.length > 0 && (
                <div className="col-span-2">
                  <span className="text-zinc-400 uppercase font-bold text-[10px] block mb-1">
                    Líneas a Presentar
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {inspectVisit.lineas.map(l => (
                      <span
                        key={l.id_linea}
                        className="px-2 py-0.5 bg-zinc-100 border border-zinc-200 rounded text-[10px] font-bold text-zinc-800"
                      >
                        {l.nombre}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {inspectVisit.observaciones && (
                <div className="col-span-2">
                  <span className="text-zinc-400 uppercase font-bold text-[10px]">Observaciones</span>
                  <p className="text-zinc-700 bg-zinc-50 p-2.5 rounded-lg border border-zinc-100 text-xs">
                    {inspectVisit.observaciones}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-zinc-100">
              <button
                onClick={() => setInspectVisit(null)}
                className="px-4 py-2 bg-black text-white text-xs font-bold rounded-xl"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Visit Request Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-zinc-200 p-6 space-y-5 my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                  Formulario Oficial de Solicitud
                </p>
                <h3 className="font-black text-lg text-black">
                  Agendar Nueva Visita Técnica
                </h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-zinc-400 hover:text-black font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-xl p-3">
              <strong>Regla Sabama:</strong> Las visitas pueden agendarse como máximo con <strong>8 días calendario</strong> de anticipación ({todayStr} al {maxDateStr}) y quedan sujetas a disponibilidad del educador y validación del administrador.
            </div>

            <form onSubmit={handleSubmitVisit} className="space-y-4">
              {/* Brand & Educator */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                    Marca Solicitada *
                  </label>
                  <select
                    value={selectedBrand}
                    onChange={e => {
                      setSelectedBrand(parseInt(e.target.value, 10))
                      setSelectedEducator('')
                      setSelectedLines([])
                    }}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black"
                  >
                    <option value={0}>-- Selecciona Marca --</option>
                    {brands.map(b => (
                      <option key={b.id_marca} value={b.id_marca}>
                        {b.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                    Educador Técnico Solicitado *
                  </label>
                  <select
                    value={selectedEducator}
                    onChange={e => setSelectedEducator(e.target.value)}
                    required
                    disabled={!selectedBrand}
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black disabled:bg-zinc-100"
                  >
                    <option value="">-- Selecciona Educador de la Marca --</option>
                    {filteredEducators.map(e => (
                      <option key={e.id_usuario} value={e.id_usuario}>
                        {e.nombre} ({e.correo})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                    Fecha de la Visita *
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    max={maxDateStr}
                    value={visitDate}
                    onChange={e => setVisitDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                    Hora Inicio *
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                    Hora Fin *
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={e => setEndTime(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black font-mono"
                  />
                </div>
              </div>

              {/* Client Selection / Creation */}
              <div className="border border-zinc-200 rounded-xl p-3.5 bg-zinc-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Cliente / Salón a Visitar *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewClientForm(!showNewClientForm)}
                    className="text-[11px] font-bold text-black underline hover:opacity-80"
                  >
                    {showNewClientForm ? '← Seleccionar de lista existente' : '+ Registrar nuevo cliente'}
                  </button>
                </div>

                {showNewClientForm ? (
                  <div className="bg-white border border-zinc-200 rounded-xl p-3 space-y-2.5">
                    <p className="text-xs font-bold text-black">Datos del Nuevo Cliente</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Nombre del Salón / Propietario *"
                        value={newClientName}
                        onChange={e => setNewClientName(e.target.value)}
                        className="px-2.5 py-1.5 border border-zinc-300 rounded-lg text-xs"
                      />
                      <input
                        type="email"
                        placeholder="Correo electrónico *"
                        value={newClientEmail}
                        onChange={e => setNewClientEmail(e.target.value)}
                        className="px-2.5 py-1.5 border border-zinc-300 rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Teléfono"
                        value={newClientPhone}
                        onChange={e => setNewClientPhone(e.target.value)}
                        className="px-2.5 py-1.5 border border-zinc-300 rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Código SAP (opcional)"
                        value={newClientSap}
                        onChange={e => setNewClientSap(e.target.value)}
                        className="px-2.5 py-1.5 border border-zinc-300 rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Dirección registrada"
                        value={newClientAddress}
                        onChange={e => setNewClientAddress(e.target.value)}
                        className="col-span-2 px-2.5 py-1.5 border border-zinc-300 rounded-lg text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCreateClient}
                      disabled={creatingClient}
                      className="px-3 py-1.5 bg-black text-white text-xs font-bold rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                    >
                      {creatingClient ? 'Guardando...' : 'Crear y Seleccionar Cliente'}
                    </button>
                  </div>
                ) : (
                  <select
                    value={selectedClient}
                    onChange={e => {
                      setSelectedClient(e.target.value)
                      const cl = clients.find(c => c.id_cliente === parseInt(e.target.value, 10))
                      if (cl?.direccion && !manualAddress) setManualAddress(cl.direccion)
                    }}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black"
                  >
                    <option value="">-- Buscar / Seleccionar cliente existente ({clients.length}) --</option>
                    {clients.map(c => (
                      <option key={c.id_cliente} value={c.id_cliente}>
                        {c.nombre_propietario} {c.codigo_sap ? `(SAP: ${c.codigo_sap})` : ''} - {c.correo || 'Sin correo'}
                      </option>
                    ))}
                  </select>
                )}

                {/* Manual Address */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700">
                      Dirección Específica de la Visita *
                    </label>
                    <span className="text-[10px] text-zinc-400">Diligenciamiento manual y abierto</span>
                  </div>
                  <input
                    type="text"
                    placeholder="Ej: Cra 15 # 85-32, Salón Bellas Artes, Piso 2"
                    value={manualAddress}
                    onChange={e => setManualAddress(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              {/* Activity & Technical Action */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                    Tipo de Actividad *
                  </label>
                  <select
                    value={selectedActivity}
                    onChange={e => setSelectedActivity(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black"
                  >
                    <option value="">-- Selecciona Actividad --</option>
                    {actividades.map(a => (
                      <option key={a.id_actividad} value={a.nombre}>
                        {a.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                    Acción Técnica *
                  </label>
                  <select
                    value={selectedAction}
                    onChange={e => setSelectedAction(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black"
                  >
                    <option value="">-- Selecciona Acción Técnica --</option>
                    {acciones.map(a => (
                      <option key={a.id_accion} value={a.nombre}>
                        {a.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Product Lines (Multiple Checkbox) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1.5">
                  Líneas de Producto a Presentar (Selección múltiple)
                </label>
                {filteredLines.length === 0 ? (
                  <p className="text-xs text-zinc-400 italic">Selecciona primero la marca para ver sus líneas.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-zinc-50 border border-zinc-200 p-3 rounded-xl max-h-36 overflow-y-auto">
                    {filteredLines.map(line => {
                      const isChecked = selectedLines.includes(line.id_linea)
                      return (
                        <button
                          type="button"
                          key={line.id_linea}
                          onClick={() => toggleLine(line.id_linea)}
                          className={`flex items-center gap-2 p-2 rounded-lg text-left text-xs transition border ${
                            isChecked
                              ? 'bg-black text-white border-black font-bold'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          {isChecked ? (
                            <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          )}
                          <span className="truncate">{line.nombre}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Observations */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                  Observaciones Adicionales
                </label>
                <textarea
                  rows={2}
                  placeholder="Detalles de interés para el educador (perfil del estilista, modelos disponibles, foco comercial)..."
                  value={observations}
                  onChange={e => setObservations(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 hover:bg-zinc-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider bg-black text-white rounded-xl hover:bg-zinc-800 disabled:opacity-50 transition shadow-sm"
                >
                  {submitting ? 'Enviando Solicitud...' : 'Enviar Solicitud al Administrador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
