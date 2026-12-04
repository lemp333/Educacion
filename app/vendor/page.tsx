'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Send,
  UserPlus,
  Users,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Calendar,
  MapPin,
  Tag,
  ClipboardList,
  ArrowRightLeft,
} from 'lucide-react'

export default function VendorDashboardPage() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [groups, setGroups] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [quotas, setQuotas] = useState<any[]>([])
  const [visits, setVisits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('sabama_user')
      if (stored) {
        const u = JSON.parse(stored)
        setCurrentUser(u)
        loadData(u)
      } else {
        // default vendor
        loadData({ id_usuario: 2, id_marca: 1 })
      }
    } catch {
      loadData({ id_usuario: 2, id_marca: 1 })
    }
  }, [])

  async function loadData(u: any) {
    try {
      setLoading(true)
      const brandId = u.id_marca || 1
      const [resGroups, resClients, resQuotas, resVisits] = await Promise.all([
        fetch(`/api/grupos`),
        fetch(`/api/clientes`),
        fetch(`/api/cupos/vendedor/${u.id_usuario}/todos`),
        fetch(`/api/visitas-tecnicas?id_comercial=${u.id_usuario}`),
      ])

      const dGroups = await resGroups.json()
      const dClients = await resClients.json()
      const dQuotas = await resQuotas.json()
      const dVisits = await resVisits.json()

      if (dGroups.grupos) {
        // Filter by vendor's brand if assigned
        const filtered = dGroups.grupos.filter((g: any) => !u.id_marca || g.id_marca === u.id_marca)
        setGroups(filtered)
      }
      if (dClients.clientes) setClients(dClients.clientes)
      if (dQuotas.cupos) setQuotas(dQuotas.cupos)
      if (dVisits.solicitudes) setVisits(dVisits.solicitudes)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const totalCuposDisponibles = quotas.reduce((acc, q) => acc + (q.cupos_disponibles || 0), 0)
  const pendingVisits = visits.filter(v => v.estado === 'pendiente').length

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800 bg-zinc-100 border border-zinc-200 px-3 py-1 rounded-full mb-2">
            <Tag className="w-3.5 h-3.5" />
            <span>Marca Asignada: {currentUser?.marca_nombre || 'Alfaparf Milano'}</span>
            <span className="text-zinc-400">·</span>
            <span>{currentUser?.regional_nombre || 'Regional Bogotá'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
            Portal Comercial — {currentUser?.nombre_completo || currentUser?.nombre || 'Ejecutivo de Ventas'}
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Gestiona la asignación de cupos de tu regional, solicita visitas técnicas con educadores máster e invita salones a los cursos de tu marca.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/vendor/quotas"
            className="inline-flex items-center gap-2 bg-white hover:bg-zinc-50 border border-zinc-300 text-zinc-900 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <ArrowRightLeft className="w-4 h-4" />
            Mis Cupos ({totalCuposDisponibles})
          </Link>
          <Link
            href="/vendor/visits"
            className="inline-flex items-center gap-2 bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <ClipboardList className="w-4 h-4" />
            Visitas Técnicas
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-zinc-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-1">
            Cupos Disponibles
          </span>
          <span className="text-3xl font-black text-black">{totalCuposDisponibles}</span>
          <Link href="/vendor/quotas" className="text-[11px] text-zinc-500 hover:text-black font-semibold block mt-2">
            Gestionar o transferir →
          </Link>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-zinc-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-1">
            Visitas Técnicas
          </span>
          <span className="text-3xl font-black text-black">{visits.length}</span>
          <span className="text-[11px] text-amber-700 font-semibold block mt-2">
            {pendingVisits} pendientes de aprobación
          </span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-zinc-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-1">
            Clientes en Cartera
          </span>
          <span className="text-3xl font-black text-black">{clients.length}</span>
          <Link href="/vendor/clients" className="text-[11px] text-zinc-500 hover:text-black font-semibold block mt-2">
            Ver directorio →
          </Link>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-zinc-200 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-1">
            Grupos de Mi Marca
          </span>
          <span className="text-3xl font-black text-black">{groups.length}</span>
          <span className="text-[11px] text-zinc-500 block mt-2">
            Programados en regional
          </span>
        </div>
      </div>

      {/* Quick Access Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/vendor/quotas"
          className="p-6 bg-white border border-zinc-200 rounded-2xl hover:border-black transition shadow-sm flex items-start gap-4 group"
        >
          <div className="p-3 bg-zinc-100 rounded-xl group-hover:bg-black group-hover:text-white transition">
            <ArrowRightLeft className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-black text-base text-black flex items-center gap-1.5">
              Administración y Transferencia de Cupos
              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition" />
            </h3>
            <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
              Consulta tus cursos programados. Si no vas a utilizar los cupos asignados por la administración, puedes cederlos directamente a otro vendedor de tu misma regional.
            </p>
          </div>
        </Link>

        <Link
          href="/vendor/visits"
          className="p-6 bg-white border border-zinc-200 rounded-2xl hover:border-black transition shadow-sm flex items-start gap-4 group"
        >
          <div className="p-3 bg-zinc-100 rounded-xl group-hover:bg-black group-hover:text-white transition">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-black text-base text-black flex items-center gap-1.5">
              Solicitud de Visitas Técnicas
              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition" />
            </h3>
            <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
              Agenda el acompañamiento de un educador de tu marca a salones comerciales con hasta 8 días de anticipación (sujeto a disponibilidad y validación).
            </p>
          </div>
        </Link>
      </div>

      {/* Cursos Disponibles */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-black tracking-tight">
            Cursos & Talleres Programados para tu Marca
          </h2>
          <span className="text-xs text-zinc-500 font-mono">
            {groups.length} grupos activos
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-zinc-400 text-xs">Cargando grupos...</div>
        ) : groups.length === 0 ? (
          <div className="p-8 text-center bg-white border border-zinc-200 rounded-2xl">
            <p className="font-bold text-zinc-800 text-sm">No hay grupos programados para tu marca actualmente</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map(g => (
              <div
                key={g.id_grupo}
                className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-black transition flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-mono font-bold text-zinc-500">{g.codigo}</span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-zinc-100 text-zinc-800 rounded">
                      {g.tipo_actividad || 'Curso'}
                    </span>
                  </div>
                  <h3 className="font-black text-base text-black leading-snug mb-2">
                    {g.curso_nombre}
                  </h3>
                  <div className="space-y-1 text-xs text-zinc-600 mb-4">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{g.fecha_inicio ? new Date(g.fecha_inicio).toLocaleDateString('es-CO') : 'Por definir'}</span>
                    </div>
                    {g.lugar && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="truncate">{g.lugar}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-500 font-semibold">
                    Cupo total: <strong>{g.cupo_maximo}</strong>
                  </span>
                  <Link
                    href={`/vendor/invitations/new?groupId=${g.id_grupo}`}
                    className="px-3 py-1.5 bg-black hover:bg-zinc-800 text-white text-xs font-bold rounded-lg transition uppercase tracking-wider inline-flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    Invitar
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
