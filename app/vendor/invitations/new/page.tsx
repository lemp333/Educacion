'use client'
import { useState, useEffect, Suspense } from 'react'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import QRCode from 'qrcode'
import {
  getGroups,
  getClients,
  createInvitation,
  getRemainingCapacity,
} from '@/lib/data-service'
import { CourseGroup, Client, Invitation } from '@/lib/types'
import { ArrowLeft, CheckCircle2, Copy, Download, Image as ImageIcon, QrCode, Share2 } from 'lucide-react'
import { generateInvitationQrCardPng, dataUrlToPngBlob } from '@/lib/qr-image'

function NewInvitationContent() {
  const searchParams = useSearchParams()

  const [currentUser, setCurrentUser] = useState<any>(null)
  const [groups, setGroups] = useState<CourseGroup[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [selectedClientId, setSelectedClientId] = useState('')
  const [slotsAllocated, setSlotsAllocated] = useState(1) // RF-22: cuántas personas puede inscribir
  const [createdInvite, setCreatedInvite] = useState<Invitation | null>(null)
  const [qrImage, setQrImage] = useState('')
  const [qrError, setQrError] = useState('')
  const [formError, setFormError] = useState('')
  const [shareMessage, setShareMessage] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('sabama_user') : null
    const u = stored ? JSON.parse(stored) : null
    setCurrentUser(u)

    async function loadAll() {
      try {
        const clientUrl = u?.id_usuario ? `/api/clientes?id_vendedor=${u.id_usuario}` : '/api/clientes'
        const [resClients, resGroups] = await Promise.all([
          fetch(clientUrl),
          fetch(u?.id_marca ? `/api/grupos?id_marca=${u.id_marca}` : '/api/grupos'),
        ])
        const dClients = await resClients.json()
        const dGroups = await resGroups.json()

        let loadedClients: Client[] = []
        if (dClients.clientes && dClients.clientes.length > 0) {
          loadedClients = dClients.clientes.map((c: any) => ({
            id: String(c.id_cliente),
            full_name: c.nombre_propietario,
            phone: c.telefono || '',
            email: c.correo || '',
            sap_code: c.codigo_sap || null,
            is_client: c.es_cliente,
            wants_contact: c.solicita_contacto,
            city: c.ciudad || '',
            zone: '',
            registered_by_vendor_id: String(c.id_vendedor || u?.id_usuario || ''),
            created_at: c.created_at,
          }))
        } else {
          loadedClients = getClients().filter(c => !u?.id_usuario || c.registered_by_vendor_id === String(u.id_usuario))
        }
        setClients(loadedClients)

        let loadedGroups: CourseGroup[] = []
        if (dGroups.grupos && dGroups.grupos.length > 0) {
          loadedGroups = dGroups.grupos.map((g: any) => ({
            id: String(g.id_grupo),
            group_code: g.codigo_grupo || g.codigo,
            course_id: String(g.id_curso),
            course_name: g.curso_nombre || g.curso,
            brand_id: String(g.id_marca),
            brand_name: g.marca_nombre || g.marca,
            regional_id: g.id_regional ? String(g.id_regional) : null,
            regional_name: g.regional_nombre,
            modality: g.modalidad,
            max_capacity: g.cupo || g.cupo_maximo || 15,
            start_date: g.fecha_inicio,
            end_date: g.fecha_fin,
            sessions: [],
            created_at: g.created_at,
          }))
        } else {
          loadedGroups = getGroups(u?.brand_id || 'brand-loreal').filter(g => !g.is_cancelled)
        }
        setGroups(loadedGroups)

        const paramGroup = searchParams.get('group')
        const paramClient = searchParams.get('client')

        if (paramGroup) setSelectedGroupId(paramGroup)
        else if (loadedGroups.length > 0) setSelectedGroupId(loadedGroups[0].id)

        if (paramClient) setSelectedClientId(paramClient)
        else if (loadedClients.length > 0) setSelectedClientId(loadedClients[0].id)
      } catch (err) {
        console.error(err)
      }
    }
    loadAll()
  }, [searchParams])

  const selectedGroup = groups.find(g => g.id === selectedGroupId)
  const remainingData = selectedGroupId ? getRemainingCapacity(selectedGroupId) : null

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const inviteUrl = createdInvite ? `${origin}/invite/${createdInvite.token}` : ''
  const clientObj = clients.find(c => c.id === selectedClientId)

  useEffect(() => {
    if (!createdInvite || !inviteUrl) return

    let active = true
    generateInvitationQrCardPng({
      inviteUrl,
      courseName: createdInvite.course_name || selectedGroup?.course_name || 'Capacitación',
      groupCode: createdInvite.group_code || selectedGroup?.group_code || '',
      brandName: createdInvite.brand_name || selectedGroup?.brand_name || '',
      clientName: createdInvite.client_name || clientObj?.full_name || '',
      slotsAllocated: createdInvite.slots_allocated,
      modality: selectedGroup?.modality,
    })
      .then(dataUrl => {
        if (active) setQrImage(dataUrl)
      })
      .catch(error => {
        console.error('Error generando el QR de la invitación:', error)
        if (active) setQrError('No se pudo generar la imagen del código QR. Intenta crear la invitación nuevamente.')
      })

    return () => {
      active = false
    }
  }, [createdInvite, inviteUrl, selectedGroup, clientObj])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedGroup || !clientObj || !selectedGroupId || !selectedClientId) return

    setIsCreating(true)
    setFormError('')
    try {
      const inv = await createInvitation({
        group_id: selectedGroupId,
        group_code: selectedGroup.group_code,
        course_id: selectedGroup.course_id,
        course_name: selectedGroup.course_name,
        brand_id: selectedGroup.brand_id,
        brand_name: selectedGroup.brand_name,
        client_id: selectedClientId,
        client_name: clientObj.full_name,
        client_sap: clientObj.sap_code,
        vendor_id: String(currentUser?.id_usuario || 'user-vendor-1'),
        vendor_name: currentUser?.nombre || currentUser?.full_name,
        slots_allocated: Number(slotsAllocated),
      })
      setQrImage('')
      setQrError('')
      setShareMessage('')
      setCreatedInvite(inv)
    } catch (error) {
      console.error('Error creando la invitación:', error)
      setFormError(error instanceof Error ? error.message : 'No se pudo crear la invitación. Intenta nuevamente.')
    } finally {
      setIsCreating(false)
    }
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function downloadQrImage() {
    if (!qrImage || !createdInvite) return

    const link = document.createElement('a')
    link.href = qrImage
    link.download = `invitacion-${createdInvite.group_code || createdInvite.id}.png`
    link.click()
  }

  async function copyQrImageToClipboard() {
    if (!qrImage) return
    setShareMessage('')
    try {
      const blob = await dataUrlToPngBlob(qrImage)
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setShareMessage('Imagen QR copiada al portapapeles. Pégala directo en WhatsApp o correo con Ctrl+V.')
        return
      }
    } catch (error) {
      console.error('No se pudo copiar la imagen al portapapeles:', error)
    }
    downloadQrImage()
    setShareMessage('Tu navegador no permite copiar imágenes directo; descargamos el PNG para que lo adjuntes.')
  }

  async function shareQrImage() {
    if (!qrImage || !createdInvite) return

    setShareMessage('')
    const title = `Invitación ${selectedGroup?.course_name || 'de capacitación'}`
    const text = `Invitación oficial en imagen para ${selectedGroup?.course_name || 'la capacitación'}.`

    if (navigator.share && navigator.canShare) {
      try {
        const imageBlob = await dataUrlToPngBlob(qrImage)
        const imageFile = new File([imageBlob], `invitacion-${createdInvite.group_code || 'qr'}.png`, { type: 'image/png' })
        if (navigator.canShare({ files: [imageFile] })) {
          await navigator.share({ files: [imageFile], title, text })
          setShareMessage('Imagen de la invitación compartida.')
          return
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        console.error('No se pudo compartir la imagen de la invitación:', error)
      }
    }

    await copyQrImageToClipboard()
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/vendor/invitations"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-medium"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver a invitaciones
      </Link>

      {!createdInvite ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-8 shadow-sm space-y-6">
          <div>
            <h1 className="text-xl font-bold text-zinc-900">
              Enviar Invitación a Cliente (RF-22)
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Selecciona el grupo de tu marca, el cliente titular y define cuántas personas puede inscribir en su nombre.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 text-xs">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1">
                Selecciona el Grupo / Curso de tu Marca (RF-21) *
              </label>
              <select
                required
                value={selectedGroupId}
                onChange={e => setSelectedGroupId(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
              >
                {groups.map(g => {
                  const rem = getRemainingCapacity(g.id)
                  return (
                    <option key={g.id} value={g.id} disabled={rem.remaining <= 0}>
                      {g.course_name} ({g.group_code}) — {rem.remaining} cupos libres de {g.max_capacity}
                    </option>
                  )
                })}
              </select>

              {remainingData && (
                <div className="mt-1 text-[11px] text-zinc-400">
                  Cupo total del grupo: <strong>{remainingData.total}</strong> · Ocupados: <strong>{remainingData.occupied}</strong> · Libres: <strong className="text-emerald-600">{remainingData.remaining}</strong>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1">
                Cliente Destinatario (Salón / Tienda) *
              </label>
              <select
                required
                value={selectedClientId}
                onChange={e => setSelectedClientId(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} {c.sap_code ? `(SAP: ${c.sap_code})` : '(Prospecto)'} — {c.city || c.zone}
                  </option>
                ))}
              </select>
            </div>

            {/* RF-22: Indicando cuántas personas puede inscribir */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1">
                Número de Personas que Puede Inscribir (RF-22) *
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={remainingData ? remainingData.remaining : 10}
                  required
                  value={slotsAllocated}
                  onChange={e => setSlotsAllocated(Number(e.target.value))}
                  className="w-28 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-bold text-zinc-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
                />
                <span className="text-[11px] text-zinc-500">
                  El cliente decidirá los nombres de hasta {slotsAllocated} asistente(s) en su enlace.
                </span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <Link
                href="/vendor/invitations"
                className="font-semibold text-zinc-600 hover:text-zinc-800"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={isCreating}
                className="bg-black hover:bg-zinc-800 text-white font-semibold text-xs px-6 py-2.5 rounded-xl shadow-sm transition"
              >
                {isCreating ? 'Creando invitación...' : 'Generar invitación y QR'}
              </button>
            </div>
            {formError && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {formError}
              </p>
            )}
          </form>
        </div>
      ) : (
        /* Invitation created confirmation */
        <div className="bg-white rounded-2xl border border-zinc-200 p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-black text-zinc-900">¡Invitación Generada (RF-22)!</h2>
            <p className="text-xs text-zinc-500">
              Asignaste <strong>{createdInvite.slots_allocated} cupo(s)</strong> a <strong className="text-zinc-800">{createdInvite.client_name}</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-center space-y-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Código QR principal de la invitación</h3>
              <p className="mt-1 text-xs text-zinc-500">
                Un solo código para esta invitación del grupo. Compártelo como imagen para que el cliente lo escanee.
              </p>
            </div>
            {qrImage ? (
              <Image
                src={qrImage}
                alt={`Código QR de invitación para ${selectedGroup?.course_name || 'el grupo'}`}
                width={280}
                height={280}
                unoptimized
                className="mx-auto rounded-xl border border-zinc-200 bg-white p-3"
              />
            ) : qrError ? (
              <p role="alert" className="text-xs font-medium text-red-600">{qrError}</p>
            ) : (
              <div className="mx-auto flex h-[280px] w-[280px] items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-400">
                <QrCode className="h-10 w-10 animate-pulse" />
              </div>
            )}
            <div className="flex flex-col sm:flex-row justify-center gap-2">
              <button
                type="button"
                onClick={shareQrImage}
                disabled={!qrImage}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-3 text-xs font-bold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Share2 className="h-4 w-4" />
                Compartir imagen
              </button>
              <button
                type="button"
                onClick={copyQrImageToClipboard}
                disabled={!qrImage}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ImageIcon className="h-4 w-4" />
                Copiar imagen
              </button>
              <button
                type="button"
                onClick={downloadQrImage}
                disabled={!qrImage}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Descargar PNG
              </button>
            </div>
            <p aria-live="polite" className="text-[11px] text-zinc-500">
              {shareMessage || 'Comparte o copia la imagen directamente para enviarla por WhatsApp o correo sin necesidad de enviar el enlace.'}
            </p>
          </div>

          <details className="rounded-xl border border-zinc-200 px-4 py-3">
            <summary className="cursor-pointer text-xs font-semibold text-zinc-600">
              Ver enlace alternativo
            </summary>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                aria-label="Enlace alternativo de la invitación"
                className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-mono text-zinc-700"
              />
              <button
                type="button"
                onClick={copyToClipboard}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? '¡Copiado!' : 'Copiar enlace'}
              </button>
            </div>
          </details>

          <div className="pt-4 border-t border-zinc-100 flex items-center justify-between">
            <button
              onClick={() => {
                setCreatedInvite(null)
                setQrImage('')
                setQrError('')
                setShareMessage('')
              }}
              className="text-xs font-semibold text-zinc-600 hover:text-black hover:underline"
            >
              Crear otra invitación
            </button>
            <Link
              href={`/invite/${createdInvite.token}`}
              target="_blank"
              className="text-xs font-bold text-zinc-800 hover:underline"
            >
              Ver portal como cliente →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

export default function NewVendorInvitationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-zinc-400">Cargando...</div>}>
      <NewInvitationContent />
    </Suspense>
  )
}
