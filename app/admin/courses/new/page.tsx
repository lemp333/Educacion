'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getBrands, saveCourse } from '@/lib/data-service'
import { Brand, ActivityType } from '@/lib/types'
import { ArrowLeft, Sparkles, Plus, Trash2, Award, BookOpen, Layers, EyeOff, ShieldCheck, CheckCircle2 } from 'lucide-react'

export default function NewCoursePage() {
  const router = useRouter()
  const [brands, setBrands] = useState<Brand[]>([])
  const [brandId, setBrandId] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  // Requirement 4: Clasificación de las Actividades
  const [activityType, setActivityType] = useState<ActivityType>('curso')
  const [generatesCertificate, setGeneratesCertificate] = useState(true)

  // Módulos (solo para Curso)
  const [modules, setModules] = useState<
    Array<{ module_number: number; title: string; description: string }>
  >([
    { module_number: 1, title: 'Módulo 1: Fundamentos y Diagnóstico', description: 'Bases teóricas y tricología capilar.' },
    { module_number: 2, title: 'Módulo 2: Técnicas de Aplicación', description: 'Práctica guiada sobre modelos.' },
  ])

  useEffect(() => {
    const bList = getBrands()
    setBrands(bList)
    if (bList.length > 0) setBrandId(bList[0].id)
  }, [])

  // Sync certificate behavior when activityType changes
  useEffect(() => {
    if (activityType === 'curso') {
      setGeneratesCertificate(true)
    } else if (activityType === 'demostrativo') {
      setGeneratesCertificate(false)
    }
  }, [activityType])

  function addModule() {
    const nextNumber = modules.length + 1
    setModules([
      ...modules,
      {
        module_number: nextNumber,
        title: `Módulo ${nextNumber}: `,
        description: '',
      },
    ])
  }

  function removeModule(idx: number) {
    if (modules.length <= 1) return
    const filtered = modules.filter((_, i) => i !== idx)
    const renumbered = filtered.map((m, i) => ({
      ...m,
      module_number: i + 1,
    }))
    setModules(renumbered)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !brandId) return

    // If activity is not 'curso', no modules are required
    const fullModules = activityType === 'curso'
      ? modules.map(m => ({
          id: 'mod-' + Math.random().toString(36).substring(2, 9),
          course_id: '',
          module_number: m.module_number,
          title: m.title.trim(),
          description: m.description.trim(),
        }))
      : []

    saveCourse({
      brand_id: brandId,
      name: name.trim(),
      description: description.trim(),
      is_active: true,
      activity_type: activityType,
      generates_certificate: activityType === 'demostrativo' ? false : generatesCertificate,
      modules: fullModules,
    })

    router.push('/admin/courses')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/admin/courses"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al Catálogo de Actividades
      </Link>

      <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-8 space-y-6">
        <div>
          <h1 className="text-xl font-black text-zinc-950 tracking-tight">
            Registrar Nueva Actividad Académica
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Clasifica la actividad según su formato: Curso (con módulos), Taller o Demostrativo.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          {/* Clasificación de la Actividad (Punto 4) */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
              Tipo de Actividad *
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setActivityType('curso')}
                className={`p-3 rounded-xl border text-left transition flex flex-col gap-1.5 ${
                  activityType === 'curso'
                    ? 'border-black bg-zinc-900 text-white shadow-sm'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-xs">Curso</span>
                  <BookOpen className="w-4 h-4 opacity-70" />
                </div>
                <span className="text-[10px] leading-tight opacity-80">
                  Tiene módulos y genera certificación obligatoria.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActivityType('taller')}
                className={`p-3 rounded-xl border text-left transition flex flex-col gap-1.5 ${
                  activityType === 'taller'
                    ? 'border-black bg-zinc-900 text-white shadow-sm'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-xs">Taller</span>
                  <Layers className="w-4 h-4 opacity-70" />
                </div>
                <span className="text-[10px] leading-tight opacity-80">
                  Sin módulos. Certificación opcional según definición.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActivityType('demostrativo')}
                className={`p-3 rounded-xl border text-left transition flex flex-col gap-1.5 ${
                  activityType === 'demostrativo'
                    ? 'border-black bg-zinc-900 text-white shadow-sm'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-xs">Demostrativo</span>
                  <EyeOff className="w-4 h-4 opacity-70" />
                </div>
                <span className="text-[10px] leading-tight opacity-80">
                  Sin módulos y no genera certificación.
                </span>
              </button>
            </div>
          </div>

          {/* Opción de certificación (si es Taller) */}
          {activityType === 'taller' && (
            <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-zinc-900 block text-xs">¿Genera Certificación Oficial?</span>
                <span className="text-[11px] text-zinc-500">
                  Define si este taller otorgará certificado al completarse.
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={generatesCertificate}
                  onChange={e => setGeneratesCertificate(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-black"></div>
              </label>
            </div>
          )}

          {/* Marca */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
              Marca Responsable *
            </label>
            <select
              value={brandId}
              onChange={e => setBrandId(e.target.value)}
              required
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-3 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black font-semibold"
            >
              {brands.map(b => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Nombre */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
              Nombre de la Actividad *
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ej: Master Color Balayage Pro"
              required
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-3.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black"
            />
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
              Descripción Académica
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              placeholder="Objetivos de aprendizaje, técnicas aplicadas y público objetivo..."
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-3.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black"
            />
          </div>

          {/* Módulos (Solo si es 'curso') */}
          {activityType === 'curso' ? (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between border-t border-zinc-100 pt-4">
                <div>
                  <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                    Módulos del Curso
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Cada módulo corresponde a una sesión formativa y día de clase.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addModule}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-black border border-zinc-300 hover:bg-zinc-100 px-3 py-1.5 rounded-lg transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar Módulo
                </button>
              </div>

              <div className="space-y-3">
                {modules.map((m, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-200/80 space-y-2 relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-black bg-white px-2 py-0.5 rounded border border-zinc-200">
                        Sesión #{m.module_number}
                      </span>
                      {modules.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeModule(idx)}
                          className="text-zinc-400 hover:text-red-600 transition"
                          title="Eliminar módulo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={m.title}
                      onChange={e => {
                        const copy = [...modules]
                        copy[idx].title = e.target.value
                        setModules(copy)
                      }}
                      placeholder={`Título del Módulo ${m.module_number}`}
                      required
                      className="w-full bg-white border border-zinc-200 rounded-lg py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-black font-semibold"
                    />

                    <input
                      type="text"
                      value={m.description}
                      onChange={e => {
                        const copy = [...modules]
                        copy[idx].description = e.target.value
                        setModules(copy)
                      }}
                      placeholder="Breve descripción o temario..."
                      className="w-full bg-white border border-zinc-200 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 text-zinc-600 text-xs flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-black shrink-0" />
              <span>
                Para la modalidad <strong>{activityType.toUpperCase()}</strong> no se estructuran módulos intermedios. Toda la actividad se gestiona de forma directa y compacta.
              </span>
            </div>
          )}

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
            <Link
              href="/admin/courses"
              className="px-4 py-2.5 rounded-xl border border-zinc-300 text-zinc-700 hover:bg-zinc-50 font-bold transition text-xs"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white font-bold transition text-xs shadow-sm"
            >
              Guardar Actividad
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
