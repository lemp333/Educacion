'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { CalendarDays, Plus, MapPin, Users, AlertTriangle, ArrowRight, CheckCircle2, Clock, Calendar } from 'lucide-react'

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/grupos')
      const data = await res.json()
      if (data.grupos) {
        setGroups(data.grupos)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleCancelGroup(groupId: number) {
    if (confirm('¿Estás seguro de cancelar este grupo y sus sesiones?')) {
      try {
        await fetch(`/api/grupos/${groupId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ activo: false }),
        })
        load()
      } catch (err) {
        console.error(err)
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
            <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
              Cohortes & Sesiones Académicas
            </p>
          </div>
          <h1 className="text-2xl font-black text-black tracking-tight mt-1">
            Grupos & Programación de Sesiones
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Apertura de cohortes con código único, asignación de educador por módulo y control de avance.
          </p>
        </div>

        <Link
          href="/admin/groups/new"
          className="inline-flex items-center justify-center gap-2 bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Abrir Nuevo Grupo & Sesiones
        </Link>
      </div>

      {loading ? (
        <div className="p-12 text-center text-zinc-400 text-sm">Cargando grupos programados...</div>
      ) : groups.length === 0 ? (
        <div className="p-12 text-center bg-white border border-zinc-200 rounded-2xl">
          <CalendarDays className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
          <p className="font-bold text-zinc-900 text-sm">No hay grupos registrados</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(group => {
            const isCancelled = group.estado === 'cancelado' || group.activo === false

            return (
              <div
                key={group.id_grupo}
                className={`bg-white rounded-2xl border p-6 shadow-sm transition space-y-4 ${
                  isCancelled ? 'border-zinc-300 bg-zinc-50/50 opacity-70' : 'border-zinc-200 hover:border-black'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-black text-black bg-zinc-100 px-2.5 py-1 rounded-md">
                      {group.codigo_grupo || group.codigo}
                    </span>
                    <div>
                      <h3 className="font-black text-black text-base">
                        {group.curso_nombre || group.curso}
                      </h3>
                      <span className="text-[10px] uppercase font-bold text-zinc-500">
                        {group.marca_nombre || group.marca} · {group.modalidad} · {group.tipo_actividad || 'Curso'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <div className="flex items-center gap-1.5 text-zinc-600 font-semibold">
                      <Users className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Cupo Máximo: <strong>{group.cupo_maximo || group.cupo}</strong></span>
                    </div>
                    {!isCancelled ? (
                      <button
                        onClick={() => handleCancelGroup(group.id_grupo)}
                        className="text-xs font-semibold text-zinc-500 hover:text-red-600 hover:underline"
                      >
                        Cancelar Grupo
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-red-800 bg-red-100 px-2 py-0.5 rounded-full">
                        Cancelado
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4 text-xs text-zinc-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Inicio: {group.fecha_inicio ? new Date(group.fecha_inicio).toLocaleDateString('es-CO') : 'Por definir'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Fin: {group.fecha_fin ? new Date(group.fecha_fin).toLocaleDateString('es-CO') : 'Por definir'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="truncate">{group.lugar || group.direccion || 'Lugar Sabama'}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
