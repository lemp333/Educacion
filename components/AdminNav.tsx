'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Sparkles,
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  Users,
  Award,
  FileSpreadsheet,
  UserCheck,
  Database,
  LogOut,
  MapPin,
  ClipboardList,
  FileCheck2,
} from 'lucide-react'

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/courses', label: 'Catálogo de Actividades', icon: BookOpen },
  { href: '/admin/groups', label: 'Grupos & Sesiones', icon: CalendarDays },
  { href: '/admin/quotas', label: 'Cupos por Vendedor', icon: MapPin },
  { href: '/admin/visits', label: 'Visitas Técnicas', icon: ClipboardList },
  { href: '/admin/reports-daily', label: 'Informes Diarios', icon: FileCheck2 },
  { href: '/admin/clients', label: 'Clientes', icon: Users },
  { href: '/admin/certificates', label: 'Certificados', icon: Award },
  { href: '/admin/users', label: 'Usuarios & Roles', icon: UserCheck },
  { href: '/admin/reports', label: 'Métricas', icon: FileSpreadsheet },
]

export default function AdminNav({ userName = 'Administración Sabama' }: { userName?: string }) {
  const pathname = usePathname()
  const router = useRouter()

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
            <Link href="/admin" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-black flex items-center justify-center text-white shadow-sm font-black">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="hidden sm:block">
                <span className="font-black text-xs tracking-wider text-black leading-none block uppercase">
                  SABAMA
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                  Panel Administrador
                </span>
              </div>
            </Link>

            <div className="hidden xl:flex items-center gap-1">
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

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-bold text-zinc-900 block">{userName}</span>
              <span className="text-[10px] text-zinc-500 block">Administrador General</span>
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

        {/* Secondary scrollable nav bar for smaller viewports */}
        <div className="xl:hidden flex items-center gap-1 overflow-x-auto py-2 border-t border-zinc-100">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition whitespace-nowrap ${
                  isActive
                    ? 'bg-black text-white font-bold'
                    : 'text-zinc-600 hover:text-black hover:bg-zinc-100'
                }`}
              >
                <Icon className={`w-3 h-3 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
