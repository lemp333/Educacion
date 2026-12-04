'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  getCourses,
  getGroups,
  getEnrollments,
  getAttendances,
  getCertificates,
  getClients,
  getBrands,
} from '@/lib/data-service'
import { Course, CourseGroup, Enrollment, AttendanceRecord, Certificate, Client, Brand } from '@/lib/types'
import {
  BookOpen,
  CalendarDays,
  Users,
  Award,
  Plus,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Tag,
} from 'lucide-react'

export default function AdminDashboardPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [groups, setGroups] = useState<CourseGroup[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [brands, setBrands] = useState<Brand[]>([])

  useEffect(() => {
    setCourses(getCourses())
    setGroups(getGroups())
    setEnrollments(getEnrollments())
    setAttendances(getAttendances())
    setCertificates(getCertificates())
    setClients(getClients())
    setBrands(getBrands())
  }, [])

  const leads = clients.filter(c => !c.is_client && c.wants_contact)

  const stats = [
    {
      label: 'Marcas de la Empresa (RF-06)',
      value: brands.length,
      icon: Tag,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-100',
    },
    {
      label: 'Cursos & Módulos (RF-07, RF-08)',
      value: courses.length,
      icon: BookOpen,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
    },
    {
      label: 'Grupos Realizados (RF-47)',
      value: groups.length,
      icon: CalendarDays,
      color: 'text-pink-600',
      bg: 'bg-pink-50',
      border: 'border-pink-100',
    },
    {
      label: 'Certificados Emitidos (RF-40)',
      value: certificates.filter(c => !c.is_revoked).length,
      icon: Award,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Panel General de Educación
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestión completa de cursos por marca, programación de cohortes, control de asistencia y emisión de certificados.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/courses/new"
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4 text-pink-600" />
            + Nuevo Curso
          </Link>
          <Link
            href="/admin/groups/new"
            className="inline-flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <CalendarDays className="w-4 h-4" />
            Abrir Grupo (RF-09)
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => {
          const Icon = s.icon
          return (
            <div
              key={s.label}
              className={`bg-white rounded-2xl p-5 border ${s.border} shadow-sm flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">{s.label}</span>
                <div className={`p-2 rounded-xl ${s.bg} ${s.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="text-3xl font-black text-slate-900 tracking-tight">{s.value}</div>
            </div>
          )
        })}
      </div>

      {/* Groups in progress & Leads section */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Grupos en curso */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Grupos y Cohortes Abiertas (RF-09, RF-13)
              </h2>
              <p className="text-xs text-slate-400">
                Seguimiento de avance sesión por sesión
              </p>
            </div>
            <Link
              href="/admin/groups"
              className="text-xs font-bold text-pink-600 hover:text-pink-700 flex items-center gap-1"
            >
              Ver todos
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {groups.slice(0, 4).map(group => {
              const enrs = enrollments.filter(e => e.group_id === group.id && e.status === 'active')

              return (
                <div key={group.id} className="p-4 hover:bg-slate-50 transition flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-pink-700 bg-pink-50 px-2 py-0.5 rounded">
                        {group.group_code}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">{group.course_name}</span>
                    </div>
                    <span className="text-slate-400 text-[11px] block mt-1">
                      Marca: {group.brand_name} · Inicia: {group.start_date} · {group.sessions.length} sesiones
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-bold text-slate-800">
                      {enrs.length} / {group.max_capacity} inscritos
                    </span>
                    <span className="block text-[10px] text-slate-400 capitalize">
                      {group.modality}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Prospectos / Leads comerciales (RF-20) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-rose-600" />
              Leads / Solicitud Contacto (RF-20)
            </h2>
            <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
              {leads.length} pendientes
            </span>
          </div>

          <p className="text-xs text-slate-500">
            Personas que aún no son clientes y solicitaron ser contactadas por el equipo de ventas:
          </p>

          <div className="space-y-2.5">
            {leads.map(lead => (
              <div
                key={lead.id}
                className="p-3 rounded-xl border border-slate-100 bg-slate-50 text-xs space-y-1"
              >
                <span className="font-bold text-slate-900 block">{lead.full_name}</span>
                <span className="text-slate-500 text-[11px] block">
                  Tel: {lead.phone} · {lead.city} ({lead.zone})
                </span>
                <span className="text-[10px] text-pink-600 font-semibold block">
                  Solicita información comercial
                </span>
              </div>
            ))}
          </div>

          <Link
            href="/admin/clients"
            className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900 block pt-2"
          >
            Ver padrón completo de clientes →
          </Link>
        </div>
      </div>
    </div>
  )
}
