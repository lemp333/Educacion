'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Sparkles, GraduationCap, Briefcase, Lock, Mail, ArrowLeft, Shield, Layers, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: email.trim(), password })
      })
      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Credenciales incorrectas.')
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('sabama_token', data.token)
        localStorage.setItem('sabama_user', JSON.stringify(data.user))
      }

      const role = data.user.rol_nombre || data.user.role
      if (role === 'coordinador' || role === 'coordinator') {
        router.push('/coordinator')
      } else if (role === 'vendedor' || role === 'vendor') {
        router.push('/vendor')
      } else if (role === 'educador' || role === 'educator') {
        router.push('/educator')
      } else {
        router.push('/admin')
      }
    } catch (err) {
      if (err instanceof TypeError) {
        setErrorMsg('No hay conexión con el servidor de acceso. Inicia el backend con «npm run server» y vuelve a intentarlo.')
      } else if (err instanceof Error) {
        setErrorMsg(err.message || 'Error al iniciar sesión.')
      } else {
        setErrorMsg('Ocurrió un error inesperado al iniciar sesión.')
      }
    } finally {
      setLoading(false)
    }
  }

  function fillCredentials(correo: string, pass: string) {
    setEmail(correo)
    setPassword(pass)
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-zinc-200 p-8 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al Inicio
        </Link>

        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-xl bg-black mx-auto flex items-center justify-center text-white shadow-md mb-2">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-zinc-950 tracking-tight">Portal de Educación</h1>
          <p className="text-xs text-zinc-500">
            Ingreso centralizado para Administrador, Coordinador, Educador y Comercial
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="usuario@sabama.com"
                required
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-10 pr-4 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-10 pr-4 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10 focus:border-black transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black hover:bg-zinc-800 text-white font-bold py-3 rounded-xl transition shadow-sm text-xs disabled:opacity-50"
          >
            {loading ? 'Validando credenciales...' : 'Ingresar a la Plataforma'}
          </button>
        </form>

        {/* Quick access cards for testing each role */}
        <div className="pt-4 border-t border-zinc-100">
          <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider text-center mb-2.5">
            Acceso Rápido por Perfil (Demo)
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              onClick={() => fillCredentials('admin@sabama.com', 'admin123')}
              className="p-2.5 text-left border border-zinc-200 rounded-xl hover:bg-zinc-50 transition flex items-center gap-2 group"
            >
              <Shield className="w-3.5 h-3.5 text-zinc-700 group-hover:text-black" />
              <div>
                <span className="font-bold block text-zinc-900 leading-tight">Admin</span>
                <span className="text-[10px] text-zinc-500">Gestión global</span>
              </div>
            </button>

            <button
              onClick={() => fillCredentials('coordinador@sabama.com', 'coordinador123')}
              className="p-2.5 text-left border border-zinc-200 rounded-xl hover:bg-zinc-50 transition flex items-center gap-2 group"
            >
              <Layers className="w-3.5 h-3.5 text-zinc-700 group-hover:text-black" />
              <div>
                <span className="font-bold block text-zinc-900 leading-tight">Coordinador</span>
                <span className="text-[10px] text-zinc-500">Marca Alfaparf</span>
              </div>
            </button>

            <button
              onClick={() => fillCredentials('vendedor@sabama.com', 'vendedor123')}
              className="p-2.5 text-left border border-zinc-200 rounded-xl hover:bg-zinc-50 transition flex items-center gap-2 group"
            >
              <Briefcase className="w-3.5 h-3.5 text-zinc-700 group-hover:text-black" />
              <div>
                <span className="font-bold block text-zinc-900 leading-tight">Comercial</span>
                <span className="text-[10px] text-zinc-500">Cupos & Visitas</span>
              </div>
            </button>

            <button
              onClick={() => fillCredentials('educador@sabama.com', 'educador123')}
              className="p-2.5 text-left border border-zinc-200 rounded-xl hover:bg-zinc-50 transition flex items-center gap-2 group"
            >
              <GraduationCap className="w-3.5 h-3.5 text-zinc-700 group-hover:text-black" />
              <div>
                <span className="font-bold block text-zinc-900 leading-tight">Educador</span>
                <span className="text-[10px] text-zinc-500">Agenda & QR</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
