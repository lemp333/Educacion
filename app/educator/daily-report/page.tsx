'use client'
import { useState, useEffect, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  FileCheck2,
  Calendar,
  Clock,
  MapPin,
  Building,
  User,
  Users,
  Camera,
  Lock,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  CheckSquare,
  Square,
  Beaker,
} from 'lucide-react'

function DailyReportForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const inspectId = searchParams.get('inspect')
  const preTipo = searchParams.get('tipo')
  const preActId = searchParams.get('id')
  const preMarca = searchParams.get('marca')

  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Catalogs
  const [brands, setBrands] = useState<any[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [productLines, setProductLines] = useState<any[]>([])
  const [actividadesCat, setActividadesCat] = useState<any[]>([])
  const [accionesCat, setAccionesCat] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])

  // Form Fields (Sections 1 to 5)
  // Section 1: General
  const [tipoOrigen, setTipoOrigen] = useState<'sesion' | 'visita_tecnica'>('sesion')
  const [idSesion, setIdSesion] = useState<string>('')
  const [idVisita, setIdVisita] = useState<string>('')
  const [idMarca, setIdMarca] = useState<number>(1)
  const [fechaActividad, setFechaActividad] = useState<string>(new Date().toISOString().split('T')[0])
  const [horaInicio, setHoraInicio] = useState<string>('09:00')
  const [horaFin, setHoraFin] = useState<string>('13:00')

  // Section 2: Commercial & Client
  const [selectedVendors, setSelectedVendors] = useState<number[]>([])
  const [idCliente, setIdCliente] = useState<string>('')
  const [clientCode, setClientCode] = useState<string>('')
  const [clientName, setClientName] = useState<string>('')
  const [ciudad, setCiudad] = useState<string>('Bogotá')
  const [claseCliente, setClaseCliente] = useState<string>('A')
  const [tipoCliente, setTipoCliente] = useState<string>('Salón Exclusivo')
  const [tipoActividad, setTipoActividad] = useState<string>('Curso')

  // Section 3: Technical Activity
  const [lugarAccion, setLugarAccion] = useState<string>('Academia Sabama')
  const [accionTecnica, setAccionTecnica] = useState<string>('')
  const [selectedLines, setSelectedLines] = useState<number[]>([])
  const [idCursoRelacionado, setIdCursoRelacionado] = useState<string>('')
  const [numAsistentes, setNumAsistentes] = useState<number>(0)
  const [numModelos, setNumModelos] = useState<number>(0)

  // Section 4: Products Used
  const [tintesDetalle, setTintesDetalle] = useState<string>('')
  const [ampolletasDetalle, setAmpolletasDetalle] = useState<string>('')
  const [decoloranteGramos, setDecoloranteGramos] = useState<number>(0)

  // Section 5: Observations & Evidence
  const [observaciones, setObservaciones] = useState<string>('')
  const [foto1, setFoto1] = useState<string>('')
  const [foto2, setFoto2] = useState<string>('')

  // Read-only inspection record
  const [inspectRecord, setInspectRecord] = useState<any>(null)

  const loadCatalogs = useCallback(async () => {
    try {
      const [resB, resV, resC, resL, resCat, resCourses] = await Promise.all([
        fetch('/api/marcas'),
        fetch('/api/users/vendedores'),
        fetch('/api/clientes'),
        fetch('/api/lineas'),
        fetch('/api/lineas/catalogos'),
        fetch('/api/cursos'),
      ])

      const dB = await resB.json()
      const dV = await resV.json()
      const dC = await resC.json()
      const dL = await resL.json()
      const dCat = await resCat.json()
      const dCourses = await resCourses.json()

      if (dB.marcas) setBrands(dB.marcas)
      if (dV.users) setVendors(dV.users)
      if (dC.clientes) setClients(dC.clientes)
      if (dL.lineas) setProductLines(dL.lineas)
      if (dCat.actividades) setActividadesCat(dCat.actividades)
      if (dCat.acciones) setAccionesCat(dCat.acciones)
      if (dCourses.cursos) setCourses(dCourses.cursos)
    } catch (err) {
      console.error(err)
    }
  }, [])

  const loadInspectRecord = useCallback(async (id: string) => {
    try {
      setLoading(true)
      const res = await fetch(`/api/informes-diarios/${id}`)
      const data = await res.json()
      if (data.success && data.informe) {
        setInspectRecord(data.informe)
      }
    } catch (err) {
      console.error(err)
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
        if (u.id_marca) setIdMarca(u.id_marca)
        if (u.regional_nombre) setCiudad(u.regional_nombre.replace('Regional ', ''))
      }
    } catch {
      // fallback
    }

    loadCatalogs().then(() => {
      if (inspectId) {
        loadInspectRecord(inspectId)
      } else {
        setLoading(false)
        if (preTipo === 'visita_tecnica') {
          setTipoOrigen('visita_tecnica')
          setTipoActividad('Visita Técnica Comercial')
          if (preActId) setIdVisita(preActId)
        } else if (preTipo) {
          setTipoOrigen('sesion')
          setTipoActividad(preTipo.charAt(0).toUpperCase() + preTipo.slice(1))
          if (preActId) setIdSesion(preActId)
        }
        if (preMarca) setIdMarca(parseInt(preMarca, 10))
      }
    })
  }, [inspectId, preTipo, preActId, preMarca, loadCatalogs, loadInspectRecord])

  function toggleVendor(id: number) {
    setSelectedVendors(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  function toggleLine(id: number) {
    setSelectedLines(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  function handleClientSelect(cId: string) {
    setIdCliente(cId)
    const cl = clients.find(c => c.id_cliente === parseInt(cId, 10))
    if (cl) {
      setClientName(cl.nombre_propietario)
      setClientCode(cl.codigo_sap || `CLI-${cl.id_cliente}`)
      if (cl.ciudad) setCiudad(cl.ciudad)
      if (cl.clase_cliente) setClaseCliente(cl.clase_cliente)
      if (cl.tipo_cliente) setTipoCliente(cl.tipo_cliente)
    }
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>, photoIndex: 1 | 2) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const b64 = reader.result as string
      if (photoIndex === 1) setFoto1(b64)
      else setFoto2(b64)
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!currentUser) return

    if (!idCliente) {
      setNotification({ type: 'error', message: 'Selecciona el cliente o salón asociado a la actividad.' })
      return
    }

    try {
      setSubmitting(true)
      setNotification(null)

      const payload = {
        tipo_origen: tipoOrigen,
        id_sesion: idSesion ? parseInt(idSesion, 10) : null,
        id_solicitud_visita: idVisita ? parseInt(idVisita, 10) : null,
        id_marca: idMarca,
        fecha_actividad: fechaActividad,
        id_educador: currentUser.id_usuario,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
        id_cliente: parseInt(idCliente, 10),
        ciudad: ciudad,
        clase_cliente: claseCliente,
        tipo_cliente: tipoCliente,
        tipo_actividad: tipoActividad,
        lugar_accion: lugarAccion,
        accion_tecnica: accionTecnica,
        id_curso: idCursoRelacionado ? parseInt(idCursoRelacionado, 10) : null,
        numero_asistentes: numAsistentes,
        numero_modelos: numModelos,
        tintes_detalle: tintesDetalle,
        ampolletas_detalle: ampolletasDetalle,
        decolorante_gramos: decoloranteGramos,
        observaciones: observaciones,
        evidencia_foto_1: foto1 || null,
        evidencia_foto_2: foto2 || null,
        vendedores: selectedVendors,
        lineas: selectedLines,
      }

      const res = await fetch('/api/informes-diarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (data.success) {
        setNotification({
          type: 'success',
          message: 'Informe diario guardado con éxito y radicado en el sistema. Ha quedado bloqueado para edición.',
        })
        setTimeout(() => {
          router.push('/educator')
        }, 2000)
      } else {
        setNotification({ type: 'error', message: data.error || 'Error al guardar informe.' })
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error de conexión.' })
    } finally {
      setSubmitting(false)
    }
  }

  // Filter lines by selected brand
  const filteredLines = productLines.filter(l => !idMarca || l.id_marca === idMarca)

  if (loading) {
    return <div className="p-12 text-center text-zinc-400 text-sm">Cargando formulario de informe diario...</div>
  }

  // INSPECT MODE (READ-ONLY)
  if (inspectRecord) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/educator"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a Mi Cronograma
        </Link>

        {/* Lock Notice */}
        <div className="bg-zinc-900 text-white rounded-2xl p-5 border border-black flex items-start gap-3 shadow-sm">
          <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-sm text-white">
              Informe Diario Radicado #{inspectRecord.id_informe} — Bloqueado para Edición
            </h3>
            <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
              De acuerdo con las reglas de negocio Sabama, una vez radicado el informe por el educador no puede ser modificado.
              Cualquier corrección o ajuste debe ser solicitado formalmente al Administrador del sistema.
            </p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          {/* Header */}
          <div className="border-b border-zinc-100 pb-4 flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                Detalle del Informe Oficial
              </span>
              <h1 className="text-2xl font-black text-black">
                {inspectRecord.tipo_actividad}
              </h1>
              <p className="text-xs text-zinc-500">
                Educador: <strong className="text-black">{inspectRecord.educador_nombre}</strong> · Marca: <strong className="text-black">{inspectRecord.marca_nombre}</strong>
              </p>
            </div>
            <span className="px-3 py-1 bg-zinc-100 text-zinc-800 text-xs font-bold rounded-lg border border-zinc-200">
              {new Date(inspectRecord.fecha_actividad).toLocaleDateString('es-CO', { dateStyle: 'long' })}
            </span>
          </div>

          {/* Section 1 & 2 info */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">Horario</span>
              <span className="font-mono font-bold text-black">{inspectRecord.hora_inicio?.slice(0,5)} - {inspectRecord.hora_fin?.slice(0,5)}</span>
            </div>
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">Cliente</span>
              <span className="font-bold text-black truncate block">{inspectRecord.cliente_nombre}</span>
              <span className="text-[10px] text-zinc-400 font-mono">SAP: {inspectRecord.codigo_sap || 'N/A'}</span>
            </div>
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">Ciudad / Clase</span>
              <span className="font-semibold text-black">{inspectRecord.ciudad || 'Bogotá'} · Clase {inspectRecord.clase_cliente || 'A'}</span>
            </div>
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">Asistentes / Modelos</span>
              <span className="font-bold text-black">{inspectRecord.numero_asistentes} asist. · {inspectRecord.numero_modelos} mod.</span>
            </div>
          </div>

          {/* Vendedores participantes */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Vendedores Comerciales Participantes
            </h4>
            <div className="flex flex-wrap gap-2">
              {inspectRecord.vendedores && inspectRecord.vendedores.length > 0 ? (
                inspectRecord.vendedores.map((v: any) => (
                  <span key={v.id_usuario} className="px-2.5 py-1 bg-zinc-100 border border-zinc-200 rounded-lg text-xs font-semibold text-zinc-800">
                    {v.nombre} ({v.correo})
                  </span>
                ))
              ) : (
                <span className="text-xs text-zinc-400 italic">No se asociaron vendedores.</span>
              )}
            </div>
          </div>

          {/* Líneas presentadas & Acción */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <h4 className="font-bold uppercase tracking-wider text-zinc-400 mb-1.5">Acción Técnica & Lugar</h4>
              <p className="font-bold text-black">{inspectRecord.accion_tecnica || 'No especificada'}</p>
              <p className="text-zinc-500">{inspectRecord.lugar_accion}</p>
            </div>
            <div>
              <h4 className="font-bold uppercase tracking-wider text-zinc-400 mb-1.5">Líneas de Producto Presentadas</h4>
              <div className="flex flex-wrap gap-1">
                {inspectRecord.lineas && inspectRecord.lineas.length > 0 ? (
                  inspectRecord.lineas.map((l: any) => (
                    <span key={l.id_linea} className="px-2 py-0.5 bg-black text-white rounded text-[10px] font-bold">
                      {l.nombre}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-zinc-400 italic">Ninguna línea registrada.</span>
                )}
              </div>
            </div>
          </div>

          {/* Consumo de productos */}
          <div className="border border-zinc-200 rounded-xl p-4 bg-zinc-50/50 space-y-2 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-zinc-700">Productos Utilizados en la Actividad</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <span className="text-zinc-500 text-[11px] block">Tintes Utilizados:</span>
                <span className="font-semibold text-black">{inspectRecord.tintes_detalle || 'Ninguno'}</span>
              </div>
              <div>
                <span className="text-zinc-500 text-[11px] block">Ampolletas:</span>
                <span className="font-semibold text-black">{inspectRecord.ampolletas_detalle || 'Ninguna'}</span>
              </div>
              <div>
                <span className="text-zinc-500 text-[11px] block">Decolorante (Gramos):</span>
                <span className="font-mono font-bold text-black">{inspectRecord.decolorante_gramos || 0} g</span>
              </div>
            </div>
          </div>

          {/* Observaciones */}
          {inspectRecord.observaciones && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">Observaciones Generales</h4>
              <p className="text-xs text-zinc-700 bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                {inspectRecord.observaciones}
              </p>
            </div>
          )}

          {/* Fotos de Evidencia */}
          {(inspectRecord.evidencia_foto_1 || inspectRecord.evidencia_foto_2) && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">Evidencias Fotográficas</h4>
              <div className="grid grid-cols-2 gap-4">
                {inspectRecord.evidencia_foto_1 && (
                  <img
                    src={inspectRecord.evidencia_foto_1}
                    alt="Evidencia 1"
                    className="w-full h-48 object-cover rounded-xl border border-zinc-200"
                  />
                )}
                {inspectRecord.evidencia_foto_2 && (
                  <img
                    src={inspectRecord.evidencia_foto_2}
                    alt="Evidencia 2"
                    className="w-full h-48 object-cover rounded-xl border border-zinc-200"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // CREATE MODE FORM
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href="/educator"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver a Mi Cronograma
      </Link>

      <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
            <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
              Formulario Oficial de Cierre de Actividad
            </p>
          </div>
          <h1 className="text-2xl font-black text-black tracking-tight mt-1">
            Informe Diario del Educador
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Diligencia todos los apartados requeridos. Una vez guardado, este informe quedará bloqueado y solo el administrador podrá realizar modificaciones.
          </p>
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

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* SECCIÓN 1: INFORMACIÓN GENERAL */}
          <div className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h2 className="text-sm font-black text-black uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 bg-black text-white rounded-full flex items-center justify-center text-[10px]">1</span>
                Información General de la Actividad
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Actividad de Origen *
                </label>
                <select
                  value={tipoOrigen}
                  onChange={e => setTipoOrigen(e.target.value as any)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  <option value="sesion">Sesión Académica (Curso/Taller/Demo)</option>
                  <option value="visita_tecnica">Visita Técnica en Salón</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Marca Asociada *
                </label>
                <select
                  value={idMarca}
                  onChange={e => {
                    setIdMarca(parseInt(e.target.value, 10))
                    setSelectedLines([])
                  }}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  {brands.map(b => (
                    <option key={b.id_marca} value={b.id_marca}>
                      {b.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Fecha de la Actividad *
                </label>
                <input
                  type="date"
                  value={fechaActividad}
                  onChange={e => setFechaActividad(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Regional *
                </label>
                <input
                  type="text"
                  value={currentUser?.regional_nombre || 'Regional Bogotá'}
                  disabled
                  className="w-full px-3 py-2 bg-zinc-100 border border-zinc-200 rounded-xl text-zinc-600 font-semibold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Hora Inicio *
                </label>
                <input
                  type="time"
                  value={horaInicio}
                  onChange={e => setHoraInicio(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Hora Fin *
                </label>
                <input
                  type="time"
                  value={horaFin}
                  onChange={e => setHoraFin(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 2: DATOS COMERCIALES Y DE CLIENTES */}
          <div className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h2 className="text-sm font-black text-black uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 bg-black text-white rounded-full flex items-center justify-center text-[10px]">2</span>
                Datos Comerciales & de Clientes
              </h2>
            </div>

            {/* Vendedores participantes (selección múltiple) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1.5">
                Vendedores Participantes (Selección múltiple)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-zinc-50 border border-zinc-200 p-3 rounded-xl max-h-36 overflow-y-auto">
                {vendors.map(v => {
                  const isChecked = selectedVendors.includes(v.id_usuario)
                  return (
                    <button
                      type="button"
                      key={v.id_usuario}
                      onClick={() => toggleVendor(v.id_usuario)}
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
                      <span className="truncate">{v.nombre}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Cliente / Salón Comercial *
                </label>
                <select
                  value={idCliente}
                  onChange={e => handleClientSelect(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  <option value="">-- Seleccionar cliente ({clients.length}) --</option>
                  {clients.map(c => (
                    <option key={c.id_cliente} value={c.id_cliente}>
                      {c.nombre_propietario} {c.codigo_sap ? `(SAP: ${c.codigo_sap})` : ''} - {c.ciudad || ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Código de Cliente SAP
                </label>
                <input
                  type="text"
                  value={clientCode}
                  onChange={e => setClientCode(e.target.value)}
                  placeholder="Ej. SAP-88019"
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Ciudad de la Actividad *
                </label>
                <input
                  type="text"
                  value={ciudad}
                  onChange={e => setCiudad(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Clase de Cliente
                </label>
                <select
                  value={claseCliente}
                  onChange={e => setClaseCliente(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  <option value="A">Clase A (Alto volumen)</option>
                  <option value="B">Clase B (Medio)</option>
                  <option value="C">Clase C (Estándar)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Tipo de Cliente
                </label>
                <select
                  value={tipoCliente}
                  onChange={e => setTipoCliente(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  <option value="Salón Exclusivo">Salón Exclusivo</option>
                  <option value="Distribuidor / Salón">Distribuidor / Salón</option>
                  <option value="Academia">Academia</option>
                  <option value="Peluquería Independiente">Peluquería Independiente</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECCIÓN 3: ACTIVIDAD TÉCNICA */}
          <div className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h2 className="text-sm font-black text-black uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 bg-black text-white rounded-full flex items-center justify-center text-[10px]">3</span>
                Detalle de la Actividad Técnica
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Tipo de Actividad Realizada *
                </label>
                <select
                  value={tipoActividad}
                  onChange={e => setTipoActividad(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  <option value="Curso">Curso</option>
                  <option value="Taller">Taller</option>
                  <option value="Demostrativo">Demostrativo</option>
                  <option value="Visita Técnica Comercial">Visita Técnica Comercial</option>
                  <option value="Capacitación en Salón">Capacitación en Salón</option>
                  <option value="Diagnóstico Capilar">Diagnóstico Capilar</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Lugar de la Actividad *
                </label>
                <input
                  type="text"
                  value={lugarAccion}
                  onChange={e => setLugarAccion(e.target.value)}
                  placeholder="Ej: Salón Bellas Artes, Distribuidor, Academia"
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Acción Técnica Realizada *
                </label>
                <select
                  value={accionTecnica}
                  onChange={e => setAccionTecnica(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  <option value="">-- Seleccionar Acción Técnica --</option>
                  {accionesCat.map(a => (
                    <option key={a.id_accion} value={a.nombre}>
                      {a.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Curso Relacionado (Si aplica)
                </label>
                <select
                  value={idCursoRelacionado}
                  onChange={e => setIdCursoRelacionado(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                >
                  <option value="">-- Ninguno / No aplica --</option>
                  {courses.map(c => (
                    <option key={c.id_curso} value={c.id_curso}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Número de Asistentes *
                </label>
                <input
                  type="number"
                  min="0"
                  value={numAsistentes}
                  onChange={e => setNumAsistentes(parseInt(e.target.value, 10) || 0)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Número de Modelos Utilizadas *
                </label>
                <input
                  type="number"
                  min="0"
                  value={numModelos}
                  onChange={e => setNumModelos(parseInt(e.target.value, 10) || 0)}
                  required
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono font-bold"
                />
              </div>
            </div>

            {/* Líneas presentadas (selección múltiple) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1.5">
                Líneas Presentadas (Selección múltiple)
              </label>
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
            </div>
          </div>

          {/* SECCIÓN 4: PRODUCTOS UTILIZADOS */}
          <div className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h2 className="text-sm font-black text-black uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 bg-black text-white rounded-full flex items-center justify-center text-[10px]">4</span>
                Productos Utilizados
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Tintes Utilizados (Ref & Tubos)
                </label>
                <input
                  type="text"
                  placeholder="Ej: 7.1 (2 tubos), 9.21 (1 tubo)"
                  value={tintesDetalle}
                  onChange={e => setTintesDetalle(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Ampolletas (Ref & Cantidad)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Semi di Lino Reestructurante (3 amp)"
                  value={ampolletasDetalle}
                  onChange={e => setAmpolletasDetalle(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Decolorante en Gramos (g)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={decoloranteGramos}
                  onChange={e => setDecoloranteGramos(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono font-bold"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 5: OBSERVACIONES Y EVIDENCIAS */}
          <div className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h2 className="text-sm font-black text-black uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 bg-black text-white rounded-full flex items-center justify-center text-[10px]">5</span>
                Observaciones & Evidencias Fotográficas
              </h2>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 mb-1">
                Observaciones Generales
              </label>
              <textarea
                rows={3}
                placeholder="Comentarios sobre la receptividad del cliente, estado del cabello de los modelos, interés comercial..."
                value={observaciones}
                onChange={e => setObservaciones(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl text-xs focus:ring-1 focus:ring-black"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border-2 border-dashed border-zinc-300 rounded-xl p-4 text-center bg-zinc-50 hover:bg-zinc-100 transition">
                <Camera className="w-6 h-6 mx-auto text-zinc-400 mb-2" />
                <span className="text-xs font-bold text-black block mb-1">Fotografía de Evidencia 1</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => handlePhotoUpload(e, 1)}
                  className="text-xs text-zinc-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-black file:text-white"
                />
                {foto1 && (
                  <p className="text-[10px] text-emerald-600 font-bold mt-2">✓ Foto 1 cargada</p>
                )}
              </div>

              <div className="border-2 border-dashed border-zinc-300 rounded-xl p-4 text-center bg-zinc-50 hover:bg-zinc-100 transition">
                <Camera className="w-6 h-6 mx-auto text-zinc-400 mb-2" />
                <span className="text-xs font-bold text-black block mb-1">Fotografía de Evidencia 2</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => handlePhotoUpload(e, 2)}
                  className="text-xs text-zinc-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-black file:text-white"
                />
                {foto2 && (
                  <p className="text-[10px] text-emerald-600 font-bold mt-2">✓ Foto 2 cargada</p>
                )}
              </div>
            </div>
          </div>

          {/* Submission and Locking Confirmation */}
          <div className="pt-4 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Lock className="w-4 h-4 text-zinc-700 shrink-0" />
              <span>Al enviar, el informe se guardará como definitivo y quedará bloqueado.</span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/educator"
                className="px-4 py-2 text-xs font-bold text-zinc-600 hover:bg-zinc-100 rounded-xl"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 text-xs font-bold uppercase tracking-wider bg-black text-white rounded-xl hover:bg-zinc-800 disabled:opacity-50 transition shadow-sm"
              >
                {submitting ? 'Guardando Informe...' : 'Radicar Informe Oficial'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function EducatorDailyReportPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-zinc-400">Cargando...</div>}>
      <DailyReportForm />
    </Suspense>
  )
}
