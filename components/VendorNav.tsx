'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Briefcase,
  LayoutDashboard,
  UserPlus,
  Send,
  LogOut,
  MapPin,
  ClipboardList,
} from 'lucide-react'

const navItems = [
  { href: '/vendor', label: 'Mi Panel', icon: LayoutDashboard, exact: true },
  { href: '/vendor/quotas', label: 'Mis Cupos', icon: MapPin },
  { href: '/vendor/visits', label: 'Visitas Técnicas', icon: ClipboardList },
  { href: '/vendor/clients', label: 'Mis Clientes', icon: UserPlus },
  { href: '/vendor/invitations', label: 'Invitaciones', icon: Send },
]

export default function VendorNav({
  userName = 'Comercial Sabama',
  sapCode,
  zone,
}: {
  userName?: string
  sapCode?: string
  zone?: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [profile, setProfile] = useState<{
    nombre: string
    marca?: string
    regional?: string
  }>({
    nombre: userName,
    marca: 'Alfaparf Milano',
    regional: zone || 'Regional Bogotá',
  })

  useEffect(() => {
    try {
      const stored = localStorage.getItem('sabama_user')
      if (stored) {
        const u = JSON.parse(stored)
        setProfile({
          nombre: u.nombre_completo || u.nombre || userName,
          marca: u.marca_nombre || u.marca || 'Alfaparf Milano',
          regional: u.regional_nombre || u.regional || zone || 'Regional Asignada',
        })
      }
    } catch {
      // fallback
    }
  }, [userName, zone])

  function handleLogout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('sabama_token')
      localStorage.removeItem('sabama_user')
    }
    router.push('/')
  }

  return (
    <nav className="bg-white border-b border-zinc-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-6">
            <Link href="/vendor" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-black flex items-center justify-center text-white shadow-sm font-black">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="hidden sm:block">
                <span className="font-black text-xs tracking-wider text-black leading-none block uppercase">
                  SABAMA
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                  {profile.marca} · Comercial
                </span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-1">
              {navItems.map(item => {
                const Icon = item.icon
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      isActive
                        ? 'bg-black text-white'
                        : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-bold text-zinc-900 block">{profile.nombre}</span>
              <span className="text-[11px] text-zinc-500 block font-mono">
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

        {/* Mobile Navigation bar */}
        <div className="flex lg:hidden overflow-x-auto py-2 gap-1 border-t border-zinc-100">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap font-medium ${
                  isActive ? 'bg-black text-white' : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
