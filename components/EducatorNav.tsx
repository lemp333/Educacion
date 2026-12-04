'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Calendar,
  LogOut,
  GraduationCap,
  FileCheck2,
  QrCode,
} from 'lucide-react'

export default function EducatorNav({
  educatorName = 'Educador Sabama',
}: {
  educatorName?: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [profile, setProfile] = useState<{
    nombre: string
    marca?: string
    regional?: string
    rol?: string
  }>({
    nombre: educatorName,
    marca: 'Alfaparf Milano',
    regional: 'Regional Bogotá',
    rol: 'Educador Máster',
  })

  useEffect(() => {
    try {
      const stored = localStorage.getItem('sabama_user')
      if (stored) {
        const u = JSON.parse(stored)
        setProfile({
          nombre: u.nombre_completo || u.nombre || educatorName,
          marca: u.marca_nombre || u.marca || 'Alfaparf Milano',
          regional: u.regional_nombre || u.regional || 'Regional Asignada',
          rol: u.rol_nombre === 'coordinador' ? 'Coordinador de Marca' : 'Educador Técnico',
        })
      }
    } catch {
      // fallback
    }
  }, [educatorName])

  function handleLogout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('sabama_token')
      localStorage.removeItem('sabama_user')
    }
    router.push('/')
  }

  const isCoordinator = profile.rol?.toLowerCase().includes('coordinador')

  return (
    <nav className="bg-white border-b border-zinc-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-6">
            <Link href={isCoordinator ? '/coordinator' : '/educator'} className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-black flex items-center justify-center text-white shadow-sm font-black">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="hidden sm:block">
                <span className="font-black text-xs tracking-wider text-black leading-none block uppercase">
                  SABAMA
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                  {profile.marca} · {profile.rol}
                </span>
              </div>
            </Link>

            <div className="hidden sm:flex items-center gap-1">
              <Link
                href="/educator"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                  pathname === '/educator'
                    ? 'bg-black text-white'
                    : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                Mi Cronograma Ampliado
              </Link>

              <Link
                href="/educator/daily-report"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                  pathname.startsWith('/educator/daily-report')
                    ? 'bg-black text-white'
                    : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                Informe Diario
              </Link>

              {isCoordinator && (
                <Link
                  href="/coordinator"
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    pathname === '/coordinator'
                      ? 'bg-black text-white'
                      : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                  Cronograma de Marca
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-bold text-zinc-900 block">{profile.nombre}</span>
              <span className="text-[10px] text-zinc-500 block font-mono">
                {profile.regional}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Cerrar sesión"
              className="p-2 text-zinc-500 hover:text-red-600 hover:bg-zinc-100 rounded-xl transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex sm:hidden overflow-x-auto py-2 gap-1 border-t border-zinc-100">
          <Link
            href="/educator"
            className={`px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap font-medium ${
              pathname === '/educator' ? 'bg-black text-white' : 'text-zinc-600'
            }`}
          >
            Mi Cronograma
          </Link>
          <Link
            href="/educator/daily-report"
            className={`px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap font-medium ${
              pathname.startsWith('/educator/daily-report') ? 'bg-black text-white' : 'text-zinc-600'
            }`}
          >
            Informe Diario
          </Link>
          {isCoordinator && (
            <Link
              href="/coordinator"
              className={`px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap font-medium ${
                pathname === '/coordinator' ? 'bg-black text-white' : 'text-zinc-600'
              }`}
            >
              Cronograma de Marca
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}
