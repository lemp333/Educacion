'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  MapPin,
  Building,
  User,
  Users,
  Eye,
  Sparkles,
  BookOpen,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  QrCode,
  Tag,
} from 'lucide-react'

interface EducatorTeamSchedule {
  educador: {
    id_usuario: number
    nombre: string
    correo: string
    id_regional?: number
    regional_nombre?: string
    marca_nombre?: string
  }
  total_actividades: number
  actividades: Array<{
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
  }>
}

export default function CoordinatorDashboardPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [teamSchedules, setTeamSchedules] = useState<EducatorTeamSchedule[]>([])
  const [selectedEducatorId, setSelectedEducatorId] = useState<number | 'all'>('all')
  const [loading, setLoading] = useState(true)

  const loadBrandSchedule = useCallback(async (brandId: number) => {
    try {
      setLoading(true)
      const res = await fetch(`/api/cronograma/coordinador?id_marca=${brandId}`)
      const data = await res.json()
      if (data.success && data.educadores) {
        setTeamSchedules(data.educadores)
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
        const brandId = u.id_marca || 1
        loadBrandSchedule(brandId)
      } else {
        router.push('/login')
      }
    } catch {
      router.push('/login')
    }
  }, [router, loadBrandSchedule])

  const currentBrandName = currentUser?.marca_nombre || 'Alfaparf Milano Professional'

  const displayedEducators =
    selectedEducatorId === 'all'
      ? teamSchedules
      : teamSchedules.filter(t => t.educador.id_usuario === selectedEducatorId)

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="border-b border-zinc-200 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800 bg-zinc-100 border border-zinc-200 px-3 py-1 rounded-full mb-2">
              <Tag className="w-3.5 h-3.5" />
              <span>Coordinación Exclusiva: {currentBrandName}</span>
              <span className="text-zinc-400">·</span>
              <span className="text-zinc-500">Solo Lectura</span>
            </div>
            <h1 className="text-2xl font-black text-black tracking-tight mt-1">
              Cronograma de Educadores — Marca {currentBrandName}
            </h1>
            <p className="text-sm text-zinc-600 mt-0.5">
              Supervisa la agenda técnica y académica de los educadores pertenecientes a tu misma marca. No tienes acceso a cronogramas de otras marcas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/educator"
              className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl text-xs font-bold uppercase tracking-wider transition border border-zinc-200"
            >
              Mi Propio Cronograma
            </Link>
            <Link
              href="/educator/daily-report"
              className="px-3.5 py-2 bg-black hover:bg-zinc-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-sm"
            >
              Diligenciar Mi Informe
            </Link>
          </div>
        </div>
      </div>

      {/* Educator filter buttons */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-3">
        <span className="text-xs uppercase font-bold text-zinc-400 mr-2 flex items-center gap-1">
          <Eye className="w-3.5 h-3.5" />
          Filtrar por Educador:
        </span>
        <button
          onClick={() => setSelectedEducatorId('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            selectedEducatorId === 'all'
              ? 'bg-black text-white'
              : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
          }`}
        >
          Todos los Educadores ({teamSchedules.length})
        </button>
        {teamSchedules.map(item => (
          <button
            key={item.educador.id_usuario}
            onClick={() => setSelectedEducatorId(item.educador.id_usuario)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              selectedEducatorId === item.educador.id_usuario
                ? 'bg-black text-white'
                : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
            }`}
          >
            {item.educador.nombre} ({item.total_actividades})
          </button>
        ))}
      </div>

      {/* Schedules list */}
      {loading ? (
        <div className="p-12 text-center text-zinc-400 text-sm">Cargando cronogramas del equipo técnico...</div>
      ) : displayedEducators.length === 0 ? (
        <div className="p-12 text-center bg-white border border-zinc-200 rounded-2xl">
          <Calendar className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
          <p className="font-bold text-zinc-900 text-base">No se encontraron educadores asignados a {currentBrandName}</p>
        </div>
      ) : (
        <div className="space-y-8">
          {displayedEducators.map(team => (
            <div
              key={team.educador.id_usuario}
              className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm space-y-4"
            >
              {/* Educator header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center font-black text-black">
                    <User className="w-5 h-5 text-zinc-700" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-black">
                      {team.educador.nombre}
                    </h3>
                    <p className="text-xs text-zinc-500 font-mono">
                      {team.educador.correo} · {team.educador.regional_nombre || 'Regional Asignada'}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-zinc-500 font-semibold bg-zinc-50 border border-zinc-200 px-3 py-1.5 rounded-xl">
                  {team.total_actividades} actividad(es) programada(s)
                </div>
              </div>

              {/* Activities of this educator */}
              {team.actividades.length === 0 ? (
                <p className="text-xs text-zinc-400 italic py-4 text-center">
                  Este educador no tiene actividades programadas en el periodo actual.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {team.actividades.map(act => (
                    <div
                      key={`${act.tipo_registro}-${act.id_actividad}`}
                      className="bg-zinc-50/70 border border-zinc-200 rounded-xl p-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="font-mono text-[10px] font-bold text-zinc-500">
                            {act.codigo_grupo || `#VT-${act.id_actividad}`}
                          </span>
                          <span className="text-[10px] uppercase font-black px-2 py-0.5 bg-white border border-zinc-200 rounded">
                            {act.tipo_actividad}
                          </span>
                        </div>

                        <h4 className="font-bold text-black text-sm mb-1 line-clamp-2">
                          {act.titulo_actividad}
                        </h4>

                        {act.modulo_nombre && (
                          <p className="text-xs text-zinc-600 mb-2 font-medium">
                            {act.modulo_nombre}
                          </p>
                        )}

                        {act.cliente_nombre && (
                          <p className="text-xs text-zinc-700 mb-2 font-semibold">
                            Salón: {act.cliente_nombre}
                          </p>
                        )}

                        <div className="space-y-1 text-xs text-zinc-600 pt-2 border-t border-zinc-200/60 font-mono">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{new Date(act.fecha).toLocaleDateString('es-CO')}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{act.hora_inicio?.slice(0, 5)} - {act.hora_fin?.slice(0, 5)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                            <span className="truncate">{act.lugar || act.direccion}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-zinc-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-zinc-500">Estado Informe:</span>
                        {act.tiene_informe_diario ? (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Radicado
                          </span>
                        ) : (
                          <span className="text-zinc-400 italic">Pendiente</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
