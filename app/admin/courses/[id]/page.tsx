'use client'
import { useState, useEffect, Suspense, use } from 'react'
import Link from 'next/link'
import { getCourses, getGroups, getEnrollments, getRemainingCapacity } from '@/lib/data-service'
import { Course, CourseGroup } from '@/lib/types'
import { ArrowLeft, BookOpen, CalendarDays, Plus, Tag, Users, CheckCircle2, Clock } from 'lucide-react'

function CourseDetailContent({ paramsPromise }: { paramsPromise: Promise<{ id: string }> }) {
  const { id } = use(paramsPromise)

  const [course, setCourse] = useState<Course | null>(null)
  const [courseGroups, setCourseGroups] = useState<CourseGroup[]>([])

  useEffect(() => {
    const courses = getCourses()
    const found = courses.find(c => c.id === id)
    setCourse(found || null)

    const allGroups = getGroups()
    setCourseGroups(allGroups.filter(g => g.course_id === id))
  }, [id])

  if (!course) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Curso no encontrado.</p>
        <Link href="/admin/courses" className="text-pink-600 font-semibold text-xs mt-2 inline-block">
          Volver a cursos
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/admin/courses"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-pink-600 font-medium mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a la lista de cursos
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-pink-700 bg-pink-50 px-2.5 py-0.5 rounded">
                {course.brand_name}
              </span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {course.is_active ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">{course.name}</h1>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">{course.description}</p>
          </div>

          <Link
            href={`/admin/groups/new`}
            className="inline-flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Abrir Nuevo Grupo (RF-09)
          </Link>
        </div>
      </div>

      {/* Modules of the course (RF-08) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-pink-600" />
            Módulos del Curso (RF-08)
          </h2>
          <span className="text-xs text-slate-400">{course.modules?.length || 0} módulos oficiales</span>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {course.modules?.map(m => (
            <div key={m.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1 text-xs">
              <span className="font-bold text-slate-900 block">{m.title}</span>
              <p className="text-slate-500 text-[11px] leading-relaxed">{m.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Cohorts / Groups opened for this course (RF-09, RF-13) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Grupos y Fechas Aperturadas (RF-09, RF-13)
            </h2>
            <p className="text-xs text-slate-400">
              Cohortes vigentes para este curso con control de aforo y sesiones
            </p>
          </div>
          <span className="text-xs text-slate-500 font-semibold">{courseGroups.length} grupos</span>
        </div>

        <div className="divide-y divide-slate-100">
          {courseGroups.length > 0 ? (
            courseGroups.map(g => {
              const cap = getRemainingCapacity(g.id)
              return (
                <div key={g.id} className="p-5 hover:bg-slate-50 transition space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-pink-700 bg-pink-50 px-2 py-0.5 rounded">
                        {g.group_code}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">
                        Inicia: {g.start_date} · Modalidad: <span className="capitalize">{g.modality}</span>
                      </span>
                    </div>

                    <div className="text-xs">
                      <span className="font-bold text-slate-800">
                        {cap.occupied} / {cap.total} inscritos
                      </span>
                      <span className="text-emerald-600 font-semibold ml-2">
                        ({cap.remaining} cupos libres)
                      </span>
                    </div>
                  </div>

                  {/* Sessions preview */}
                  <div className="grid sm:grid-cols-3 gap-2 text-[11px]">
                    {g.sessions.map(s => (
                      <div key={s.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 space-y-0.5">
                        <span className="font-bold text-slate-800 block truncate">
                          Día {s.day_number}: {s.module_title}
                        </span>
                        <span className="text-slate-400 block">
                          {s.date} · {s.start_time} a {s.end_time}
                        </span>
                        <span className="text-purple-700 font-semibold block truncate">
                          Educador: {s.educator_name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">
              No hay grupos aperturados para este curso aún.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Cargando curso...</div>}>
      <CourseDetailContent paramsPromise={params} />
    </Suspense>
  )
}
