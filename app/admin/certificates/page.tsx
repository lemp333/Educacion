'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  getEnrollments,
  getCertificates,
  getParticipantProgress,
  issueCertificate,
  revokeCertificate,
} from '@/lib/data-service'
import { Enrollment, Certificate } from '@/lib/types'
import { Award, ShieldCheck, CheckCircle2, XCircle, Search, AlertTriangle, ArrowLeft } from 'lucide-react'

export default function AdminCertificatesPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [message, setMessage] = useState<{ text: string; success: boolean } | null>(null)

  // Revoke modal
  const [revokingCertId, setRevokingCertId] = useState<string | null>(null)
  const [revokeReason, setRevokeReason] = useState('')

  const loadData = useCallback(() => {
    setEnrollments(getEnrollments())
    setCertificates(getCertificates())
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  function handleIssue(enrollmentId: string) {
    const res = issueCertificate(enrollmentId)
    if (res.success) {
      setMessage({
        text: `Certificado ${res.certificate?.certificate_code} emitido con éxito.`,
        success: true,
      })
      loadData()
    } else {
      setMessage({ text: res.error || 'Error al emitir certificado.', success: false })
    }
  }

  function handleRevokeSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!revokingCertId) return
    revokeCertificate(revokingCertId, revokeReason)
    setRevokingCertId(null)
    setRevokeReason('')
    setMessage({ text: 'Certificado anulado exitosamente.', success: true })
    loadData()
  }

  const filteredCerts = certificates.filter(
    c =>
      c.certificate_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.participant_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.participant_cedula.includes(searchTerm)
  )

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
            <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
              Certificación Oficial Sabama
            </p>
          </div>
          <h1 className="text-2xl font-black text-black tracking-tight mt-1">
            Gestión & Emisión de Certificados
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Solo se certifica a participantes con el 100% de asistencia a todas las sesiones del curso o taller certificable.
          </p>
        </div>

        <Link
          href="/verify"
          target="_blank"
          className="inline-flex items-center gap-2 bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <ShieldCheck className="w-4 h-4" />
          Portal Público de Validación
        </Link>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            message.success
              ? 'bg-zinc-900 text-white border border-black'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-red-500" />}
          {message.text}
        </div>
      )}

      {/* Participantes Aptos para Certificar */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-black text-black uppercase tracking-wider flex items-center gap-2">
          <Award className="w-4 h-4 text-black" />
          Avance de Participantes & Habilitación de Certificado
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 font-bold uppercase tracking-wider border-b border-zinc-200">
              <tr>
                <th className="px-4 py-3">Participante (Cédula)</th>
                <th className="px-4 py-3">Grupo / Curso</th>
                <th className="px-4 py-3">Asistencia</th>
                <th className="px-4 py-3">Estado Certificación</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-800 font-medium">
              {enrollments.map(enr => {
                const prog = getParticipantProgress(enr.id)
                if (!prog) return null
                const hasCert = certificates.some(c => c.enrollment_id === enr.id && !c.is_revoked)

                return (
                  <tr key={enr.id} className="hover:bg-zinc-50 transition">
                    <td className="px-4 py-3.5">
                      <span className="font-bold text-black block">{enr.participant_name}</span>
                      <span className="text-[11px] text-zinc-500 font-mono">C.C. {enr.participant_cedula}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-bold text-black block">{enr.course_name}</span>
                      <span className="font-mono text-[10px] text-zinc-500 font-bold">{enr.group_code}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-zinc-200 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              prog.isComplete ? 'bg-black' : 'bg-zinc-400'
                            }`}
                            style={{ width: `${prog.percentage}%` }}
                          />
                        </div>
                        <span className="font-bold text-[11px] font-mono">
                          {prog.attendedCount} / {prog.totalSessions} ({prog.percentage}%)
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {hasCert ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-black bg-zinc-100 px-2.5 py-0.5 rounded border border-zinc-300">
                          <CheckCircle2 className="w-3 h-3" />
                          Certificado Emitido
                        </span>
                      ) : prog.isComplete ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-white bg-black px-2.5 py-0.5 rounded">
                          Apto para Certificar (100%)
                        </span>
                      ) : (
                        <span className="text-[11px] text-zinc-400 italic">
                          Faltan {prog.missingSessions.length} módulo(s)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {!hasCert && prog.isComplete && (
                        <button
                          onClick={() => handleIssue(enr.id)}
                          className="bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-lg transition"
                        >
                          Emitir Certificado
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Certificados Emitidos */}
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-black text-black">
              Registro Oficial de Certificados Emitidos
            </h2>
            <p className="text-xs text-zinc-400">
              Cada certificado posee código único intransferible y puede ser revocado por administración.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por código, nombre o C.C..."
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 pl-9 pr-3 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 font-bold uppercase tracking-wider border-b border-zinc-200">
              <tr>
                <th className="px-4 py-3">Código Único</th>
                <th className="px-4 py-3">Participante</th>
                <th className="px-4 py-3">Curso / Marca</th>
                <th className="px-4 py-3">Fecha Emisión</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-800 font-medium">
              {filteredCerts.map(cert => (
                <tr key={cert.id} className="hover:bg-zinc-50 transition">
                  <td className="px-4 py-3.5 font-mono font-bold text-black">
                    {cert.certificate_code}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-bold text-black block">{cert.participant_name}</span>
                    <span className="text-[11px] text-zinc-500 font-mono">C.C. {cert.participant_cedula}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-semibold text-black block">{cert.course_name}</span>
                    <span className="text-[11px] text-zinc-500">{cert.brand_name}</span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-zinc-600">{cert.issue_date}</td>
                  <td className="px-4 py-3.5">
                    {cert.is_revoked ? (
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-800 bg-red-100 px-2 py-0.5 rounded">
                          <XCircle className="w-3 h-3" />
                          Anulado
                        </span>
                        <span className="block text-[10px] text-zinc-400 mt-0.5 max-w-xs truncate">
                          Motivo: {cert.revoked_reason}
                        </span>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        <CheckCircle2 className="w-3 h-3" />
                        Vigente y Auténtico
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right space-x-2">
                    <Link
                      href={`/verify?code=${cert.certificate_code}`}
                      target="_blank"
                      className="text-xs font-bold text-zinc-700 hover:text-black border border-zinc-300 px-2.5 py-1 rounded-lg hover:bg-zinc-100 transition"
                    >
                      Validar
                    </Link>
                    {!cert.is_revoked && (
                      <button
                        onClick={() => setRevokingCertId(cert.id)}
                        className="text-xs font-semibold text-red-600 hover:text-red-700 border border-red-200 px-2.5 py-1 rounded-lg hover:bg-red-50 transition"
                      >
                        Anular
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Anulación de Certificado */}
      {revokingCertId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 space-y-4">
            <div>
              <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                Auditoría de Certificados
              </p>
              <h3 className="text-lg font-black text-black">
                Anular Certificado Oficial
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Al anular este certificado, el portal público mostrará de inmediato que ha sido revocado. Indica el motivo oficial.
              </p>
            </div>

            <form onSubmit={handleRevokeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Motivo de la Anulación *
                </label>
                <textarea
                  required
                  rows={3}
                  value={revokeReason}
                  onChange={e => setRevokeReason(e.target.value)}
                  placeholder="Ej. Inconsistencia en la auditoría de asistencias o anulación por solicitud de la marca."
                  className="w-full bg-zinc-50 border border-zinc-300 rounded-xl p-3 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRevokingCertId(null)}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 hover:text-black"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded-xl shadow-sm transition"
                >
                  Confirmar Anulación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
