'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { getInvitations, getEnrollments, cancelEnrollment } from '@/lib/data-service'
import { Invitation, Enrollment } from '@/lib/types'
import { generateInvitationQrCardPng, dataUrlToPngBlob } from '@/lib/qr-image'
import {
  Send,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  QrCode,
  Share2,
  Download,
  Image as ImageIcon,
  X,
} from 'lucide-react'

export default function VendorInvitationsPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Modal state for viewing/sharing single invitation QR image
  const [activeQrInv, setActiveQrInv] = useState<Invitation | null>(null)
  const [activeQrImage, setActiveQrImage] = useState<string>('')
  const [qrStatusMsg, setQrStatusMsg] = useState<string>('')

  async function load() {
    try {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('sabama_user') : null
      const u = stored ? JSON.parse(stored) : null
      const vendorId = u?.id_usuario ? String(u.id_usuario) : ''

      const invUrl = vendorId ? `/api/invitaciones?id_vendedor=${vendorId}` : '/api/invitaciones'
      const insUrl = vendorId ? `/api/inscripciones?id_vendedor=${vendorId}` : '/api/inscripciones'

      const [resInv, resIns] = await Promise.all([fetch(invUrl), fetch(insUrl)])
      const [dInv, dIns] = await Promise.all([resInv.json(), resIns.json()])

      if (dInv.invitaciones) {
        setInvitations(
          dInv.invitaciones.map((inv: any) => ({
            id: String(inv.id_invitacion),
            token: inv.token || String(inv.id_invitacion),
            group_id: String(inv.id_grupo),
            group_code: inv.codigo_grupo,
            course_id: String(inv.id_curso || ''),
            course_name: inv.curso_nombre,
            brand_id: String(inv.id_marca || ''),
            brand_name: inv.marca_nombre || '',
            client_id: String(inv.id_cliente),
            client_name: inv.cliente_nombre,
            client_sap: inv.codigo_sap,
            vendor_id: String(inv.id_vendedor),
            vendor_name: inv.vendedor_nombre,
            slots_allocated: inv.cupos_asignados,
            status:
              inv.cupos_utilizados >= inv.cupos_asignados
                ? 'completed'
                : inv.cupos_utilizados > 0
                  ? 'partially_enrolled'
                  : 'pending',
            created_at: inv.fecha_envio || inv.created_at,
          }))
        )
      } else {
        setInvitations(getInvitations(vendorId || 'user-vendor-loreal'))
      }

      if (dIns.inscripciones) {
        setEnrollments(
          dIns.inscripciones.map((ins: any) => ({
            id: String(ins.id_inscripcion),
            invitation_id: ins.id_invitacion ? String(ins.id_invitacion) : undefined,
            group_id: String(ins.id_grupo),
            group_code: ins.codigo_grupo,
            participant_id: String(ins.id_participante),
            participant_name: ins.participante_nombre,
            participant_cedula: ins.cedula,
            client_id: String(ins.id_cliente),
            client_name: ins.cliente_nombre,
            vendor_id: String(ins.id_vendedor),
            enrolled_at: ins.fecha_registro,
            status: ins.estado === 'cancelada' ? 'cancelled' : 'active',
          }))
        )
      } else {
        setEnrollments(getEnrollments())
      }
    } catch {
      setInvitations(getInvitations('user-vendor-loreal'))
      setEnrollments(getEnrollments())
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function openQrModal(inv: Invitation) {
    setActiveQrInv(inv)
    setActiveQrImage('')
    setQrStatusMsg('')
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const inviteUrl = `${origin}/invite/${inv.token}`
    const png = await generateInvitationQrCardPng({
      inviteUrl,
      courseName: inv.course_name || 'Capacitación',
      groupCode: inv.group_code || '',
      brandName: inv.brand_name,
      clientName: inv.client_name,
      slotsAllocated: inv.slots_allocated,
    })
    setActiveQrImage(png)
  }

  async function handleShareQrImage() {
    if (!activeQrImage || !activeQrInv) return
    setQrStatusMsg('')
    const title = `Invitación ${activeQrInv.course_name}`
    const text = `Invitación oficial en imagen para ${activeQrInv.course_name} (${activeQrInv.group_code}).`
    if (navigator.share && navigator.canShare) {
      try {
        const blob = await dataUrlToPngBlob(activeQrImage)
        const file = new File([blob], `invitacion-${activeQrInv.group_code}.png`, { type: 'image/png' })
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title, text })
          setQrStatusMsg('Imagen compartida exitosamente.')
          return
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    await handleCopyQrImage()
  }

  async function handleCopyQrImage() {
    if (!activeQrImage) return
    setQrStatusMsg('')
    try {
      const blob = await dataUrlToPngBlob(activeQrImage)
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setQrStatusMsg('Imagen QR copiada al portapapeles. Pégala directo en WhatsApp o correo con Ctrl+V.')
        return
      }
    } catch {
      // fallback to download
    }
    handleDownloadQrImage()
    setQrStatusMsg('Descargamos el PNG para que puedas adjuntarlo directamente.')
  }

  function handleDownloadQrImage() {
    if (!activeQrImage || !activeQrInv) return
    const link = document.createElement('a')
    link.href = activeQrImage
    link.download = `invitacion-${activeQrInv.group_code || activeQrInv.id}.png`
    link.click()
  }

  function copyInviteLink(token: string, id: string) {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const url = `${origin}/invite/${token}`
    navigator.clipboard.writeText(url)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // RF-28: Cancelar inscripción liberando el cupo
  async function handleCancelEnrollment(enrollmentId: string) {
    if (confirm('¿Deseas cancelar esta inscripción? El cupo del grupo quedará liberado inmediatamente (RF-28).')) {
      try {
        await fetch(`/api/inscripciones/${enrollmentId}`, { method: 'DELETE' })
      } catch {
        // ignore and fallback
      }
      cancelEnrollment(enrollmentId)
      load()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/vendor"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-medium mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver a Mi Panel
          </Link>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
            Invitaciones &amp; Inscripciones (RF-27)
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Comparte el código QR único de cada invitación como imagen o consulta las personas inscritas (RF-28).
          </p>
        </div>

        <Link
          href="/vendor/invitations/new"
          className="inline-flex items-center gap-2 bg-black hover:bg-zinc-800 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <Send className="w-4 h-4" />
          Nueva Invitación (RF-22)
        </Link>
      </div>

      {/* Invitations Table */}
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-4 bg-zinc-50 border-b border-zinc-100 flex items-center justify-between">
          <span className="font-bold text-xs text-zinc-800">
            Invitaciones Emitidas (QR Único por Invitación)
          </span>
          <span className="text-[11px] text-zinc-400">{invitations.length} invitaciones</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 font-semibold border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Cliente Titular</th>
                <th className="px-5 py-3">Grupo / Curso</th>
                <th className="px-5 py-3">Cupos Asignados</th>
                <th className="px-5 py-3">Estado</th>
                <th className="px-5 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-700">
              {invitations.map(inv => {
                const enrolledCount = enrollments.filter(e => e.invitation_id === inv.id && e.status === 'active').length

                return (
                  <tr key={inv.id} className="hover:bg-zinc-50/70 transition">
                    <td className="px-5 py-4">
                      <span className="font-bold text-zinc-900 block">{inv.client_name}</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {inv.client_sap || 'Sin SAP'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-semibold text-zinc-800 block">{inv.course_name}</span>
                      <span className="font-mono text-[10px] text-zinc-400">{inv.group_code}</span>
                    </td>
                    <td className="px-5 py-4 font-bold text-zinc-800">
                      {enrolledCount} / {inv.slots_allocated} personas
                    </td>
                    <td className="px-5 py-4">
                      {inv.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Cupos Completados
                        </span>
                      )}
                      {inv.status === 'partially_enrolled' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-800 bg-blue-100 px-2.5 py-0.5 rounded-full">
                          Parcial ({enrolledCount}/{inv.slots_allocated})
                        </span>
                      )}
                      {inv.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                          <Clock className="w-3 h-3" />
                          Pendiente por Abrir
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => openQrModal(inv)}
                        className="inline-flex items-center gap-1 bg-black hover:bg-zinc-800 text-white font-semibold px-3 py-1.5 rounded-lg transition"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        QR Imagen
                      </button>
                      <button
                        onClick={() => copyInviteLink(inv.token, inv.id)}
                        className="inline-flex items-center gap-1 text-zinc-600 hover:text-zinc-900 border border-zinc-200 px-2.5 py-1.5 rounded-lg hover:bg-zinc-50 transition"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedId === inv.id ? '¡Copiado!' : 'Enlace'}
                      </button>
                      <Link
                        href={`/invite/${inv.token}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-zinc-700 hover:text-black border border-zinc-200 px-2.5 py-1.5 rounded-lg hover:bg-zinc-50 transition font-semibold"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Abrir
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inscripciones registradas con opción de cancelación (RF-27, RF-28) */}
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-4 bg-zinc-50 border-b border-zinc-100 flex items-center justify-between">
          <span className="font-bold text-xs text-zinc-800">
            Personas Inscritas en Grupos (RF-27)
          </span>
          <span className="text-[11px] text-zinc-400">
            {enrollments.filter(e => e.status === 'active').length} inscripciones activas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 font-semibold border-b border-zinc-100">
              <tr>
                <th className="px-5 py-3">Participante</th>
                <th className="px-5 py-3">Cédula</th>
                <th className="px-5 py-3">Cliente / Salón</th>
                <th className="px-5 py-3">Grupo</th>
                <th className="px-5 py-3">Estado</th>
                <th className="px-5 py-3 text-right">Acción (RF-28)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-700">
              {enrollments.map(enr => (
                <tr key={enr.id} className="hover:bg-zinc-50/70 transition">
                  <td className="px-5 py-4 font-bold text-zinc-900">{enr.participant_name}</td>
                  <td className="px-5 py-4 font-mono text-zinc-600">C.C. {enr.participant_cedula}</td>
                  <td className="px-5 py-4 text-zinc-600">{enr.client_name}</td>
                  <td className="px-5 py-4 font-mono font-semibold text-zinc-700">{enr.group_code}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        enr.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      {enr.status === 'active' ? 'Inscrito Activo' : 'Cancelado'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    {enr.status === 'active' && (
                      <button
                        onClick={() => handleCancelEnrollment(enr.id)}
                        className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline"
                      >
                        Cancelar y Liberar Cupo (RF-28)
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Compartir QR Principal como Imagen */}
      {activeQrInv && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-zinc-200 max-w-md w-full p-6 shadow-xl space-y-4 relative">
            <button
              onClick={() => setActiveQrInv(null)}
              aria-label="Cerrar"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-black hover:bg-zinc-100"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1">
              <h3 className="text-base font-black text-zinc-900">Código QR de Invitación (Imagen)</h3>
              <p className="text-xs text-zinc-500">
                {activeQrInv.course_name} · {activeQrInv.client_name}
              </p>
            </div>

            {activeQrImage ? (
              <div className="flex justify-center">
                <img
                  src={activeQrImage}
                  alt={`QR Invitación ${activeQrInv.group_code}`}
                  className="w-64 h-auto rounded-2xl border border-zinc-200 shadow-sm"
                />
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-zinc-400">
                <QrCode className="w-10 h-10 animate-pulse" />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleShareQrImage}
                disabled={!activeQrImage}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold py-2.5 px-3 transition disabled:opacity-50"
              >
                <Share2 className="w-3.5 h-3.5" />
                Compartir
              </button>
              <button
                type="button"
                onClick={handleCopyQrImage}
                disabled={!activeQrImage}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-semibold py-2.5 px-3 transition disabled:opacity-50"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Copiar Img
              </button>
              <button
                type="button"
                onClick={handleDownloadQrImage}
                disabled={!activeQrImage}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold py-2.5 px-3 transition disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar
              </button>
            </div>

            {qrStatusMsg && (
              <p className="text-[11px] text-center font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                {qrStatusMsg}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
