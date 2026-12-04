'use client'
import { useState, useEffect } from 'react'
import {
  getGroups,
  getCourses,
  getBrands,
  getEnrollments,
  getAttendances,
  getCertificates,
  getClients,
  getUsers,
  getRemainingCapacity,
} from '@/lib/data-service'
import { CourseGroup, Course, Brand, Enrollment, AttendanceRecord, Certificate, Client, UserProfile } from '@/lib/types'
import { Download, Search, Table, FileSpreadsheet, CheckCircle2, Users, Award, Tag } from 'lucide-react'

export default function ReportsClient() {
  const [reportType, setReportType] = useState<
    'attendance' | 'occupancy' | 'groups_count' | 'vendors_clients' | 'certificates'
  >('attendance')

  const [groups, setGroups] = useState<CourseGroup[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [users, setUsers] = useState<UserProfile[]>([])
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    setGroups(getGroups())
    setCourses(getCourses())
    setBrands(getBrands())
    setEnrollments(getEnrollments())
    setAttendances(getAttendances())
    setCertificates(getCertificates())
    setClients(getClients())
    setUsers(getUsers())
  }, [])

  // Export generic CSV
  function downloadCSV(headers: string[], rows: (string | number)[][], filename: string) {
    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  // RF-45: Asistencia por sesión, grupo, curso y participante
  function exportAttendanceCSV() {
    const headers = [
      'Grupo',
      'Curso',
      'Fecha Sesion',
      'Participante',
      'Cedula',
      'Hora Escaneo',
      'Educador Registrador',
      'Modalidad Registro',
      'Justificacion',
    ]
    const rows = attendances.map(a => {
      const enr = enrollments.find(e => e.id === a.enrollment_id)
      return [
        a.group_id,
        enr?.course_name || '—',
        a.scanned_at.slice(0, 10),
        a.participant_name,
        a.participant_cedula,
        a.scanned_at.slice(11, 19),
        a.registered_by_educator_name,
        a.is_manual ? 'Manual' : 'QR Escaneado',
        a.justification || '',
      ]
    })
    downloadCSV(headers, rows, 'reporte-asistencia-detallada')
  }

  // RF-46: Ocupación de cada grupo (inscritos frente al cupo)
  function exportOccupancyCSV() {
    const headers = ['Codigo Grupo', 'Curso', 'Marca', 'Modalidad', 'Inscritos', 'Cupo Maximo', 'Ocupacion %', 'Cupos Libres']
    const rows = groups.map(g => {
      const cap = getRemainingCapacity(g.id)
      const pct = cap.total > 0 ? Math.round((cap.occupied / cap.total) * 100) : 0
      return [g.group_code, g.course_name || '', g.brand_name || '', g.modality, cap.occupied, cap.total, `${pct}%`, cap.remaining]
    })
    downloadCSV(headers, rows, 'reporte-ocupacion-grupos')
  }

  // RF-48: Inscripciones por vendedor y cliente
  function exportVendorsClientsCSV() {
    const headers = ['Vendedor', 'Cliente / Salon', 'Codigo SAP', 'Zona', 'Participante', 'Cedula', 'Grupo', 'Fecha Inscripcion']
    const rows = enrollments.map(e => {
      const cl = clients.find(c => c.id === e.client_id)
      return [
        e.vendor_name || '—',
        e.client_name || '—',
        cl?.sap_code || 'Sin SAP',
        cl?.zone || '—',
        e.participant_name || '—',
        e.participant_cedula || '—',
        e.group_code || '—',
        e.enrolled_at.slice(0, 10),
      ]
    })
    downloadCSV(headers, rows, 'reporte-inscripciones-vendedor-cliente')
  }

  // RF-49: Certificados emitidos
  function exportCertificatesCSV() {
    const headers = ['Codigo Certificado', 'Participante', 'Cedula', 'Curso', 'Marca', 'Grupo', 'Horas', 'Fecha Emision', 'Estado']
    const rows = certificates.map(c => [
      c.certificate_code,
      c.participant_name,
      c.participant_cedula,
      c.course_name,
      c.brand_name,
      c.group_code,
      c.total_hours,
      c.issue_date,
      c.is_revoked ? `Anulado (${c.revoked_reason})` : 'Vigente',
    ])
    downloadCSV(headers, rows, 'reporte-certificados-emitidos')
  }

  return (
    <div className="space-y-6">
      {/* Tab navigation for RF-45 to RF-49 */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setReportType('attendance')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            reportType === 'attendance'
              ? 'bg-pink-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Table className="w-3.5 h-3.5" />
          RF-45: Asistencias ({attendances.length})
        </button>

        <button
          onClick={() => setReportType('occupancy')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            reportType === 'occupancy'
              ? 'bg-pink-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          RF-46: Ocupación de Grupos ({groups.length})
        </button>

        <button
          onClick={() => setReportType('groups_count')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            reportType === 'groups_count'
              ? 'bg-pink-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          RF-47: Grupos por Marca
        </button>

        <button
          onClick={() => setReportType('vendors_clients')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            reportType === 'vendors_clients'
              ? 'bg-pink-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          RF-48: Por Vendedor & Cliente ({enrollments.length})
        </button>

        <button
          onClick={() => setReportType('certificates')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            reportType === 'certificates'
              ? 'bg-pink-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          RF-49: Certificados ({certificates.length})
        </button>
      </div>

      {/* 1. REPORT RF-45: ASISTENCIAS */}
      {reportType === 'attendance' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-bold text-xs text-slate-900 block">
                RF-45: Registro Detallado de Asistencias (Sesión, Grupo, Curso y Participante)
              </span>
              <span className="text-[11px] text-slate-400">
                Auditoría completa de escaneos y registros manuales con educador responsable.
              </span>
            </div>
            <button
              onClick={exportAttendanceCSV}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-2 rounded-xl shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV (RF-50)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Participante</th>
                  <th className="px-4 py-3">Cédula</th>
                  <th className="px-4 py-3">Fecha & Hora</th>
                  <th className="px-4 py-3">Educador Responsable</th>
                  <th className="px-4 py-3">Tipo Registro</th>
                  <th className="px-4 py-3">Justificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {attendances.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{a.participant_name}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">C.C. {a.participant_cedula}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{new Date(a.scanned_at).toLocaleString('es-MX')}</td>
                    <td className="px-4 py-3 font-medium text-purple-700">{a.registered_by_educator_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.is_manual ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {a.is_manual ? 'Manual (RF-35)' : 'QR Escaneado'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{a.justification || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. REPORT RF-46: OCUPACIÓN DE GRUPOS */}
      {reportType === 'occupancy' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-bold text-xs text-slate-900 block">
                RF-46: Ocupación de Cada Grupo (Inscritos frente al Cupo)
              </span>
              <span className="text-[11px] text-slate-400">
                Monitoreo de aforo y cupos disponibles en tiempo real.
              </span>
            </div>
            <button
              onClick={exportOccupancyCSV}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-2 rounded-xl shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV (RF-50)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Código Grupo</th>
                  <th className="px-4 py-3">Curso & Marca</th>
                  <th className="px-4 py-3">Modalidad</th>
                  <th className="px-4 py-3 text-center">Inscritos</th>
                  <th className="px-4 py-3 text-center">Cupo Máx</th>
                  <th className="px-4 py-3">Ocupación %</th>
                  <th className="px-4 py-3 text-right">Cupos Libres</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {groups.map(g => {
                  const cap = getRemainingCapacity(g.id)
                  const pct = cap.total > 0 ? Math.round((cap.occupied / cap.total) * 100) : 0

                  return (
                    <tr key={g.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-bold text-pink-700">{g.group_code}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {g.course_name} <span className="block text-[10px] text-slate-400">{g.brand_name}</span>
                      </td>
                      <td className="px-4 py-3 capitalize">{g.modality}</td>
                      <td className="px-4 py-3 text-center font-bold text-slate-800">{cap.occupied}</td>
                      <td className="px-4 py-3 text-center text-slate-500">{cap.total}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-pink-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="font-bold text-[11px]">{pct}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">{cap.remaining}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. REPORT RF-47: GRUPOS REALIZADOS POR CURSO Y MARCA */}
      {reportType === 'groups_count' && (
        <div className="grid md:grid-cols-2 gap-4">
          {brands.map(b => {
            const brandGroups = groups.filter(g => g.brand_id === b.id)
            const brandCourses = courses.filter(c => c.brand_id === b.id)

            return (
              <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="font-bold text-base text-slate-900">{b.name}</span>
                  <span className="font-mono text-xs font-bold text-pink-700 bg-pink-50 px-2.5 py-1 rounded-md">
                    {brandGroups.length} Grupos Realizados (RF-47)
                  </span>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Cursos Oficiales ({brandCourses.length}):
                  </span>
                  {brandCourses.map(c => {
                    const cGroups = brandGroups.filter(g => g.course_id === c.id)
                    return (
                      <div key={c.id} className="p-3 bg-slate-50 rounded-xl flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{c.name}</span>
                        <span className="font-bold text-slate-700">{cGroups.length} grupos abiertos</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* 4. REPORT RF-48: INSCRIPCIONES POR VENDEDOR Y CLIENTE */}
      {reportType === 'vendors_clients' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-bold text-xs text-slate-900 block">
                RF-48: Inscripciones Realizadas por Vendedor y Cliente
              </span>
              <span className="text-[11px] text-slate-400">
                Trazabilidad comercial del vendedor responsable y salón titular.
              </span>
            </div>
            <button
              onClick={exportVendorsClientsCSV}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-2 rounded-xl shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV (RF-50)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Vendedor Responsable</th>
                  <th className="px-4 py-3">Cliente / Salón</th>
                  <th className="px-4 py-3">Código SAP</th>
                  <th className="px-4 py-3">Participante Inscrito</th>
                  <th className="px-4 py-3">Grupo</th>
                  <th className="px-4 py-3">Fecha Inscripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {enrollments.map(e => {
                  const cl = clients.find(c => c.id === e.client_id)
                  return (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-blue-700">{e.vendor_name || '—'}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{e.client_name || '—'}</td>
                      <td className="px-4 py-3 font-mono font-bold text-rose-700">{cl?.sap_code || 'Prospecto'}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">{e.participant_name}</td>
                      <td className="px-4 py-3 font-mono text-pink-700">{e.group_code}</td>
                      <td className="px-4 py-3 text-slate-500">{e.enrolled_at.slice(0, 10)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. REPORT RF-49: CERTIFICADOS */}
      {reportType === 'certificates' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="font-bold text-xs text-slate-900 block">
                RF-49: Certificados Emitidos por Periodo, Curso o Marca
              </span>
              <span className="text-[11px] text-slate-400">
                Registro histórico con código verificable y estado de anulación.
              </span>
            </div>
            <button
              onClick={exportCertificatesCSV}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-2 rounded-xl shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV (RF-50)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Código Certificado (RF-40)</th>
                  <th className="px-4 py-3">Participante</th>
                  <th className="px-4 py-3">Cédula</th>
                  <th className="px-4 py-3">Curso / Marca</th>
                  <th className="px-4 py-3">Grupo</th>
                  <th className="px-4 py-3">Fecha Emisión</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {certificates.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-pink-700">{c.certificate_code}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{c.participant_name}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">C.C. {c.participant_cedula}</td>
                    <td className="px-4 py-3">{c.course_name} ({c.brand_name})</td>
                    <td className="px-4 py-3 font-mono text-purple-700">{c.group_code}</td>
                    <td className="px-4 py-3 text-slate-500">{c.issue_date}</td>
                    <td className="px-4 py-3">
                      {c.is_revoked ? (
                        <span className="text-rose-700 font-bold bg-rose-100 px-2 py-0.5 rounded-full text-[10px]">
                          Anulado (RF-44)
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded-full text-[10px]">
                          Vigente
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
