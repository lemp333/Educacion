'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getCourses, getUsers, saveGroup, checkEducatorConflict } from '@/lib/data-service'
import { Course, UserProfile, CourseModality } from '@/lib/types'
import { ArrowLeft, CalendarDays, AlertTriangle, Plus, CheckCircle2 } from 'lucide-react'

export default function NewGroupPage() {
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [educators, setEducators] = useState<UserProfile[]>([])
  const [regionales, setRegionales] = useState<any[]>([])

  const [courseId, setCourseId] = useState('')
  const [groupCode, setGroupCode] = useState('')
  const [modality, setModality] = useState<CourseModality>('presencial')
  const [idRegional, setIdRegional] = useState<number>(1)
  const [maxCapacity, setMaxCapacity] = useState(15)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Sessions builder (one session per course module)
  const [sessionsData, setSessionsData] = useState<
    Array<{
      day_number: number
      module_id: string
      module_title: string
      date: string
      start_time: string
      end_time: string
      location: string
      address: string
      educator_id: string
    }>
  >([])

  const [conflictWarning, setConflictWarning] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    async function init() {
      try {
        const [resReg, resCourses, resEdu] = await Promise.all([
          fetch('/api/regionales'),
          fetch('/api/cursos'),
          fetch('/api/users/educadores'),
        ])
        const dReg = await resReg.json()
        const dCourses = await resCourses.json()
        const dEdu = await resEdu.json()

        if (dReg.regionales) {
          setRegionales(dReg.regionales)
          if (dReg.regionales.length > 0) setIdRegional(dReg.regionales[0].id_regional)
        }

        let loadedCourses: Course[] = []
        if (dCourses.cursos && dCourses.cursos.length > 0) {
          loadedCourses = dCourses.cursos.map((c: any) => ({
            id: String(c.id_curso),
            brand_id: String(c.id_marca),
            brand_name: c.marca_nombre,
            name: c.nombre,
            description: c.descripcion || '',
            is_active: c.estado === 'activo',
            activity_type: c.tipo_actividad,
            generates_certificate: c.genera_certificacion,
            modules: [],
            created_at: c.created_at,
          }))
        } else {
          loadedCourses = getCourses()
        }
        setCourses(loadedCourses)

        let eduList: UserProfile[] = []
        if (dEdu.educadores && dEdu.educadores.length > 0) {
          eduList = dEdu.educadores.map((e: any) => ({
            id: String(e.id_usuario),
            email: e.correo,
            full_name: e.nombre,
            role: 'educator' as const,
            brand_id: e.id_marca ? String(e.id_marca) : null,
            brand_name: e.marca_nombre,
            is_active: e.activo,
            created_at: e.created_at,
          }))
        } else {
          eduList = getUsers().filter(u => u.role === 'educator' && u.is_active)
        }
        setEducators(eduList)

        if (loadedCourses.length > 0) {
          handleSelectCourse(loadedCourses[0].id, loadedCourses, eduList)
        }
      } catch (err) {
        console.error(err)
      }
    }
    init()
  }, [])

  async function handleSelectCourse(cId: string, currentCourses = courses, currentEducators = educators) {
    setCourseId(cId)
    const c = currentCourses.find(item => item.id === cId)
    if (!c) return

    let courseModules: any[] = []
    try {
      const res = await fetch(`/api/cursos/${cId}`)
      const data = await res.json()
      if (data.curso && Array.isArray(data.curso.modulos) && data.curso.modulos.length > 0) {
        courseModules = data.curso.modulos.map((m: any) => ({
          id: String(m.id_modulo),
          module_number: m.numero,
          title: m.nombre,
          description: m.descripcion || '',
        }))
      }
    } catch (err) {
      console.error(err)
    }

    if (courseModules.length === 0) {
      courseModules = [{
        id: '1',
        module_number: 1,
        title: c.name,
        description: c.description || '',
      }]
    }

    const brandPrefix = c.brand_name?.substring(0, 3).toUpperCase() || 'GRP'
    const randomSuffix = `${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
    setGroupCode(`GRP-${brandPrefix}-${randomSuffix}`)

    const brandEducators = currentEducators.filter(e => !e.brand_id || e.brand_id === c.brand_id)
    const defaultEdu = (brandEducators.length > 0 ? brandEducators[0].id : currentEducators[0]?.id) || '3'

    const defaultSessions = courseModules.map((m, index) => {
      const dayDate = new Date()
      dayDate.setDate(dayDate.getDate() + index + 1)
      const dateStr = dayDate.toISOString().split('T')[0]

      return {
        day_number: m.module_number,
        module_id: String(m.id),
        module_title: m.title,
        date: dateStr,
        start_time: '09:00',
        end_time: '13:00',
        location: 'Academia Sabama Bogotá',
        address: 'Calle 100 # 15-20',
        educator_id: defaultEdu,
      }
    })

    setSessionsData(defaultSessions)
    if (defaultSessions.length > 0) {
      setStartDate(defaultSessions[0].date)
      setEndDate(defaultSessions[defaultSessions.length - 1].date)
    }
  }

  function handleSessionChange(index: number, field: string, value: any) {
    const updated = [...sessionsData]
    updated[index] = { ...updated[index], [field]: value }
    setSessionsData(updated)

    const sess = updated[index]
    if (sess.educator_id && sess.date) {
      const conflict = checkEducatorConflict(sess.educator_id, sess.date, sess.start_time, sess.end_time)
      if (conflict.hasConflict) {
        setConflictWarning(
          `Alerta: El educador seleccionado ya tiene otra sesión asignada en esa fecha y horario.`
        )
      } else {
        setConflictWarning(null)
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage(null)
    const selectedCourse = courses.find(c => c.id === courseId)
    if (!selectedCourse) return

    try {
      setSubmitting(true)
      const courseNumId = parseInt(selectedCourse.id.replace('course-', ''), 10)

      const payload = {
        id_curso: courseNumId,
        codigo_grupo: groupCode.trim().toUpperCase(),
        codigo: groupCode.trim().toUpperCase(),
        modalidad: modality,
        id_regional: idRegional,
        cupo: Number(maxCapacity),
        cupo_maximo: Number(maxCapacity),
        fecha_inicio: startDate,
        fecha_fin: endDate || startDate,
        lugar: sessionsData[0]?.location || 'Academia Sabama Bogotá',
        direccion: sessionsData[0]?.address || 'Calle 100 # 15-20',
        sesiones: sessionsData.map((s, idx) => {
          const modId = parseInt(s.module_id.replace('mod-', ''), 10)
          const eduId = parseInt(s.educator_id.replace('user-educator-', ''), 10)
          return {
            id_modulo: isNaN(modId) ? (idx + 1) : modId,
            id_educador: isNaN(eduId) ? 3 : eduId,
            fecha: s.date || startDate,
            hora_inicio: s.start_time || '09:00',
            hora_fin: s.end_time || '13:00',
            lugar: s.location || 'Academia Sabama Bogotá',
            direccion: s.address || '',
          }
        }),
      }

      if (!isNaN(courseNumId)) {
        const res = await fetch('/api/grupos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const resData = await res.json()
        if (!res.ok) {
          throw new Error(resData.error || 'Error al guardar el grupo en el servidor.')
        }
      }

      // Also persist to local store
      saveGroup({
        group_code: groupCode.trim().toUpperCase(),
        course_id: selectedCourse.id,
        brand_id: selectedCourse.brand_id,
        modality,
        max_capacity: Number(maxCapacity),
        start_date: startDate,
        end_date: endDate || startDate,
        is_cancelled: false,
        sessions: sessionsData.map(s => {
          const edu = educators.find(u => u.id === s.educator_id)
          return {
            id: 'sess-' + Math.random().toString(36).substring(2, 9),
            group_id: '',
            day_number: s.day_number,
            module_id: s.module_id,
            module_title: s.module_title,
            date: s.date || startDate,
            start_time: s.start_time,
            end_time: s.end_time,
            location: s.location,
            address: s.address,
            educator_id: s.educator_id,
            educator_name: edu?.full_name || 'Educador Asignado',
          }
        }),
      })

      router.push('/admin/groups')
    } catch (err: any) {
      console.error(err)
      setErrorMessage(err.message || 'Error al procesar la apertura del grupo.')
    } finally {
      setSubmitting(false)
    }
  }

  const selectedCourse = courses.find(c => c.id === courseId)
  const brandEducators = educators.filter(
    e => !selectedCourse || !e.brand_id || e.brand_id === selectedCourse.brand_id
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/admin/groups"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver a grupos
      </Link>

      <div className="bg-white rounded-2xl border border-zinc-200 p-8 shadow-sm space-y-6">
        <div>
          <h1 className="text-xl font-black text-black tracking-tight">
            Abrir Nuevo Grupo & Programar Sesiones
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Crea la cohorte académica, define regional, fechas y asigna educadores por cada sesión o módulo.
          </p>
        </div>

        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          {/* Bloque 1: Curso y Código */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Curso / Actividad *
              </label>
              <select
                required
                value={courseId}
                onChange={e => handleSelectCourse(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black font-semibold"
              >
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.brand_name}) — {c.activity_type ? c.activity_type.toUpperCase() : 'CURSO'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Código del Grupo *
              </label>
              <input
                type="text"
                required
                value={groupCode}
                onChange={e => setGroupCode(e.target.value.toUpperCase())}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
          </div>

          {/* Bloque 2: Regional, Modalidad y Capacidad */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Regional Destino *
              </label>
              <select
                value={idRegional}
                onChange={e => setIdRegional(parseInt(e.target.value, 10))}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black font-medium"
              >
                {regionales.map(r => (
                  <option key={r.id_regional} value={r.id_regional}>
                    {r.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Modalidad *
              </label>
              <select
                value={modality}
                onChange={e => setModality(e.target.value as CourseModality)}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black capitalize"
              >
                <option value="presencial">Presencial</option>
                <option value="virtual">Virtual</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Cupo Máximo del Grupo *
              </label>
              <input
                type="number"
                min={1}
                max={50}
                required
                value={maxCapacity}
                onChange={e => setMaxCapacity(Number(e.target.value))}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs font-bold text-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
          </div>

          {/* Bloque 3: Fechas Generales */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Fecha de Inicio *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs font-mono focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Fecha de Finalización *
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs font-mono focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
          </div>

          {/* Conflict warning */}
          {conflictWarning && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{conflictWarning}</span>
            </div>
          )}

          {/* Sesiones Programadas */}
          <div className="space-y-4 pt-2 border-t border-zinc-100">
            <div>
              <h2 className="text-sm font-bold text-black">
                Sesiones y Educadores Asignados (Un Día = Un Módulo)
              </h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Los educadores disponibles están filtrados por la marca del curso ({selectedCourse?.brand_name || 'General'}).
              </p>
            </div>

            {sessionsData.length === 0 ? (
              <p className="text-zinc-400 italic text-xs">Selecciona un curso para generar las sesiones.</p>
            ) : (
              sessionsData.map((session, idx) => (
                <div
                  key={session.module_id || idx}
                  className="p-4 rounded-xl border border-zinc-200 bg-zinc-50 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-black text-xs">
                      Día {session.day_number}: {session.module_title}
                    </span>
                    <span className="text-[10px] text-zinc-400 uppercase font-mono">
                      Sesión #{idx + 1}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Fecha
                      </label>
                      <input
                        type="date"
                        required
                        value={session.date}
                        onChange={e => handleSessionChange(idx, 'date', e.target.value)}
                        className="w-full bg-white border border-zinc-300 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Hora Inicio
                      </label>
                      <input
                        type="time"
                        required
                        value={session.start_time}
                        onChange={e => handleSessionChange(idx, 'start_time', e.target.value)}
                        className="w-full bg-white border border-zinc-300 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Hora Fin
                      </label>
                      <input
                        type="time"
                        required
                        value={session.end_time}
                        onChange={e => handleSessionChange(idx, 'end_time', e.target.value)}
                        className="w-full bg-white border border-zinc-300 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Lugar / Sede
                      </label>
                      <input
                        type="text"
                        required
                        value={session.location}
                        onChange={e => handleSessionChange(idx, 'location', e.target.value)}
                        className="w-full bg-white border border-zinc-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Educador Asignado (Marca: {selectedCourse?.brand_name || 'General'})
                      </label>
                      <select
                        required
                        value={session.educator_id}
                        onChange={e => handleSessionChange(idx, 'educator_id', e.target.value)}
                        className="w-full bg-white border border-zinc-300 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                      >
                        {(brandEducators.length > 0 ? brandEducators : educators).map(edu => (
                          <option key={edu.id} value={edu.id}>
                            {edu.full_name} ({edu.email}) {edu.brand_name ? `— ${edu.brand_name}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-zinc-100">
            <Link
              href="/admin/groups"
              className="font-bold text-zinc-500 hover:text-black px-4 py-2"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {submitting ? 'Abriendo Grupo...' : 'Abrir Grupo & Sesiones'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
