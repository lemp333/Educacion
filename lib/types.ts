export type UserRole = 'admin' | 'vendor' | 'educator' | 'coordinator'

export type ActivityType = 'curso' | 'taller' | 'demostrativo'

export interface Regional {
  id: string
  name: string
  is_active?: boolean
}

export interface Brand {
  id: string
  name: string
  description?: string
  logo_url?: string
}

export interface ProductLine {
  id: string
  brand_id: string
  brand_name?: string
  name: string
  description?: string
  is_active?: boolean
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: UserRole
  brand_id?: string | null // For vendors & coordinators (strictly associated to one brand)
  brand_name?: string
  regional_id?: string | null
  regional_name?: string
  phone?: string
  is_active: boolean
  created_at: string
}

export interface CourseModule {
  id: string
  course_id: string
  module_number: number
  title: string
  description: string
}

export interface Course {
  id: string
  brand_id: string
  brand_name?: string
  name: string
  description: string
  is_active: boolean
  activity_type?: ActivityType // 'curso' | 'taller' | 'demostrativo'
  generates_certificate?: boolean
  modules: CourseModule[]
  created_at: string
}

export type CourseModality = 'presencial' | 'virtual'

export interface CourseSession {
  id: string
  group_id: string
  day_number: number // Day 1 = Module 1, etc.
  module_id: string
  module_title: string
  date: string // YYYY-MM-DD
  start_time: string // HH:mm
  end_time: string // HH:mm
  location: string // e.g. "Sede Principal" o "Enlace Zoom / Meet"
  address: string
  educator_id: string
  educator_name: string
  is_cancelled?: boolean
  rescheduled_from?: string | null
  has_daily_report?: boolean
}

export interface CourseGroup {
  id: string
  group_code: string // RF-09, RF-13 (e.g. "GRP-ALFA-2026-01")
  course_id: string
  course_name?: string
  brand_id: string
  brand_name?: string
  regional_id?: string | null
  regional_name?: string
  modality: CourseModality
  max_capacity: number
  start_date: string
  end_date: string
  is_cancelled?: boolean
  sessions: CourseSession[]
  created_at: string
}

export interface Client {
  id: string
  full_name: string // Owner or salon/store name
  phone: string
  email?: string | null // Now mandatory on invite / registration
  sap_code?: string | null // RF-14
  is_client: boolean // RF-15: true = existing client, false = prospect / lead
  wants_contact: boolean // RF-15, RF-20: wishes to be contacted
  city?: string
  zone?: string
  client_class?: string
  client_type?: string
  registered_by_vendor_id: string
  created_at: string
}

export interface Participant {
  id: string
  client_id: string // Linked to salon/store client (RF-16)
  client_name?: string
  client_sap?: string | null
  full_name: string
  cedula: string // RF-16, RF-18 (unique across participants, digits only)
  email: string
  phone: string
  city: string
  address: string
  barrio: string
  // Presencial requirements (RF-19)
  eps?: string | null
  emergency_contact_name?: string | null
  emergency_contact_relation?: string | null
  emergency_contact_phone?: string | null
  created_at: string
}

export interface Invitation {
  id: string
  token: string // Unique URL token
  group_id: string
  group_code?: string
  course_id: string
  course_name?: string
  brand_id: string
  brand_name?: string
  client_id: string
  client_name?: string
  client_sap?: string | null
  vendor_id: string // RF-24
  vendor_name?: string
  slots_allocated: number // RF-22: cuántas personas puede inscribir
  status: 'pending' | 'partially_enrolled' | 'completed' | 'cancelled'
  created_at: string
}

export interface Enrollment {
  id: string
  invitation_id: string
  group_id: string
  group_code?: string
  course_id: string
  course_name?: string
  brand_id: string
  participant_id: string
  participant_name?: string
  participant_cedula?: string
  participant_email?: string
  participant_phone?: string
  client_id: string
  client_name?: string
  vendor_id: string
  vendor_name?: string
  enrolled_at: string
  status: 'active' | 'cancelled'
  certificate_id?: string | null
}

export interface SessionQRPass {
  id: string
  enrollment_id: string
  participant_id: string
  participant_name: string
  participant_cedula: string
  group_id: string
  group_code: string
  session_id: string
  day_number: number
  module_title: string
  session_date: string
  qr_token: string // Unique QR token for that person, that group and that day (RF-29)
}

export interface AttendanceRecord {
  id: string
  session_id: string
  group_id: string
  enrollment_id: string
  participant_id: string
  participant_name: string
  participant_cedula: string
  scanned_at: string
  registered_by_educator_id: string
  registered_by_educator_name: string
  is_manual: boolean // RF-35: manual registration with justification
  justification?: string | null
}

export interface Certificate {
  id: string
  certificate_code: string // RF-40: unique verification code (e.g., "CERT-2026-XXXXX")
  enrollment_id: string
  participant_id: string
  participant_name: string
  participant_cedula: string
  course_id: string
  course_name: string
  brand_id: string
  brand_name: string
  group_id: string
  group_code: string
  issue_date: string
  total_hours: number
  is_revoked: boolean // RF-44: Admin can void
  revoked_reason?: string | null
  revoked_at?: string | null
}

// ----------------------------------------------------
// V2 INTERFACES
// ----------------------------------------------------

export interface VendorQuota {
  id_cupo: number
  id_grupo: number
  id_vendedor: number
  vendedor_nombre?: string
  vendedor_correo?: string
  regional_nombre?: string
  codigo_grupo?: string
  curso_nombre?: string
  cupos_asignados: number
  cupos_disponibles: number
  created_at: string
}

export interface QuotaTransfer {
  id_transferencia: number
  id_grupo: number
  id_vendedor_origen: number
  id_vendedor_destino: number
  vendedor_origen_nombre?: string
  vendedor_destino_nombre?: string
  codigo_grupo?: string
  curso_nombre?: string
  cantidad: number
  motivo?: string
  fecha: string
}

export interface TechnicalVisitRequest {
  id_solicitud: number
  id_comercial: number
  comercial_nombre?: string
  comercial_correo?: string
  id_marca: number
  marca_nombre?: string
  id_educador: number
  educador_nombre?: string
  fecha_visita: string // YYYY-MM-DD
  hora_inicio: string // HH:mm
  hora_fin: string // HH:mm
  id_cliente: number
  cliente_nombre?: string
  cliente_telefono?: string
  codigo_sap?: string | null
  direccion_cliente: string
  actividad: string
  accion_tecnica: string
  observaciones?: string
  estado: 'pendiente' | 'aprobada' | 'rechazada'
  motivo_rechazo?: string | null
  revisor_nombre?: string
  lineas?: ProductLine[]
  created_at: string
  tiene_informe_diario?: boolean
}

export interface ScheduleActivity {
  id_actividad: number
  tipo_registro: 'sesion' | 'visita_tecnica'
  tipo_actividad: string // 'curso' | 'taller' | 'demostrativo' | 'visita_tecnica'
  titulo_actividad: string
  genera_certificacion: boolean
  id_marca: number
  marca_nombre: string
  id_grupo?: number | null
  codigo_grupo: string
  modalidad: string
  modulo_numero?: number | null
  modulo_nombre?: string | null
  fecha: string
  hora_inicio: string
  hora_fin: string
  lugar: string
  direccion?: string | null
  estado: string
  id_educador: number
  educador_nombre: string
  id_cliente?: number | null
  cliente_nombre?: string | null
  cliente_telefono?: string | null
  codigo_sap?: string | null
  comercial_solicitante?: string | null
  tiene_informe_diario: boolean
}

export interface DailyReport {
  id_informe: number
  tipo_origen: 'sesion' | 'visita_tecnica'
  id_sesion?: number | null
  id_solicitud_visita?: number | null
  id_marca: number
  marca_nombre?: string
  fecha_actividad: string
  id_educador: number
  educador_nombre?: string
  hora_inicio: string
  hora_fin: string
  id_cliente: number
  cliente_nombre?: string
  cliente_telefono?: string
  codigo_sap?: string | null
  ciudad?: string | null
  clase_cliente?: string | null
  tipo_cliente?: string | null
  tipo_actividad: string
  lugar_accion?: string | null
  accion_tecnica?: string | null
  id_curso?: number | null
  curso_nombre?: string | null
  numero_asistentes: number
  numero_modelos: number
  tintes_detalle?: string | null
  ampolletas_detalle?: string | null
  decolorante_gramos: number
  observaciones?: string | null
  evidencia_foto_1?: string | null
  evidencia_foto_2?: string | null
  estado: string
  created_at: string
  vendedores?: { id_usuario: number; nombre: string; correo: string }[]
  lineas?: ProductLine[]
}
