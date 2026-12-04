'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  getBrands,
  getUsers,
  getCourses,
  getGroups,
  getClients,
  getParticipants,
  getInvitations,
  getEnrollments,
  getAttendances,
  getCertificates,
} from '@/lib/data-service'
import { Database, Table, ArrowLeft, RefreshCw, Code, CheckCircle2 } from 'lucide-react'

export default function DatabaseViewerPage() {
  const [activeTab, setActiveTab] = useState<
    | 'brands'
    | 'courses'
    | 'groups'
    | 'clients'
    | 'participants'
    | 'invitations'
    | 'enrollments'
    | 'attendances'
    | 'certificates'
    | 'users'
  >('groups')

  const [brands, setBrands] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [groups, setGroups] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [participants, setParticipants] = useState<any[]>([])
  const [invitations, setInvitations] = useState<any[]>([])
  const [enrollments, setEnrollments] = useState<any[]>([])
  const [attendances, setAttendances] = useState<any[]>([])
  const [certificates, setCertificates] = useState<any[]>([])
  const [jsonView, setJsonView] = useState(false)
  const [notification, setNotification] = useState<string | null>(null)

  function loadData() {
    setBrands(getBrands())
    setUsers(getUsers())
    setCourses(getCourses())
    setGroups(getGroups())
    setClients(getClients())
    setParticipants(getParticipants())
    setInvitations(getInvitations())
    setEnrollments(getEnrollments())
    setAttendances(getAttendances())
    setCertificates(getCertificates())
  }

  useEffect(() => {
    loadData()
  }, [])

  function resetDatabase() {
    if (typeof window !== 'undefined') {
      localStorage.clear()
      loadData()
      setNotification('✅ Base de datos local restaurada a valores iniciales de fábrica.')
      setTimeout(() => setNotification(null), 3000)
    }
  }

  const currentDataset =
    activeTab === 'brands'
      ? brands
      : activeTab === 'courses'
      ? courses
      : activeTab === 'groups'
      ? groups
      : activeTab === 'clients'
      ? clients
      : activeTab === 'participants'
      ? participants
      : activeTab === 'invitations'
      ? invitations
      : activeTab === 'enrollments'
      ? enrollments
      : activeTab === 'attendances'
      ? attendances
      : activeTab === 'certificates'
      ? certificates
      : users

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-pink-600 font-medium mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Visor de Base de Datos Local
            </h1>
            <span className="bg-pink-100 text-pink-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Database className="w-3 h-3" />
              Tablas Oficiales (RF-01 a RF-50)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Visualiza en tiempo real los registros guardados en memoria y almacenamiento local de tu navegador.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setJsonView(!jsonView)}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl hover:bg-slate-50 transition"
          >
            <Code className="w-4 h-4 text-slate-500" />
            {jsonView ? 'Ver Tablas' : 'Ver JSON Crudo'}
          </button>
          <button
            onClick={resetDatabase}
            className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold px-3 py-2 rounded-xl hover:bg-rose-100 transition"
          >
            <RefreshCw className="w-4 h-4" />
            Resetear Datos Demo
          </button>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {[
          { key: 'groups', label: `groups (${groups.length})` },
          { key: 'courses', label: `courses (${courses.length})` },
          { key: 'clients', label: `clients (${clients.length})` },
          { key: 'participants', label: `participants (${participants.length})` },
          { key: 'invitations', label: `invitations (${invitations.length})` },
          { key: 'enrollments', label: `enrollments (${enrollments.length})` },
          { key: 'attendances', label: `attendances (${attendances.length})` },
          { key: 'certificates', label: `certificates (${certificates.length})` },
          { key: 'brands', label: `brands (${brands.length})` },
          { key: 'users', label: `users (${users.length})` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              activeTab === tab.key
                ? 'bg-pink-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Table className="w-3 h-3" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* View Data */}
      {jsonView ? (
        <div className="bg-slate-900 text-slate-200 rounded-2xl p-6 font-mono text-xs overflow-x-auto border border-slate-800">
          <div className="text-slate-400 mb-2 font-sans font-bold text-sm">
            // public.{activeTab} ({currentDataset.length} registros)
          </div>
          <pre>{JSON.stringify(currentDataset, null, 2)}</pre>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-slate-700">
              public.{activeTab}
            </span>
            <span className="text-[11px] text-slate-400">
              {currentDataset.length} filas en la base de datos local
            </span>
          </div>

          <div className="overflow-x-auto">
            {activeTab === 'groups' && (
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 text-slate-600 text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">group_code</th>
                    <th className="px-4 py-3">course_name</th>
                    <th className="px-4 py-3">brand_name</th>
                    <th className="px-4 py-3">modality</th>
                    <th className="px-4 py-3">max_capacity</th>
                    <th className="px-4 py-3">sessions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 text-[11px]">
                  {groups.map((g: any) => (
                    <tr key={g.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-pink-700">{g.group_code}</td>
                      <td className="px-4 py-3 font-sans font-medium text-slate-900">{g.course_name}</td>
                      <td className="px-4 py-3">{g.brand_name}</td>
                      <td className="px-4 py-3 capitalize">{g.modality}</td>
                      <td className="px-4 py-3">{g.max_capacity}</td>
                      <td className="px-4 py-3">{g.sessions?.length || 0} sesiones/días</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'participants' && (
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 text-slate-600 text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">cedula (RF-18)</th>
                    <th className="px-4 py-3">full_name</th>
                    <th className="px-4 py-3">email</th>
                    <th className="px-4 py-3">phone</th>
                    <th className="px-4 py-3">city & barrio</th>
                    <th className="px-4 py-3">eps & emergencia (RF-19)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 text-[11px]">
                  {participants.map((p: any) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-pink-700">{p.cedula}</td>
                      <td className="px-4 py-3 font-sans font-medium text-slate-900">{p.full_name}</td>
                      <td className="px-4 py-3 text-slate-500">{p.email}</td>
                      <td className="px-4 py-3 text-slate-500">{p.phone}</td>
                      <td className="px-4 py-3 font-sans">{p.city} ({p.barrio})</td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.eps ? `${p.eps} - ${p.emergency_contact_name} (${p.emergency_contact_phone})` : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'attendances' && (
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 text-slate-600 text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">scanned_at (RF-33)</th>
                    <th className="px-4 py-3">participant_name</th>
                    <th className="px-4 py-3">cedula</th>
                    <th className="px-4 py-3">registered_by_educator</th>
                    <th className="px-4 py-3">is_manual</th>
                    <th className="px-4 py-3">justification (RF-35)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 text-[11px]">
                  {attendances.map((a: any) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-pink-700">{a.scanned_at}</td>
                      <td className="px-4 py-3 font-sans font-medium text-slate-900">{a.participant_name}</td>
                      <td className="px-4 py-3">C.C. {a.participant_cedula}</td>
                      <td className="px-4 py-3 text-purple-700">{a.registered_by_educator_name}</td>
                      <td className="px-4 py-3 font-bold">{a.is_manual ? 'SI (Manual)' : 'NO (QR)'}</td>
                      <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{a.justification || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Default fallback for other tabs */}
            {!['groups', 'participants', 'attendances'].includes(activeTab) && (
              <div className="p-4">
                <pre className="font-mono text-xs bg-slate-50 p-4 rounded-xl overflow-x-auto">
                  {JSON.stringify(currentDataset, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
