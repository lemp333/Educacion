'use client'
import { useState, useEffect } from 'react'
import QRCode from 'qrcode'
import {
  getInvitationByToken,
  getGroupById,
  findParticipantByCedula,
  enrollParticipant,
  getEnrollments,
  getQRPassesForEnrollment,
} from '@/lib/data-service'
import { Invitation, CourseGroup, SessionQRPass, Participant, Enrollment } from '@/lib/types'
import {
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  User,
  Users,
  QrCode,
  Download,
  ShieldCheck,
  Search,
  MessageSquare,
  Mail,
  Share2,
} from 'lucide-react'

export default function InviteClientView({ token }: { token: string }) {
  const [invitation, setInvitation] = useState<Invitation | undefined>(undefined)
  const [group, setGroup] = useState<CourseGroup | undefined>(undefined)
  const [existingEnrollments, setExistingEnrollments] = useState<Enrollment[]>([])
  const [qrPassesByEnrollment, setQrPassesByEnrollment] = useState<Record<string, SessionQRPass[]>>({})
  const [qrImages, setQrImages] = useState<Record<string, string>>({})

  // Form states
  const [cedula, setCedula] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('Bogotá')
  const [address, setAddress] = useState('')
  const [barrio, setBarrio] = useState('')
  const [eps, setEps] = useState('')
  const [emergencyName, setEmergencyName] = useState('')
  const [emergencyRelation, setEmergencyRelation] = useState('')
  const [emergencyPhone, setEmergencyPhone] = useState('')

  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null)
  const [reusedNotice, setReusedNotice] = useState<string | null>(null)

  async function loadData() {
    setFetching(true)
    try {
      const res = await fetch(`/api/invitaciones/by-token/${encodeURIComponent(token)}`)
      const data = await res.json()

      if (res.ok && data.success && data.invitacion) {
        const raw = data.invitacion
        const mappedInv: Invitation = {
          id: String(raw.id_invitacion),
          token: raw.token || token,
          group_id: String(raw.id_grupo),
          group_code: raw.codigo_grupo,
          course_id: String(raw.id_curso || ''),
          course_name: raw.curso_nombre,
          brand_id: String(raw.id_marca || ''),
          brand_name: raw.marca_nombre || 'Sabama',
          client_id: String(raw.id_cliente),
          client_name: raw.cliente_nombre,
          client_sap: raw.codigo_sap,
          vendor_id: String(raw.id_vendedor),
          vendor_name: raw.vendedor_nombre,
          slots_allocated: Number(raw.cupos_asignados),
          status:
            raw.cupos_utilizados >= raw.cupos_asignados
              ? 'completed'
              : raw.cupos_utilizados > 0
                ? 'partially_enrolled'
                : 'pending',
          created_at: raw.fecha_envio || raw.created_at,
        }

        const mappedGroup: CourseGroup = {
          id: String(raw.id_grupo),
          group_code: raw.codigo_grupo,
          course_id: String(raw.id_curso || ''),
          course_name: raw.curso_nombre,
          brand_id: String(raw.id_marca || ''),
          brand_name: raw.marca_nombre || 'Sabama',
          regional_id: null,
          modality: raw.modalidad,
          max_capacity: Number(raw.cupo || 15),
          start_date: raw.fecha_inicio ? String(raw.fecha_inicio).split('T')[0] : '',
          end_date: raw.fecha_fin ? String(raw.fecha_fin).split('T')[0] : '',
          sessions: (raw.sesiones || []).map((s: any, idx: number) => ({
            id: String(s.id_sesion),
            group_id: String(raw.id_grupo),
            module_id: String(s.id_modulo),
            day_number: s.modulo_numero || idx + 1,
            module_title: s.modulo_nombre || `Sesión ${idx + 1}`,
            date: s.fecha ? String(s.fecha).split('T')[0] : '',
            start_time: s.hora_inicio ? String(s.hora_inicio).slice(0, 5) : '',
            end_time: s.hora_fin ? String(s.hora_fin).slice(0, 5) : '',
            location: s.lugar || 'Por definir',
            address: s.direccion || '',
            educator_id: String(s.id_educador || ''),
          })),
          created_at: raw.created_at || new Date().toISOString(),
        }

        const mappedEnrollments: Enrollment[] = (raw.inscripciones || []).map((ins: any) => ({
          id: String(ins.id_inscripcion),
          invitation_id: String(raw.id_invitacion),
          group_id: String(raw.id_grupo),
          group_code: raw.codigo_grupo,
          participant_id: String(ins.id_participante),
          participant_name: ins.participante_nombre,
          participant_cedula: ins.cedula,
          participant_email: ins.correo,
          participant_phone: ins.telefono,
          client_id: String(raw.id_cliente),
          client_name: raw.cliente_nombre,
          vendor_id: String(raw.id_vendedor),
          enrolled_at: ins.fecha_registro,
          status: ins.estado === 'cancelada' ? 'cancelled' : 'active',
        }))

        const passesMap: Record<string, SessionQRPass[]> = {}
        ;(raw.inscripciones || []).forEach((ins: any) => {
          const enrId = String(ins.id_inscripcion)
          passesMap[enrId] = (ins.asistencias || []).map((asis: any, idx: number) => ({
            id: String(asis.id_asistencia),
            enrollment_id: enrId,
            participant_id: String(ins.id_participante),
            participant_name: ins.participante_nombre,
            participant_cedula: ins.cedula,
            group_id: String(raw.id_grupo),
            group_code: raw.codigo_grupo,
            session_id: String(asis.id_sesion),
            day_number: asis.modulo_numero || idx + 1,
            module_title: asis.modulo_nombre || `Día ${idx + 1}`,
            session_date: asis.fecha ? String(asis.fecha).split('T')[0] : '',
            qr_token: asis.qr_token,
          }))
        })

        setInvitation(mappedInv)
        setGroup(mappedGroup)
        setExistingEnrollments(mappedEnrollments)
        setQrPassesByEnrollment(passesMap)
        generateQRImages(passesMap)
        return
      }
    } catch (err) {
      console.error('Error cargando invitación desde el servidor:', err)
    } finally {
      setFetching(false)
    }

    // Fallback to in-memory store
    const inv = getInvitationByToken(token)
    if (inv) {
      setInvitation(inv)
      const grp = getGroupById(inv.group_id)
      setGroup(grp)

      const enrolls = getEnrollments(inv.group_id).filter(e => e.invitation_id === inv.id)
      setExistingEnrollments(enrolls)

      const passesMap: Record<string, SessionQRPass[]> = {}
      for (const enr of enrolls) {
        passesMap[enr.id] = getQRPassesForEnrollment(enr.id)
      }
      setQrPassesByEnrollment(passesMap)
      generateQRImages(passesMap)
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  async function generateQRImages(passesMap: Record<string, SessionQRPass[]>) {
    const imgs: Record<string, string> = {}
    for (const enrId in passesMap) {
      for (const pass of passesMap[enrId]) {
        try {
          const dataUrl = await QRCode.toDataURL(pass.qr_token, {
            width: 280,
            margin: 2,
            color: { dark: '#18181b', light: '#ffffff' },
          })
          imgs[pass.id] = dataUrl
        } catch (e) {
          console.error(e)
        }
      }
    }
    setQrImages(imgs)
  }

  // RF-17: Reutilización automática de participante por Cédula
  async function handleCedulaBlur() {
    const cleanCedula = cedula.trim().replace(/\D/g, '')
    if (!cleanCedula) return
    try {
      const res = await fetch(`/api/participantes/cedula/${cleanCedula}`)
      if (res.ok) {
        const data = await res.json()
        const p = data.participante
        if (p) {
          setFullName(p.nombre || '')
          setEmail(p.correo || '')
          setPhone(p.telefono || '')
          setCity(p.ciudad || 'Bogotá')
          setAddress(p.direccion || '')
          setBarrio(p.barrio || '')
          if (p.eps) setEps(p.eps)
          if (p.contacto_nombre) setEmergencyName(p.contacto_nombre)
          if (p.contacto_parentesco) setEmergencyRelation(p.contacto_parentesco)
          if (p.contacto_telefono) setEmergencyPhone(p.contacto_telefono)
          setReusedNotice('✨ RF-17: Cédula reconocida. Los datos personales han sido recuperados automáticamente.')
          return
        }
      }
    } catch {
      // fallback to memory
    }

    const existing = findParticipantByCedula(cedula)
    if (existing) {
      setFullName(existing.full_name)
      setEmail(existing.email)
      setPhone(existing.phone)
      setCity(existing.city)
      setAddress(existing.address)
      setBarrio(existing.barrio)
      if (existing.eps) setEps(existing.eps)
      if (existing.emergency_contact_name) setEmergencyName(existing.emergency_contact_name)
      if (existing.emergency_contact_relation) setEmergencyRelation(existing.emergency_contact_relation)
      if (existing.emergency_contact_phone) setEmergencyPhone(existing.emergency_contact_phone)

      setReusedNotice('✨ RF-17: Cédula reconocida. Los datos personales han sido recuperados automáticamente.')
    } else {
      setReusedNotice(null)
    }
  }

  async function handleEnrollSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!invitation || !group) return
    setLoading(true)
    setFeedback(null)

    try {
      const cleanCedula = cedula.trim().replace(/\D/g, '')
      let participantId: number | null = null

      // 1. Check if participant exists by cedula
      const checkRes = await fetch(`/api/participantes/cedula/${cleanCedula}`)
      if (checkRes.ok) {
        const checkData = await checkRes.json()
        if (checkData.participante?.id_participante) {
          participantId = checkData.participante.id_participante
        }
      }

      // 2. Create participant if not found
      if (!participantId) {
        const createPartRes = await fetch('/api/participantes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_cliente: parseInt(invitation.client_id, 10),
            nombre: fullName.trim(),
            cedula: cleanCedula,
            correo: email.trim(),
            telefono: phone.trim(),
            ciudad: city.trim(),
            direccion: address.trim(),
            barrio: barrio.trim(),
            eps: group.modality === 'presencial' ? eps.trim() : null,
            contacto_nombre: group.modality === 'presencial' ? emergencyName.trim() : null,
            contacto_parentesco: group.modality === 'presencial' ? emergencyRelation.trim() : null,
            contacto_telefono: group.modality === 'presencial' ? emergencyPhone.trim() : null,
          }),
        })
        const createPartData = await createPartRes.json()
        if (!createPartRes.ok || !createPartData.participante?.id_participante) {
          throw new Error(createPartData.error || 'No se pudo registrar el participante.')
        }
        participantId = createPartData.participante.id_participante
      }

      // 3. Create enrollment (DB trigger generates attendance QR passes)
      const insRes = await fetch('/api/inscripciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_invitacion: parseInt(invitation.id, 10),
          id_grupo: parseInt(invitation.group_id, 10),
          id_participante: participantId,
          id_vendedor: parseInt(invitation.vendor_id, 10),
        }),
      })
      const insData = await insRes.json()
      if (!insRes.ok || !insData.success) {
        throw new Error(insData.error || 'No se pudo confirmar la inscripción.')
      }

      setFeedback({ success: true, message: 'Inscripción confirmada exitosamente. Tus pases QR han sido generados.' })
      setCedula('')
      setFullName('')
      setEmail('')
      setPhone('')
      setAddress('')
      setBarrio('')
      setEps('')
      setEmergencyName('')
      setEmergencyRelation('')
      setEmergencyPhone('')
      setReusedNotice(null)
      await loadData()
    } catch (err: any) {
      setFeedback({ success: false, message: err?.message || 'Error al confirmar la inscripción.' })
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center border border-zinc-200 shadow-sm space-y-3">
          <QrCode className="w-10 h-10 text-zinc-400 animate-pulse mx-auto" />
          <h1 className="text-base font-bold text-zinc-900">Cargando invitación...</h1>
        </div>
      </div>
    )
  }

  if (!invitation || !group) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center border border-zinc-200 shadow-sm space-y-3">
          <div className="text-4xl">🔍</div>
          <h1 className="text-xl font-bold text-zinc-900">Invitación no encontrada</h1>
          <p className="text-xs text-zinc-500">
            El enlace de invitación no es válido o ha expirado. Comunícate con tu asesor comercial.
          </p>
        </div>
      </div>
    )
  }

  const remainingSlots = Math.max(0, invitation.slots_allocated - existingEnrollments.length)

  return (
    <div className="min-h-screen bg-zinc-100 py-10 px-4 flex flex-col items-center">
      <div className="w-full max-w-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-200 text-zinc-800 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            Invitación Oficial — {invitation.brand_name}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight pt-1">
            {invitation.course_name}
          </h1>
          <p className="text-xs text-zinc-500">
            Estimado/a <strong className="text-zinc-800">{invitation.client_name}</strong>
            {invitation.client_sap && ` (SAP: ${invitation.client_sap})`}
          </p>
        </div>

        {/* Group Details Card */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div>
              <span className="font-mono text-xs font-bold text-zinc-800 bg-zinc-100 px-2.5 py-0.5 rounded">
                Grupo: {group.group_code}
              </span>
              <span className="text-xs text-zinc-500 ml-2 font-medium capitalize">
                Modalidad: <strong>{group.modality}</strong>
              </span>
            </div>
            <div className="text-xs text-zinc-700 font-bold bg-zinc-100 px-3 py-1 rounded-full self-start">
              Cupos Asignados: {existingEnrollments.length} de {invitation.slots_allocated} utilizados (RF-22)
            </div>
          </div>

          {/* Sessions schedule */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
              Calendario de Sesiones (Un Día = Un Módulo):
            </span>
            <div className="grid sm:grid-cols-2 gap-2 text-xs">
              {group.sessions.map(s => (
                <div key={s.id} className="p-2.5 rounded-xl border border-zinc-100 bg-zinc-50 space-y-0.5">
                  <div className="font-bold text-zinc-800 flex items-center justify-between">
                    <span>Día {s.day_number}: {s.date}</span>
                    <span className="text-[10px] text-zinc-500">{s.start_time} - {s.end_time}</span>
                  </div>
                  <p className="text-zinc-600 text-[11px] truncate">{s.module_title}</p>
                  <p className="text-[10px] text-zinc-400 truncate">{s.location} - {s.address}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* FEEDBACK NOTICE */}
        {feedback && (
          <div
            className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
              feedback.success
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {feedback.success ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
            <div>{feedback.message}</div>
          </div>
        )}

        {/* RF-23, RF-16, RF-19: Form to register participant if slots remaining */}
        {remainingSlots > 0 ? (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-zinc-200 shadow-md space-y-5">
            <div>
              <h2 className="text-lg font-bold text-zinc-900">
                Inscribir Participante ({remainingSlots} cupo(s) disponible(s)) (RF-23)
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Indica quién asistirá en representación de tu salón. Si ya ha participado antes, escribe la cédula y el sistema cargará sus datos (RF-17).
              </p>
            </div>

            {reusedNotice && (
              <div className="p-3 bg-zinc-100 border border-zinc-200 text-zinc-800 rounded-xl text-xs font-medium">
                {reusedNotice}
              </div>
            )}

            <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Cédula / Documento de Identidad (RF-16, RF-18) *
                  </label>
                  <input
                    type="text"
                    required
                    value={cedula}
                    onChange={e => setCedula(e.target.value)}
                    onBlur={handleCedulaBlur}
                    placeholder="Número de cédula..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-bold text-zinc-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Nombre Completo del Asistente *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Nombre y apellidos"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="asistente@email.com"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Teléfono Celular / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+57 300 000 0000"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400/30"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Ciudad *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Dirección *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="Calle, carrera o avenida"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Barrio *
                  </label>
                  <input
                    type="text"
                    required
                    value={barrio}
                    onChange={e => setBarrio(e.target.value)}
                    placeholder="Barrio o sector"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:bg-white"
                  />
                </div>
              </div>

              {/* RF-19: Requisitos obligatorios en cursos presenciales */}
              {group.modality === 'presencial' && (
                <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-3">
                  <span className="font-bold text-black block text-xs">
                    Datos Médicos y de Emergencia Obligatorios en Modalidad Presencial (RF-19):
                  </span>

                  <div className="grid sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] text-zinc-600 mb-0.5">EPS *</label>
                      <input
                        type="text"
                        required
                        value={eps}
                        onChange={e => setEps(e.target.value)}
                        placeholder="Sura, Sanitas..."
                        className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-zinc-600 mb-0.5">Contacto Emergencia *</label>
                      <input
                        type="text"
                        required
                        value={emergencyName}
                        onChange={e => setEmergencyName(e.target.value)}
                        placeholder="Nombre familiar"
                        className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-zinc-600 mb-0.5">Parentesco *</label>
                      <input
                        type="text"
                        required
                        value={emergencyRelation}
                        onChange={e => setEmergencyRelation(e.target.value)}
                        placeholder="Esposo, Madre..."
                        className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-zinc-600 mb-0.5">Tel. Emergencia *</label>
                      <input
                        type="tel"
                        required
                        value={emergencyPhone}
                        onChange={e => setEmergencyPhone(e.target.value)}
                        placeholder="300 000 0000"
                        className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-black hover:bg-zinc-800 text-white font-bold text-xs py-3 px-4 rounded-2xl shadow-md transition disabled:opacity-50"
              >
                {loading ? 'Confirmando inscripción...' : 'Confirmar Inscripción y Generar Códigos QR (RF-29)'}
              </button>
            </form>
          </div>
        ) : (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold text-center">
            ✓ Todos los cupos asignados a esta invitación ({invitation.slots_allocated}) ya han sido registrados con éxito.
          </div>
        )}

        {/* RF-29 & RF-30: Códigos QR exclusivos por participante, grupo y CADA DÍA de clase */}
        {existingEnrollments.length > 0 && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-zinc-700" />
              Pases de Asistencia con Código QR por Día (RF-29, RF-30)
            </h2>

            {existingEnrollments.map(enr => {
              const passes = qrPassesByEnrollment[enr.id] || []

              return (
                <div
                  key={enr.id}
                  className="bg-white rounded-3xl border border-zinc-200 p-6 sm:p-8 shadow-md space-y-5"
                >
                  <div className="border-b border-zinc-100 pb-3">
                    <span className="font-bold text-zinc-900 text-base block">
                      {enr.participant_name}
                    </span>
                    <span className="text-xs text-zinc-400">
                      Cédula: C.C. {enr.participant_cedula} · Inscrito el {new Date(enr.enrolled_at).toLocaleDateString('es-CO')}
                    </span>
                  </div>

                  {/* QR Cards for each day of class */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {passes.map(pass => {
                      const qrDataUrl = qrImages[pass.id]

                      return (
                        <div
                          key={pass.id}
                          className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex flex-col items-center justify-between text-center space-y-3"
                        >
                          <div>
                            <span className="font-mono text-[10px] font-black text-black bg-zinc-200 px-2 py-0.5 rounded">
                              DÍA {pass.day_number}
                            </span>
                            <span className="text-[11px] font-bold text-zinc-800 block mt-1 line-clamp-1">
                              {pass.module_title}
                            </span>
                            <span className="text-[10px] text-zinc-400 block">{pass.session_date}</span>
                          </div>

                          {qrDataUrl && (
                            <div className="bg-white p-2.5 rounded-2xl border border-zinc-200 shadow-sm inline-block">
                              <img
                                src={qrDataUrl}
                                alt={`QR Día ${pass.day_number}`}
                                className="w-36 h-36 rounded-xl"
                              />
                            </div>
                          )}

                          <div className="w-full space-y-2">
                            <span className="font-mono text-[9px] text-zinc-400 block truncate">
                              {pass.qr_token}
                            </span>
                            {qrDataUrl && (
                              <div className="space-y-1.5">
                                <a
                                  href={qrDataUrl}
                                  download={`QR-Dia${pass.day_number}-${pass.participant_cedula}.png`}
                                  className="inline-flex items-center justify-center gap-1.5 w-full bg-black hover:bg-zinc-800 text-white font-semibold text-[10px] py-2 px-3 rounded-xl transition"
                                >
                                  <Download className="w-3 h-3 text-white" />
                                  Descargar Imagen QR
                                </a>

                                <div className="grid grid-cols-2 gap-1.5">
                                  <a
                                    href={`https://wa.me/?text=${encodeURIComponent(
                                      `¡Hola ${enr.participant_name}! Te comparto tu Pase Oficial con Código QR para el curso "${group.course_name}" (${invitation.brand_name}).\n\n📅 Día ${pass.day_number}: ${pass.module_title}\n📆 Fecha: ${pass.session_date}\n🎫 Pase: ${pass.qr_token}\n\nPresenta tu código QR abriendo este enlace:\n${typeof window !== 'undefined' ? window.location.origin : ''}/invite/${token}`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] py-1.5 px-2 rounded-lg transition"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    WhatsApp
                                  </a>

                                  <a
                                    href={`mailto:${enr.participant_email || ''}?subject=${encodeURIComponent(
                                      `Pase de Asistencia QR - Día ${pass.day_number} - ${group.course_name}`
                                    )}&body=${encodeURIComponent(
                                      `Hola ${enr.participant_name},\n\nAquí tienes tu Pase Oficial de Asistencia para el curso "${group.course_name}".\n\nDía ${pass.day_number}: ${pass.module_title}\nFecha: ${pass.session_date}\nCódigo de Pase: ${pass.qr_token}\n\nPuedes visualizar tu código QR en el siguiente enlace:\n${typeof window !== 'undefined' ? window.location.origin : ''}/invite/${token}\n\n¡Te esperamos!`
                                    )}`}
                                    className="inline-flex items-center justify-center gap-1 bg-zinc-800 hover:bg-black text-white font-bold text-[9px] py-1.5 px-2 rounded-lg transition"
                                  >
                                    <Mail className="w-3 h-3" />
                                    Enviar Email
                                  </a>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="text-[11px] text-zinc-400 text-center pt-2">
                    Presenta cada código QR al educador correspondiente a la fecha de la sesión para registrar tu asistencia.
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
