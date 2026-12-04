import {
  Brand,
  UserProfile,
  UserRole,
  Course,
  CourseGroup,
  CourseSession,
  CourseModality,
  Client,
  Participant,
  Invitation,
  Enrollment,
  SessionQRPass,
  AttendanceRecord,
  Certificate,
  Regional,
  ProductLine,
  VendorQuota,
  QuotaTransfer,
  TechnicalVisitRequest,
  ScheduleActivity,
  DailyReport,
} from './types'

const API_BASE = typeof window !== 'undefined' ? '/api' : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api')

// In-memory cache synced with PostgreSQL
let memoryBrands: Brand[] = []
let memoryUsers: UserProfile[] = []
let memoryCourses: Course[] = []
let memoryGroups: CourseGroup[] = []
let memoryClients: Client[] = []
let memoryParticipants: Participant[] = []
let memoryInvitations: Invitation[] = []
let memoryEnrollments: Enrollment[] = []
let memoryAttendances: AttendanceRecord[] = []
let memoryCertificates: Certificate[] = []
let memoryQrPasses: SessionQRPass[] = []
let memoryRegionales: Regional[] = []
let isInitialized = false

interface ApiCourseSession {
  id_sesion: number
  id_grupo: number
  id_modulo: number
  id_educador: number
  fecha?: string | null
  hora_inicio?: string | null
  hora_fin?: string | null
  lugar?: string | null
  direccion?: string | null
  estado?: string
  modulo_numero?: number | null
  modulo_nombre?: string | null
  educador_nombre?: string | null
}

interface ApiCourseGroup {
  id_grupo: number
  codigo_grupo: string
  id_curso: number
  curso?: string
  curso_nombre?: string
  id_marca?: number
  marca?: string
  marca_nombre?: string
  id_regional?: number | null
  regional_nombre?: string | null
  modalidad?: CourseModality
  cupo?: number
  cupo_maximo?: number
  fecha_inicio?: string
  fecha_fin?: string
  estado?: string
  sesiones?: ApiCourseSession[]
  created_at?: string
}

function mapCourseSession(session: ApiCourseSession): CourseSession {
  return {
    id: String(session.id_sesion),
    group_id: String(session.id_grupo),
    day_number: session.modulo_numero || 1,
    module_id: String(session.id_modulo),
    module_title: session.modulo_nombre || '',
    date: session.fecha ? session.fecha.split('T')[0] : '',
    start_time: session.hora_inicio ? session.hora_inicio.slice(0, 5) : '08:00',
    end_time: session.hora_fin ? session.hora_fin.slice(0, 5) : '12:00',
    location: session.lugar || '',
    address: session.direccion || '',
    educator_id: String(session.id_educador),
    educator_name: session.educador_nombre || '',
    is_cancelled: session.estado === 'cancelada',
  }
}

function mapCourseGroup(group: ApiCourseGroup): CourseGroup {
  return {
    id: String(group.id_grupo),
    group_code: group.codigo_grupo,
    course_id: String(group.id_curso),
    course_name: group.curso || group.curso_nombre,
    brand_id: String(group.id_marca),
    brand_name: group.marca || group.marca_nombre,
    regional_id: group.id_regional ? String(group.id_regional) : null,
    regional_name: group.regional_nombre || undefined,
    modality: group.modalidad || 'presencial',
    max_capacity: group.cupo || group.cupo_maximo || 15,
    start_date: group.fecha_inicio ? group.fecha_inicio.split('T')[0] : '',
    end_date: group.fecha_fin ? group.fecha_fin.split('T')[0] : '',
    is_cancelled: group.estado === 'cancelado',
    sessions: (group.sesiones || []).map(mapCourseSession),
    created_at: group.created_at || new Date().toISOString(),
  }
}

// Helper fetcher
export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  const res = await fetch(url, { ...options, headers })
  const data = await res.json()
  if (!res.ok || data.success === false) {
    throw new Error(data.error || 'Error en la petición al servidor')
  }
  return data
}

// Global synchronization with PostgreSQL cursos_sabama
export async function syncFromDatabase(): Promise<void> {
  if (typeof window === 'undefined') return
  try {
    const [marcasRes, usersRes, cursosRes, gruposRes, clientesRes, partRes, invRes, insRes, certRes, regRes] = await Promise.all([
      apiFetch<{ success: boolean; marcas: any[] }>('/marcas').catch(() => ({ marcas: [] })),
      apiFetch<{ success: boolean; users: any[] }>('/users').catch(() => ({ users: [] })),
      apiFetch<{ success: boolean; cursos: any[] }>('/cursos').catch(() => ({ cursos: [] })),
      apiFetch<{ success: boolean; grupos: any[] }>('/grupos').catch(() => ({ grupos: [] })),
      apiFetch<{ success: boolean; clientes: any[] }>('/clientes').catch(() => ({ clientes: [] })),
      apiFetch<{ success: boolean; participantes: any[] }>('/participantes').catch(() => ({ participantes: [] })),
      apiFetch<{ success: boolean; invitaciones: any[] }>('/invitaciones').catch(() => ({ invitaciones: [] })),
      apiFetch<{ success: boolean; inscripciones: any[] }>('/inscripciones').catch(() => ({ inscripciones: [] })),
      apiFetch<{ success: boolean; certificados: any[] }>('/certificaciones').catch(() => ({ certificados: [] })),
      apiFetch<{ success: boolean; regionales: any[] }>('/regionales').catch(() => ({ regionales: [] })),
    ])

    // Map Regionales
    memoryRegionales = (regRes.regionales || []).map((r: any) => ({
      id: String(r.id_regional),
      name: r.nombre,
      is_active: r.activa
    }))

    // Map Marcas
    memoryBrands = (marcasRes.marcas || []).map((m: any) => ({
      id: String(m.id_marca),
      name: m.nombre,
      description: m.nombre,
      logo_url: undefined
    }))

    // Map Users
    memoryUsers = (usersRes.users || []).map((u: any) => {
      let role: UserRole = 'educator'
      if (u.rol_nombre === 'administrador') role = 'admin'
      else if (u.rol_nombre === 'vendedor') role = 'vendor'
      else if (u.rol_nombre === 'coordinador') role = 'coordinator'

      return {
        id: String(u.id_usuario),
        email: u.correo,
        full_name: u.nombre,
        role,
        brand_id: u.id_marca ? String(u.id_marca) : null,
        brand_name: u.marca_nombre,
        regional_id: u.id_regional ? String(u.id_regional) : null,
        regional_name: u.regional_nombre,
        phone: undefined,
        is_active: u.activo,
        created_at: u.created_at
      }
    })

    // Map Courses
    memoryCourses = (cursosRes.cursos || []).map((c: any) => ({
      id: String(c.id_curso),
      brand_id: String(c.id_marca),
      brand_name: c.marca_nombre,
      name: c.nombre,
      description: c.descripcion || '',
      is_active: c.estado === 'activo',
      activity_type: c.tipo_actividad || 'curso',
      generates_certificate: c.genera_certificacion ?? true,
      modules: (c.modulos || []).map((mod: any) => ({
        id: String(mod.id_modulo),
        course_id: String(mod.id_curso),
        module_number: mod.numero,
        title: mod.nombre,
        description: mod.descripcion || ''
      })),
      created_at: c.created_at
    }))

    // Map Groups
    memoryGroups = (gruposRes.grupos || []).map((g: ApiCourseGroup) => mapCourseGroup(g))

    // Map Clients
    memoryClients = (clientesRes.clientes || []).map((cl: any) => ({
      id: String(cl.id_cliente),
      full_name: cl.nombre_propietario,
      phone: cl.telefono || '',
      email: cl.correo || '',
      sap_code: cl.codigo_sap,
      is_client: cl.es_cliente,
      wants_contact: cl.solicita_contacto,
      city: cl.ciudad || 'Bogotá',
      client_class: cl.clase_cliente || 'Salón de Belleza',
      client_type: cl.tipo_cliente || 'Directo',
      registered_by_vendor_id: '1',
      created_at: cl.created_at
    }))

    // Map Participants
    memoryParticipants = (partRes.participantes || []).map((p: any) => ({
      id: String(p.id_participante),
      client_id: String(p.id_cliente),
      client_name: p.cliente_nombre,
      client_sap: p.codigo_sap,
      full_name: p.nombre,
      cedula: p.cedula,
      email: p.correo,
      phone: p.telefono,
      city: p.ciudad || 'Bogotá',
      address: p.direccion || '',
      barrio: p.barrio || '',
      eps: p.eps,
      emergency_contact_name: p.contacto_nombre,
      emergency_contact_relation: p.contacto_parentesco,
      emergency_contact_phone: p.contacto_telefono,
      created_at: p.created_at
    }))

    // Map Invitations
    memoryInvitations = (invRes.invitaciones || []).map((inv: any) => ({
      id: String(inv.id_invitacion),
      token: inv.token,
      group_id: String(inv.id_grupo),
      group_code: inv.codigo_grupo,
      course_id: String(inv.id_curso || ''),
      course_name: inv.curso_nombre,
      brand_id: String(inv.id_marca || ''),
      brand_name: inv.marca_nombre,
      client_id: String(inv.id_cliente),
      client_name: inv.cliente_nombre,
      client_sap: inv.codigo_sap,
      vendor_id: String(inv.id_vendedor),
      vendor_name: inv.vendedor_nombre,
      slots_allocated: inv.cupos_asignados,
      status: inv.estado === 'enviada' ? 'pending' : inv.estado,
      created_at: inv.fecha_envio || inv.created_at
    }))

    // Map Enrollments
    const newQrPasses: SessionQRPass[] = []
    const newAttendances: AttendanceRecord[] = []

    memoryEnrollments = (insRes.inscripciones || []).map((ins: any) => {
      if (Array.isArray(ins.asistencias)) {
        ins.asistencias.forEach((asis: any) => {
          newQrPasses.push({
            id: String(asis.id_asistencia),
            enrollment_id: String(ins.id_inscripcion),
            participant_id: String(ins.id_participante),
            participant_name: ins.participante_nombre,
            participant_cedula: ins.cedula,
            group_id: String(ins.id_grupo),
            group_code: ins.codigo_grupo,
            session_id: String(asis.id_sesion),
            day_number: asis.modulo_numero || 1,
            module_title: asis.modulo_nombre || '',
            session_date: asis.fecha ? asis.fecha.split('T')[0] : '',
            qr_token: asis.qr_token
          })

          if (asis.estado === 'presente') {
            newAttendances.push({
              id: String(asis.id_asistencia),
              session_id: String(asis.id_sesion),
              group_id: String(asis.id_grupo),
              enrollment_id: String(ins.id_inscripcion),
              participant_id: String(ins.id_participante),
              participant_name: ins.participante_nombre,
              participant_cedula: ins.cedula,
              scanned_at: asis.fecha_escaneo || new Date().toISOString(),
              registered_by_educator_id: String(asis.id_educador || '3'),
              registered_by_educator_name: asis.educador_nombre || 'Educador',
              is_manual: asis.metodo === 'manual',
              justification: asis.justificacion
            })
          }
        })
      }
      return {
        id: String(ins.id_inscripcion),
        invitation_id: ins.id_invitacion ? String(ins.id_invitacion) : '',
        group_id: String(ins.id_grupo),
        group_code: ins.codigo_grupo,
        course_id: String(ins.id_curso || ''),
        course_name: ins.curso_nombre,
        brand_id: String(ins.id_marca || ''),
        participant_id: String(ins.id_participante),
        participant_name: ins.participante_nombre,
        participant_cedula: ins.cedula,
        participant_email: ins.participante_correo,
        participant_phone: ins.participante_telefono,
        client_id: String(ins.id_cliente),
        client_name: ins.cliente_nombre,
        vendor_id: String(ins.id_vendedor),
        vendor_name: ins.vendedor_nombre,
        enrolled_at: ins.fecha_registro,
        status: ins.estado === 'confirmada' ? 'active' : 'cancelled'
      }
    })

    if (newQrPasses.length > 0) memoryQrPasses = newQrPasses
    if (newAttendances.length > 0) memoryAttendances = newAttendances

    // Map Certificates
    memoryCertificates = (certRes.certificados || []).map((cert: any) => ({
      id: String(cert.id_certificacion),
      certificate_code: cert.codigo_certificado,
      enrollment_id: String(cert.id_inscripcion),
      participant_id: String(cert.id_participante),
      participant_name: cert.participante_nombre,
      participant_cedula: cert.cedula,
      course_id: String(cert.id_curso || ''),
      course_name: cert.curso_nombre,
      brand_id: String(cert.id_marca || ''),
      brand_name: cert.marca_nombre,
      group_id: String(cert.id_grupo),
      group_code: cert.codigo_grupo,
      issue_date: cert.fecha_emision,
      total_hours: 16,
      is_revoked: cert.estado === 'anulado'
    }))

    isInitialized = true
  } catch (err) {
    console.error('Error al sincronizar con PostgreSQL:', err)
  }
}

// Initial client trigger
if (typeof window !== 'undefined') {
  syncFromDatabase()
}

// ----------------------------------------------------
// 1. REGIONALES, MARCAS & USUARIOS
// ----------------------------------------------------
export function getRegionales(): Regional[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryRegionales
}

export function getBrands(): Brand[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryBrands
}

export function saveBrand(brand: Omit<Brand, 'id'>): Brand {
  const newBrand: Brand = {
    ...brand,
    id: 'brand-' + Date.now(),
  }
  memoryBrands.push(newBrand)
  apiFetch<{ success: boolean; marca: any }>('/marcas', {
    method: 'POST',
    body: JSON.stringify({ nombre: brand.name, activa: true })
  }).then(syncFromDatabase).catch(console.error)
  return newBrand
}

export function getUsers(): UserProfile[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryUsers
}

export function saveUser(user: Omit<UserProfile, 'id' | 'created_at'>): UserProfile {
  const newUser: UserProfile = {
    ...user,
    id: 'user-' + Date.now(),
    created_at: new Date().toISOString(),
  }
  memoryUsers.push(newUser)
  let id_rol = 3
  if (user.role === 'admin') id_rol = 1
  else if (user.role === 'vendor') id_rol = 2
  else if (user.role === 'coordinator') id_rol = 4

  apiFetch<{ success: boolean; user: any }>('/users', {
    method: 'POST',
    body: JSON.stringify({
      nombre: user.full_name,
      correo: user.email,
      password: 'password123',
      id_rol,
      id_marca: (id_rol === 2 || id_rol === 4) && user.brand_id ? parseInt(user.brand_id, 10) : null,
      id_regional: user.regional_id ? parseInt(user.regional_id, 10) : null
    })
  }).then(syncFromDatabase).catch(console.error)
  return newUser
}

export function toggleUserStatus(userId: string): boolean {
  const user = memoryUsers.find(u => u.id === userId)
  if (!user) return false
  user.is_active = !user.is_active
  apiFetch(`/users/${userId}/toggle-active`, {
    method: 'PATCH',
    body: JSON.stringify({ activo: user.is_active })
  }).then(syncFromDatabase).catch(console.error)
  return true
}

// ----------------------------------------------------
// 2. CURSOS, TALLERES & DEMOSTRATIVOS
// ----------------------------------------------------
export function getCourses(brandId?: string): Course[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  if (brandId && brandId !== 'all') {
    return memoryCourses.filter(c => c.brand_id === brandId)
  }
  return memoryCourses
}

export function saveCourse(
  courseData: Omit<Course, 'id' | 'created_at'>,
  modulesData?: { module_number: number; title: string; description: string }[]
): Course {
  const finalModules = modulesData || (courseData.modules || []).map((m, idx) => ({
    module_number: m.module_number || (idx + 1),
    title: m.title,
    description: m.description || ''
  }))

  const newCourse: Course = {
    ...courseData,
    id: 'course-' + Date.now(),
    modules: finalModules.map((m, idx) => ({
      id: 'mod-' + Date.now() + '-' + idx,
      course_id: 'course-' + Date.now(),
      ...m
    })),
    created_at: new Date().toISOString(),
  }
  memoryCourses.push(newCourse)

  apiFetch<{ success: boolean; curso: any }>('/cursos', {
    method: 'POST',
    body: JSON.stringify({
      id_marca: parseInt(courseData.brand_id, 10),
      nombre: courseData.name,
      descripcion: courseData.description,
      estado: courseData.is_active ? 'activo' : 'inactivo',
      tipo_actividad: courseData.activity_type || 'curso',
      genera_certificacion: courseData.generates_certificate ?? true,
      modulos: finalModules.map(m => ({
        numero: m.module_number,
        nombre: m.title,
        descripcion: m.description
      }))
    })
  }).then(syncFromDatabase).catch(console.error)

  return newCourse
}

// ----------------------------------------------------
// 3. GRUPOS & SESIONES
// ----------------------------------------------------
export function getGroups(brandId?: string): CourseGroup[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  if (brandId && brandId !== 'all') {
    return memoryGroups.filter(g => g.brand_id === brandId)
  }
  return memoryGroups
}

export function getGroupById(groupId: string): CourseGroup | undefined {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryGroups.find(g => g.id === groupId)
}

export async function getSessionDetails(
  sessionId: string
): Promise<{ session: CourseSession; group: CourseGroup }> {
  const { sesion } = await apiFetch<{ success: boolean; sesion: ApiCourseSession }>(
    `/sesiones/${encodeURIComponent(sessionId)}`
  )
  const { grupo } = await apiFetch<{ success: boolean; grupo: ApiCourseGroup }>(
    `/grupos/${encodeURIComponent(String(sesion.id_grupo))}`
  )
  const group = mapCourseGroup(grupo)
  const session = group.sessions.find(item => item.id === String(sesion.id_sesion))

  if (!session) {
    throw new Error(`La sesión ${sessionId} no pertenece al grupo ${sesion.id_grupo}.`)
  }

  return { session, group }
}

export function checkEducatorConflict(
  educatorId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeSessionId?: string
): { hasConflict: boolean; conflictingSession?: CourseSession } {
  for (const group of memoryGroups) {
    if (group.is_cancelled) continue
    for (const session of group.sessions || []) {
      if (excludeSessionId && session.id === excludeSessionId) continue
      if (session.is_cancelled) continue
      if (session.educator_id === educatorId && session.date === date) {
        if (startTime < session.end_time && endTime > session.start_time) {
          return { hasConflict: true, conflictingSession: session }
        }
      }
    }
  }
  return { hasConflict: false }
}

export function saveGroup(groupData: Omit<CourseGroup, 'id' | 'created_at'>): CourseGroup {
  const newGroup: CourseGroup = {
    ...groupData,
    id: 'grp-' + Date.now(),
    created_at: new Date().toISOString(),
  }
  memoryGroups.push(newGroup)

  apiFetch<{ success: boolean; grupo: any }>('/grupos', {
    method: 'POST',
    body: JSON.stringify({
      id_curso: parseInt(groupData.course_id, 10),
      codigo_grupo: groupData.group_code,
      modalidad: groupData.modality,
      cupo: groupData.max_capacity,
      fecha_inicio: groupData.start_date,
      fecha_fin: groupData.end_date,
      id_regional: groupData.regional_id ? parseInt(groupData.regional_id, 10) : null,
      estado: 'abierto',
      sesiones: (groupData.sessions || []).map(s => ({
        id_modulo: s.module_id ? parseInt(s.module_id, 10) : null,
        id_educador: parseInt(s.educator_id, 10),
        fecha: s.date,
        hora_inicio: s.start_time,
        hora_fin: s.end_time,
        lugar: s.location,
        direccion: s.address
      }))
    })
  }).then(syncFromDatabase).catch(console.error)

  return newGroup
}

export function rescheduleSession(
  sessionId: string,
  newDate: string,
  newStartTime: string,
  newEndTime: string,
  newEducatorId?: string
): boolean {
  for (const group of memoryGroups) {
    const session = (group.sessions || []).find(s => s.id === sessionId)
    if (session) {
      session.date = newDate
      session.start_time = newStartTime
      session.end_time = newEndTime
      if (newEducatorId) session.educator_id = newEducatorId
      apiFetch(`/sesiones/${sessionId}`, {
        method: 'PUT',
        body: JSON.stringify({
          fecha: newDate,
          hora_inicio: newStartTime,
          hora_fin: newEndTime,
          id_educador: newEducatorId ? parseInt(newEducatorId, 10) : undefined
        })
      }).then(syncFromDatabase).catch(console.error)
      return true
    }
  }
  return false
}

export function cancelGroup(groupId: string): boolean {
  const group = memoryGroups.find(g => g.id === groupId)
  if (!group) return false
  group.is_cancelled = true
  apiFetch(`/grupos/${groupId}`, {
    method: 'PUT',
    body: JSON.stringify({ estado: 'cancelado' })
  }).then(syncFromDatabase).catch(console.error)
  return true
}

// ----------------------------------------------------
// 4. CLIENTES & PARTICIPANTES
// ----------------------------------------------------
export function getClients(): Client[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryClients
}

export function saveClient(clientData: Omit<Client, 'id' | 'created_at'>): Client {
  if (!clientData.email || clientData.email.trim() === '') {
    throw new Error('El correo electrónico del cliente es obligatorio para el registro e invitaciones.')
  }

  const newClient: Client = {
    ...clientData,
    id: 'client-' + Date.now(),
    created_at: new Date().toISOString(),
  }
  memoryClients.push(newClient)

  apiFetch<{ success: boolean; cliente: any }>('/clientes', {
    method: 'POST',
    body: JSON.stringify({
      codigo_sap: clientData.sap_code,
      nombre_propietario: clientData.full_name,
      telefono: clientData.phone,
      correo: clientData.email,
      ciudad: clientData.city,
      clase_cliente: clientData.client_class,
      tipo_cliente: clientData.client_type,
      es_cliente: clientData.is_client,
      solicita_contacto: clientData.wants_contact
    })
  }).then(syncFromDatabase).catch(console.error)

  return newClient
}

export function findClientBySAP(sapCode: string): Client | undefined {
  if (!sapCode) return undefined
  return memoryClients.find(c => c.sap_code && c.sap_code.toLowerCase() === sapCode.toLowerCase())
}

export function getParticipants(): Participant[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryParticipants
}

export function findParticipantByCedula(cedula: string): Participant | undefined {
  if (!cedula) return undefined
  const clean = cedula.replace(/\D/g, '')
  return memoryParticipants.find(p => p.cedula.replace(/\D/g, '') === clean)
}

export function saveParticipant(
  partData: Omit<Participant, 'id' | 'created_at'>,
  isPresencial = false
): Participant {
  if (isPresencial) {
    if (!partData.eps || partData.eps.trim() === '') {
      throw new Error('RF-19: En cursos presenciales es obligatoria la EPS.')
    }
    if (
      !partData.emergency_contact_name ||
      !partData.emergency_contact_phone ||
      partData.emergency_contact_name.trim() === '' ||
      partData.emergency_contact_phone.trim() === ''
    ) {
      throw new Error('RF-19: En cursos presenciales es obligatorio el contacto de emergencia completo.')
    }
  }

  const newPart: Participant = {
    ...partData,
    id: 'part-' + Date.now(),
    created_at: new Date().toISOString(),
  }
  memoryParticipants.push(newPart)

  apiFetch<{ success: boolean; participante: any }>('/participantes', {
    method: 'POST',
    body: JSON.stringify({
      id_cliente: parseInt(partData.client_id, 10),
      nombre: partData.full_name,
      cedula: partData.cedula,
      correo: partData.email,
      telefono: partData.phone,
      ciudad: partData.city,
      direccion: partData.address,
      barrio: partData.barrio,
      eps: partData.eps,
      contacto_emergencia: {
        nombre: partData.emergency_contact_name,
        parentesco: partData.emergency_contact_relation || 'Familiar',
        telefono: partData.emergency_contact_phone
      }
    })
  }).then(syncFromDatabase).catch(console.error)

  return newPart
}

// ----------------------------------------------------
// 5. INVITACIONES & INSCRIPCIONES
// ----------------------------------------------------
export function getInvitations(vendorId?: string, brandId?: string): Invitation[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  let list = memoryInvitations
  if (vendorId) list = list.filter(i => i.vendor_id === vendorId)
  if (brandId && brandId !== 'all') list = list.filter(i => i.brand_id === brandId)
  return list
}

export function getInvitationByToken(token: string): Invitation | undefined {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryInvitations.find(i => i.token === token || i.id === token)
}

export async function createInvitation(
  invData: Omit<Invitation, 'id' | 'token' | 'status' | 'created_at'>
): Promise<Invitation> {
  const response = await apiFetch<{
    success: boolean
    invitacion: {
      id_invitacion: number
      token: string
      id_grupo: number
      id_cliente: number
      id_vendedor: number
      cupos_asignados: number
      created_at?: string
      fecha_envio?: string
    }
  }>('/invitaciones', {
    method: 'POST',
    body: JSON.stringify({
      id_cliente: parseInt(invData.client_id, 10),
      id_grupo: parseInt(invData.group_id, 10),
      id_vendedor: parseInt(invData.vendor_id, 10),
      cupos_asignados: invData.slots_allocated
    })
  })

  const saved = response.invitacion
  if (!saved?.id_invitacion || !saved.token) {
    throw new Error('El servidor no devolvió un token válido para la invitación.')
  }

  const newInv: Invitation = {
    ...invData,
    id: String(saved.id_invitacion),
    token: saved.token,
    group_id: String(saved.id_grupo),
    client_id: String(saved.id_cliente),
    vendor_id: String(saved.id_vendedor),
    slots_allocated: Number(saved.cupos_asignados),
    status: 'pending',
    created_at: saved.created_at || saved.fecha_envio || new Date().toISOString(),
  }
  memoryInvitations.push(newInv)
  void syncFromDatabase()
  return newInv
}

export function getEnrollments(groupId?: string): Enrollment[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  if (groupId) {
    return memoryEnrollments.filter(e => e.group_id === groupId && e.status === 'active')
  }
  return memoryEnrollments
}

export function getRemainingCapacity(groupId: string): { total: number; occupied: number; remaining: number } {
  const group = getGroupById(groupId)
  if (!group) return { total: 0, occupied: 0, remaining: 0 }
  const occupied = getEnrollments(groupId).length
  return {
    total: group.max_capacity,
    occupied,
    remaining: Math.max(0, group.max_capacity - occupied),
  }
}

export function enrollParticipant(
  arg1: any,
  arg2?: any
): { success: boolean; message: string; enrollment?: Enrollment; passes?: SessionQRPass[] } {
  let enrollmentData: any

  if (typeof arg1 === 'string' && arg2) {
    const invitation = getInvitationByToken(arg1)
    if (!invitation) {
      return { success: false, message: 'Invitación no válida.' }
    }
    const savedPart = saveParticipant(arg2, false)
    enrollmentData = {
      invitation_id: invitation.id,
      group_id: invitation.group_id,
      participant_id: savedPart.id,
      participant_name: savedPart.full_name,
      participant_cedula: savedPart.cedula,
      participant_email: savedPart.email,
      participant_phone: savedPart.phone,
      client_id: invitation.client_id,
      client_name: invitation.client_name,
      vendor_id: invitation.vendor_id,
      vendor_name: invitation.vendor_name,
    }
  } else {
    enrollmentData = arg1
  }

  const newEnrollment: Enrollment = {
    ...enrollmentData,
    id: 'enr-' + Date.now(),
    enrolled_at: new Date().toISOString(),
    status: 'active',
  }
  memoryEnrollments.push(newEnrollment)

  const group = getGroupById(enrollmentData.group_id)
  const passes: SessionQRPass[] = []
  if (group && group.sessions) {
    group.sessions.forEach(session => {
      const qrPass: SessionQRPass = {
        id: 'pass-' + Date.now() + '-' + session.day_number,
        enrollment_id: newEnrollment.id,
        participant_id: enrollmentData.participant_id,
        participant_name: enrollmentData.participant_name || '',
        participant_cedula: enrollmentData.participant_cedula || '',
        group_id: group.id,
        group_code: group.group_code,
        session_id: session.id,
        day_number: session.day_number,
        module_title: session.module_title,
        session_date: session.date,
        qr_token: 'QR-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
      }
      memoryQrPasses.push(qrPass)
      passes.push(qrPass)
    })
  }

  apiFetch<{ success: boolean; inscripcion: any }>('/inscripciones', {
    method: 'POST',
    body: JSON.stringify({
      id_invitacion: enrollmentData.invitation_id ? parseInt(enrollmentData.invitation_id, 10) : null,
      id_grupo: parseInt(enrollmentData.group_id, 10),
      id_participante: parseInt(enrollmentData.participant_id, 10),
      id_vendedor: parseInt(enrollmentData.vendor_id, 10)
    })
  }).then(syncFromDatabase).catch(console.error)

  return { success: true, message: 'Inscripción confirmada exitosamente.', enrollment: newEnrollment, passes }
}

export function cancelEnrollment(enrollmentId: string): boolean {
  const enrollment = memoryEnrollments.find(e => e.id === enrollmentId)
  if (!enrollment) return false
  enrollment.status = 'cancelled'
  apiFetch(`/inscripciones/${enrollmentId}/cancelar`, { method: 'PATCH' })
    .then(syncFromDatabase)
    .catch(console.error)
  return true
}

export function getQRPassesForEnrollment(enrollmentId: string): SessionQRPass[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryQrPasses.filter(p => p.enrollment_id === enrollmentId)
}

// ----------------------------------------------------
// 6. ASISTENCIA & CONTROL POR QR
// ----------------------------------------------------
export function getAttendances(): AttendanceRecord[] {
  return memoryAttendances
}

export async function scanSessionQR(
  qrToken: string,
  sessionId: string,
  educatorId: string
): Promise<{ success: boolean; message: string; record?: AttendanceRecord; pass?: SessionQRPass }> {
  const pass = memoryQrPasses.find(p => p.qr_token === qrToken)
  const numericEducatorId = Number(educatorId)
  if (!Number.isInteger(numericEducatorId) || numericEducatorId <= 0) {
    return {
      success: false,
      message: 'No se pudo identificar al técnico. Cierra sesión e inicia nuevamente.',
      pass,
    }
  }
  if (pass && pass.session_id !== sessionId) {
    return {
      success: false,
      message: 'Este código QR corresponde a otra fecha o sesión.',
      pass,
    }
  }

  try {
    const response = await apiFetch<{ success: boolean; message: string }>('/asistencias/escanear-qr', {
      method: 'POST',
      body: JSON.stringify({
        qr_token: qrToken,
        id_sesion: Number(sessionId),
        id_educador: numericEducatorId,
      })
    })
    await syncFromDatabase()

    return {
      success: true,
      message: response.message || 'Asistencia registrada correctamente.',
      pass,
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'No se pudo registrar la asistencia.',
      pass,
    }
  }
}

export function registerManualAttendance(
  sessionId: string,
  participantId: string,
  educatorId: string,
  justification: string
): { success: boolean; message: string; attendance?: AttendanceRecord } {
  const newRecord: AttendanceRecord = {
    id: 'att-' + Date.now(),
    session_id: sessionId,
    group_id: '',
    enrollment_id: '',
    participant_id: participantId,
    participant_name: '',
    participant_cedula: '',
    scanned_at: new Date().toISOString(),
    registered_by_educator_id: educatorId,
    registered_by_educator_name: 'Educador',
    is_manual: true,
    justification,
  }
  memoryAttendances.push(newRecord)

  apiFetch('/asistencias/manual', {
    method: 'POST',
    body: JSON.stringify({
      id_asistencia: parseInt(sessionId, 10),
      id_educador: parseInt(educatorId, 10),
      justificacion: justification
    })
  }).then(syncFromDatabase).catch(console.error)

  return {
    success: true,
    message: 'Asistencia manual registrada con éxito',
    attendance: newRecord
  }
}

export function getSessionAttendanceRoster(sessionId: string, groupId: string) {
  const enrollments = getEnrollments(groupId)
  const attendees: { enrollment: Enrollment; attendance: AttendanceRecord }[] = []
  const absents: Enrollment[] = []

  enrollments.forEach(enr => {
    const record = memoryAttendances.find(
      a => a.session_id === sessionId && a.participant_id === enr.participant_id
    )
    if (record) {
      attendees.push({ enrollment: enr, attendance: record })
    } else {
      absents.push(enr)
    }
  })

  return {
    totalEnrolled: enrollments.length,
    presentCount: attendees.length,
    absentCount: absents.length,
    attendees,
    absents
  }
}

// ----------------------------------------------------
// 7. CERTIFICACIÓN
// ----------------------------------------------------
export function getCertificates(): Certificate[] {
  if (typeof window !== 'undefined' && !isInitialized) syncFromDatabase()
  return memoryCertificates
}

export function getParticipantProgress(enrollmentId: string) {
  const enrollment = memoryEnrollments.find(e => e.id === enrollmentId)
  if (!enrollment) return null
  const group = getGroupById(enrollment.group_id)
  if (!group || !group.sessions) return null
  const totalSessions = group.sessions.filter(s => !s.is_cancelled).length
  const attendedSessionIds = new Set(
    memoryAttendances.filter(a => a.enrollment_id === enrollmentId).map(a => a.session_id)
  )
  const attendedSessions = attendedSessionIds.size
  const missingSessions = (group.sessions || []).filter(
    s => !s.is_cancelled && !attendedSessionIds.has(s.id)
  )
  const isCompleted = totalSessions > 0 && attendedSessions >= totalSessions

  return {
    enrollment,
    group,
    totalSessions,
    attendedSessions,
    attendedCount: attendedSessions,
    missingSessions,
    isCompleted,
    isComplete: isCompleted,
    percentage: totalSessions > 0 ? Math.round((attendedSessions / totalSessions) * 100) : 0,
    hasCertificate: !!enrollment.certificate_id,
  }
}

export function issueCertificate(
  enrollmentId: string
): { success: boolean; message: string; certificate?: Certificate; error?: string } {
  const newCert: Certificate = {
    id: 'cert-' + Date.now(),
    certificate_code: 'CERT-' + new Date().getFullYear() + '-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
    enrollment_id: enrollmentId,
    participant_id: '',
    participant_name: '',
    participant_cedula: '',
    course_id: '',
    course_name: '',
    brand_id: '',
    brand_name: '',
    group_id: '',
    group_code: '',
    issue_date: new Date().toISOString(),
    total_hours: 16,
    is_revoked: false
  }
  memoryCertificates.push(newCert)

  apiFetch<{ success: boolean; certificado: any }>('/certificaciones/emitir', {
    method: 'POST',
    body: JSON.stringify({ id_inscripcion: parseInt(enrollmentId, 10) })
  }).then(syncFromDatabase).catch(console.error)

  return { success: true, message: 'Certificado emitido con éxito.', certificate: newCert }
}

export function verifyCertificate(code: string): { isValid: boolean; certificate?: Certificate; reason?: string } {
  const cert = memoryCertificates.find(
    c => c.certificate_code.toUpperCase() === code.trim().toUpperCase()
  )
  if (!cert) return { isValid: false, reason: 'Código de certificado no encontrado en la base de datos.' }
  if (cert.is_revoked) return { isValid: false, reason: 'Certificado anulado.', certificate: cert }
  return { isValid: true, certificate: cert }
}

export function revokeCertificate(certificateId: string, reason: string): boolean {
  const cert = memoryCertificates.find(c => c.id === certificateId)
  if (!cert) return false
  cert.is_revoked = true
  cert.revoked_reason = reason
  apiFetch(`/certificaciones/${certificateId}/anular`, { method: 'PATCH' })
    .then(syncFromDatabase)
    .catch(console.error)
  return true
}

export function getReportMetrics() {
  const totalCourses = memoryCourses.length
  const totalGroups = memoryGroups.length
  const openGroups = memoryGroups.filter(g => !g.is_cancelled).length
  const totalEnrollments = memoryEnrollments.filter(e => e.status === 'active').length
  const totalCertificates = memoryCertificates.filter(c => !c.is_revoked).length
  const totalClients = memoryClients.length
  const totalParticipants = memoryParticipants.length

  return {
    totalCourses,
    totalGroups,
    openGroups,
    totalEnrollments,
    totalCertificates,
    totalClients,
    totalParticipants,
    attendanceRate: 100,
  }
}

// ----------------------------------------------------
// 8. V2 MODULES: CUPOS, VISITAS, CRONOGRAMA, INFORMES
// ----------------------------------------------------

export async function fetchVendorQuotas(groupId: string): Promise<VendorQuota[]> {
  const res = await apiFetch<{ success: boolean; cupos: VendorQuota[] }>(`/cupos/grupo/${groupId}`)
  return res.cupos || []
}

export async function fetchMyQuota(groupId: string, vendorId: string): Promise<VendorQuota | null> {
  const res = await apiFetch<{ success: boolean; cupo: VendorQuota | null }>(`/cupos/grupo/${groupId}/mi-cupo?id_vendedor=${vendorId}`)
  return res.cupo
}

export async function fetchMyQuotasAll(vendorId: string): Promise<VendorQuota[]> {
  const res = await apiFetch<{ success: boolean; cupos: VendorQuota[] }>(`/cupos/vendedor/${vendorId}/todos`)
  return res.cupos || []
}

export async function fetchRegionalColleagues(vendorId: string): Promise<UserProfile[]> {
  const res = await apiFetch<{ success: boolean; vendedores: any[] }>(`/cupos/vendedor/${vendorId}/colegas`)
  return (res.vendedores || []).map(v => ({
    id: String(v.id_usuario),
    email: v.correo,
    full_name: v.nombre,
    role: 'vendor',
    brand_id: null,
    regional_id: v.id_regional ? String(v.id_regional) : null,
    regional_name: v.regional_nombre,
    is_active: true,
    created_at: new Date().toISOString()
  }))
}

export async function assignQuota(data: { id_grupo: number; id_vendedor: number; cupos_asignados: number }): Promise<void> {
  await apiFetch('/cupos/asignar', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export async function transferQuota(data: { id_grupo: number; id_vendedor_origen: number; id_vendedor_destino: number; cantidad: number; motivo?: string }): Promise<void> {
  await apiFetch('/cupos/transferir', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export async function fetchTransferHistory(groupId?: string, vendorId?: string): Promise<QuotaTransfer[]> {
  const query = new URLSearchParams()
  if (groupId) query.append('id_grupo', groupId)
  if (vendorId) query.append('id_vendedor', vendorId)
  const res = await apiFetch<{ success: boolean; historial: QuotaTransfer[] }>(`/cupos/historial?${query.toString()}`)
  return res.historial || []
}

export async function fetchProductLines(brandId?: string): Promise<ProductLine[]> {
  const query = brandId ? `?id_marca=${brandId}` : ''
  const res = await apiFetch<{ success: boolean; lineas: any[] }>(`/lineas${query}`)
  return (res.lineas || []).map(l => ({
    id: String(l.id_linea),
    brand_id: String(l.id_marca),
    name: l.nombre,
    description: l.descripcion,
    is_active: l.activa
  }))
}

export async function fetchVisitCatalogs(): Promise<{ actividades: string[]; acciones: string[] }> {
  const res = await apiFetch<{ success: boolean; actividades: any[]; acciones: any[] }>('/lineas/catalogos')
  return {
    actividades: (res.actividades || []).map(a => a.nombre),
    acciones: (res.acciones || []).map(a => a.nombre)
  }
}

export async function fetchTechnicalVisits(filters: { id_comercial?: string; id_educador?: string; id_marca?: string; estado?: string; fecha?: string } = {}): Promise<TechnicalVisitRequest[]> {
  const query = new URLSearchParams()
  if (filters.id_comercial) query.append('id_comercial', filters.id_comercial)
  if (filters.id_educador) query.append('id_educador', filters.id_educador)
  if (filters.id_marca) query.append('id_marca', filters.id_marca)
  if (filters.estado) query.append('estado', filters.estado)
  if (filters.fecha) query.append('fecha', filters.fecha)

  const res = await apiFetch<{ success: boolean; solicitudes: TechnicalVisitRequest[] }>(`/visitas-tecnicas?${query.toString()}`)
  return res.solicitudes || []
}

export async function createTechnicalVisit(data: {
  id_comercial: number
  id_marca: number
  id_educador: number
  fecha_visita: string
  hora_inicio: string
  hora_fin: string
  id_cliente: number
  direccion_cliente: string
  actividad: string
  accion_tecnica: string
  observaciones?: string
  lineas: number[]
}): Promise<TechnicalVisitRequest> {
  const res = await apiFetch<{ success: boolean; solicitud: TechnicalVisitRequest }>('/visitas-tecnicas', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  return res.solicitud
}

export async function approveTechnicalVisit(id: number, data: { fecha_visita?: string; hora_inicio?: string; hora_fin?: string; id_educador?: number; id_administrador?: number }): Promise<void> {
  await apiFetch(`/visitas-tecnicas/${id}/aprobar`, {
    method: 'PATCH',
    body: JSON.stringify(data)
  })
}

export async function rejectTechnicalVisit(id: number, motivo_rechazo: string, id_administrador?: number): Promise<void> {
  await apiFetch(`/visitas-tecnicas/${id}/rechazar`, {
    method: 'PATCH',
    body: JSON.stringify({ motivo_rechazo, id_administrador })
  })
}

export async function fetchEducatorSchedule(educatorId?: string, startDate?: string, endDate?: string): Promise<ScheduleActivity[]> {
  const query = new URLSearchParams()
  if (startDate) query.append('fecha_inicio', startDate)
  if (endDate) query.append('fecha_fin', endDate)
  const endpoint = educatorId ? `/cronograma/educador/${educatorId}?${query.toString()}` : `/cronograma/educador?${query.toString()}`
  const res = await apiFetch<{ success: boolean; actividades: ScheduleActivity[] }>(endpoint)
  return res.actividades || []
}

export async function fetchCoordinatorBrandSchedule(brandId?: string): Promise<{ educador: any; total_actividades: number; actividades: ScheduleActivity[] }[]> {
  const query = brandId ? `?id_marca=${brandId}` : ''
  const res = await apiFetch<{ success: boolean; educadores: any[] }>(`/cronograma/coordinador${query}`)
  return res.educadores || []
}

export async function fetchDailyReports(filters: { id_educador?: string; id_marca?: string; fecha?: string } = {}): Promise<DailyReport[]> {
  const query = new URLSearchParams()
  if (filters.id_educador) query.append('id_educador', filters.id_educador)
  if (filters.id_marca) query.append('id_marca', filters.id_marca)
  if (filters.fecha) query.append('fecha', filters.fecha)

  const res = await apiFetch<{ success: boolean; informes: DailyReport[] }>(`/informes-diarios?${query.toString()}`)
  return res.informes || []
}

export async function createDailyReport(data: any): Promise<DailyReport> {
  const res = await apiFetch<{ success: boolean; informe: DailyReport }>('/informes-diarios', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  return res.informe
}
