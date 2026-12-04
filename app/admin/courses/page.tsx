'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { getCourses, getBrands, getGroups } from '@/lib/data-service'
import { Course, Brand, CourseGroup } from '@/lib/types'
import { Plus, BookOpen, Tag, CalendarDays, ArrowLeft, Layers, Award, EyeOff } from 'lucide-react'

export default function CoursesListPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [groups, setGroups] = useState<CourseGroup[]>([])
  const [selectedBrand, setSelectedBrand] = useState('all')
  const [selectedType, setSelectedType] = useState('all')

  useEffect(() => {
    setCourses(getCourses())
    setBrands(getBrands())
    setGroups(getGroups())
  }, [])

  const filtered = courses.filter(c => {
    const matchBrand = selectedBrand === 'all' || c.brand_id === selectedBrand
    const matchType = selectedType === 'all' || (c.activity_type || 'curso') === selectedType
    return matchBrand && matchType
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-950 tracking-tight">
            Catálogo de Actividades Académicas
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Gestión y clasificación de Cursos (con módulos), Talleres prácticos y Demostrativos de producto.
          </p>
        </div>

        <Link
          href="/admin/courses/new"
          className="inline-flex items-center gap-2 bg-black hover:bg-zinc-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Registrar Nueva Actividad
        </Link>
      </div>

      {/* Filter Tabs by Brand & Type */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedBrand('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              selectedBrand === 'all'
                ? 'bg-black text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            Todas las Marcas
          </button>
          {brands.map(b => (
            <button
              key={b.id}
              onClick={() => setSelectedBrand(b.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                selectedBrand === b.id
                  ? 'bg-black text-white'
                  : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <span className="text-zinc-500 text-[11px]">Tipo:</span>
          <button
            onClick={() => setSelectedType('all')}
            className={`px-2.5 py-1 rounded-md text-[11px] transition ${selectedType === 'all' ? 'bg-zinc-900 text-white font-bold' : 'text-zinc-600 hover:bg-zinc-100'}`}
          >
            Todos
          </button>
          <button
            onClick={() => setSelectedType('curso')}
            className={`px-2.5 py-1 rounded-md text-[11px] transition ${selectedType === 'curso' ? 'bg-zinc-900 text-white font-bold' : 'text-zinc-600 hover:bg-zinc-100'}`}
          >
            Cursos
          </button>
          <button
            onClick={() => setSelectedType('taller')}
            className={`px-2.5 py-1 rounded-md text-[11px] transition ${selectedType === 'taller' ? 'bg-zinc-900 text-white font-bold' : 'text-zinc-600 hover:bg-zinc-100'}`}
          >
            Talleres
          </button>
          <button
            onClick={() => setSelectedType('demostrativo')}
            className={`px-2.5 py-1 rounded-md text-[11px] transition ${selectedType === 'demostrativo' ? 'bg-zinc-900 text-white font-bold' : 'text-zinc-600 hover:bg-zinc-100'}`}
          >
            Demostrativos
          </button>
        </div>
      </div>

      {/* Grid of Courses */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(course => {
          const brandObj = brands.find(b => b.id === course.brand_id)
          const courseGroups = groups.filter(g => g.course_id === course.id)
          const actType = course.activity_type || 'curso'

          return (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                    {brandObj?.name || course.brand_name || 'Marca Sabama'}
                  </span>
                  
                  <div className="flex items-center gap-1.5">
                    {actType === 'curso' && (
                      <span className="text-[10px] font-bold text-black bg-zinc-100 px-2 py-0.5 rounded-full border border-zinc-300">
                        Curso
                      </span>
                    )}
                    {actType === 'taller' && (
                      <span className="text-[10px] font-bold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-full border border-zinc-200">
                        Taller
                      </span>
                    )}
                    {actType === 'demostrativo' && (
                      <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full border border-zinc-200">
                        Demostrativo
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="font-extrabold text-sm text-zinc-950 leading-snug">
                  {course.name}
                </h3>
                <p className="text-xs text-zinc-500 line-clamp-2">
                  {course.description || 'Sin descripción académica registrada.'}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-zinc-100">
                <div className="flex items-center justify-between text-xs text-zinc-600">
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
                    {actType === 'curso' ? `${course.modules?.length || 0} Módulos` : 'Actividad Directa'}
                  </span>
                  <span className="flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5 text-zinc-400" />
                    {courseGroups.length} Grupos
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  {course.generates_certificate ? (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
                      <Award className="w-3 h-3" /> Certificable
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded">
                      Sin Certificado
                    </span>
                  )}

                  <Link
                    href={`/admin/courses/${course.id}`}
                    className="text-xs font-bold text-black hover:underline"
                  >
                    Ver Detalle →
                  </Link>
                </div>
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-zinc-200 text-zinc-500 text-xs">
            No se encontraron actividades registradas con los filtros seleccionados.
          </div>
        )}
      </div>
    </div>
  )
}
