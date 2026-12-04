'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  Clock,
  MapPin,
  QrCode,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  Filter,
  Sparkles,
  Award,
  BookOpen,
  ClipboardList,
} from 'lucide-react'

interface Activity {
  id_actividad: number
  tipo_registro: 'sesion' | 'visita_tecnica'
  tipo_actividad: 'curso' | 'taller' | 'demostrativo' | 'visita_tecnica'
  titulo_actividad: string
  genera_certificacion?: boolean
  id_marca: number
  marca_nombre: string
  id_grupo?: number
  codigo_grupo?: string
  modalidad?: string
  modulo_numero?: number
  modulo_nombre?: string
  fecha: string
  hora_inicio: string
  hora_fin: string
  lugar: string
  direccion?: string
  estado: string
  id_educador: number
  educador_nombre: string
  cliente_nombre?: string
  comercial_nombre?: string
  tiene_informe_diario: boolean
  id_informe_diario?: number
}

export default function EducatorDashboardPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<string>('todos')
  const [selectedMonth, setSelectedMonth] = useState<string>('')

  const loadSchedule = useCallback(async (educatorId: number) => {
    try {
      setLoading(true)
      const res = await fetch(`/api/cronograma/educador/${educatorId}`)
      const data = await res.json()
      if (data.success) {
        setActivities(data.actividades || [])
      }
    } catch (err) {
      console.error('Error cargando cronograma del educador:', err)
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
        loadSchedule(u.id_usuario)
      } else {
        // default fallback to educator ID 3
        loadSchedule(3)
      }
    } catch {
      loadSchedule(3)
    }
  }, [loadSchedule])

  const filtered = activities.filter(act => {
    if (filterType !== 'todos' && act.tipo_actividad !== filterType) {
      return false
    }
    if (selectedMonth && !act.fecha.startsWith(selectedMonth)) {
      return false
    }
    return true
  })

  function getActivityBadge(act: Activity) {
    switch (act.tipo_actividad) {
      case 'curso':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-black text-white">
            <BookOpen className="w-3 h-3" />
            Curso (Certificable)
          </span>
        )
      case 'taller':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-200 text-zinc-900">
            Taller {act.genera_certificacion ? '· Certificado' : ''}
          </span>
        )
      case 'demostrativo':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-100 text-zinc-700">
            Demostrativo
          </span>
        )
      case 'visita_tecnica':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900">
            <ClipboardList className="w-3 h-3" />
            Visita Técnica Aprobada
          </span>
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-zinc-200 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
              <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
                Agenda Técnica Consolidada
              </p>
            </div>
            <h1 className="text-2xl font-black text-black tracking-tight mt-1">
              Mi Cronograma Ampliado
            </h1>
            <p className="text-sm text-zinc-600 mt-0.5">
              Visualiza todas tus actividades académicas y comerciales: sesiones de cursos, talleres, demostrativos y visitas técnicas aprobadas.
            </p>
          </div>

          <Link
            href="/educator/daily-report"
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 shadow-sm transition"
          >
            <FileCheck2 className="w-4 h-4" />
            Diligenciar Informe Diario
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'todos', label: 'Todas las Actividades' },
            { key: 'curso', label: 'Cursos' },
            { key: 'taller', label: 'Talleres' },
            { key: 'demostrativo', label: 'Demostrativos' },
            { key: 'visita_tecnica', label: 'Visitas Técnicas' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setFilterType(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                filterType === tab.key
                  ? 'bg-black text-white'
                  : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-zinc-400 uppercase font-bold text-[10px]">Filtrar por Mes:</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="px-2.5 py-1 bg-white border border-zinc-200 rounded-lg text-xs font-mono"
          />
          {selectedMonth && (
            <button
              onClick={() => setSelectedMonth('')}
              className="text-xs text-zinc-500 hover:text-black font-bold"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Schedule Activities Grid */}
      {loading ? (
        <div className="p-12 text-center text-zinc-400 text-sm">Cargando cronograma consolidado...</div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-white border border-zinc-200 rounded-2xl">
          <Calendar className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
          <p className="font-bold text-zinc-900 text-base">No hay actividades programadas</p>
          <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
            Cuando la administración programe sesiones de cursos o apruebe visitas técnicas a clientes, se mostrarán automáticamente en este calendario.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(act => {
            const isSesion = act.tipo_registro === 'sesion'
            const dateObj = new Date(act.fecha)
            const formattedDate = dateObj.toLocaleDateString('es-CO', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })

            return (
              <div
                key={`${act.tipo_registro}-${act.id_actividad}`}
                className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-black transition flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    {getActivityBadge(act)}
                    <span className="text-[10px] font-mono font-bold text-zinc-500">
                      {act.codigo_grupo || `#VT-${act.id_actividad}`}
                    </span>
                  </div>

                  <h3 className="font-black text-black text-base leading-snug mb-1">
                    {act.titulo_actividad}
                  </h3>

                  {act.modulo_nombre && (
                    <p className="text-xs font-semibold text-zinc-700 mb-2">
                      {act.modulo_nombre}
                    </p>
                  )}

                  {act.cliente_nombre && (
                    <div className="mb-2 text-xs">
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Cliente / Salón:</span>
                      <p className="font-bold text-black">{act.cliente_nombre}</p>
                      {act.comercial_nombre && (
                        <p className="text-[11px] text-zinc-500">Comercial: {act.comercial_nombre}</p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5 text-xs text-zinc-600 my-3 pt-2 border-t border-zinc-100">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="capitalize font-medium">{formattedDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="font-mono">{act.hora_inicio?.slice(0, 5)} - {act.hora_fin?.slice(0, 5)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{act.lugar || act.direccion}</span>
                    </div>
                  </div>

                  {/* Daily Report indicator */}
                  <div className="pt-2">
                    {act.tiene_informe_diario ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Informe Diario Radicado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        Pendiente Informe Diario
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 mt-4 border-t border-zinc-100 space-y-2">
                  {isSesion && (
                    <Link
                      href={`/educator/session/${act.id_actividad}`}
                      className="w-full inline-flex items-center justify-center gap-2 bg-black hover:bg-zinc-800 text-white text-xs font-bold py-2 px-3 rounded-xl transition uppercase tracking-wider"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Escanear Asistencia QR
                    </Link>
                  )}

                  {!act.tiene_informe_diario ? (
                    <Link
                      href={`/educator/daily-report?tipo=${act.tipo_actividad}&id=${act.id_actividad}&marca=${act.id_marca}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-bold py-2 px-3 rounded-xl transition border border-zinc-200 uppercase tracking-wider"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      Diligenciar Informe
                    </Link>
                  ) : (
                    <Link
                      href={`/educator/daily-report?inspect=${act.id_informe_diario}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 text-zinc-600 hover:text-black text-xs font-bold py-1.5 px-3 transition underline"
                    >
                      Consultar Informe Registrado (Solo Lectura)
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
