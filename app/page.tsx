import Link from 'next/link'
import {
  Sparkles,
  GraduationCap,
  Briefcase,
  QrCode,
  ShieldCheck,
  ArrowRight,
  UserCheck,
  Award,
  BookOpen,
  Calendar,
  Layers,
  MapPin,
  ClipboardList,
  FileCheck2,
  CheckCircle2,
} from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-zinc-800 selection:text-white">
      {/* Top Navigation */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-white flex items-center justify-center text-black font-black">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-black text-sm tracking-widest text-white uppercase block">
                SABAMA EDUCACIÓN
              </span>
               {/*<span className="text-[10px] text-zinc-400 font-medium block">
                Portal de Capacitación, Asistencia & Certificación
              </span>

                 Hero Section */}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/*<Link
              href="/verify"
              className="text-xs font-medium text-zinc-300 hover:text-white px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 transition flex items-center gap-1.5"
            >
              <Award className="w-3.5 h-3.5 text-zinc-400" />
              Validar Certificado
            </Link>
             Hero Section */}
            <Link
              href="/login"
              className="bg-white hover:bg-zinc-200 text-black text-xs font-bold px-4 py-2 rounded-lg transition shadow-sm"
            >
              Acceso a la Plataforma
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto space-y-6">
        

          <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-tight">
            Gestión Integral de Capacitación y Asistencia
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Programación de Cursos, Talleres y Demostrativos, asignación y transferencia de cupos por regional, control de asistencia por código QR y gestión de visitas técnicas comerciales.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-black font-black text-xs px-6 py-3.5 rounded-xl shadow-lg transition"
            >
              Ingresar al Sistema
              <ArrowRight className="w-4 h-4" />
            </Link>
             {/*
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 font-semibold text-xs px-6 py-3.5 rounded-xl transition"
            >
              <Award className="w-4 h-4 text-zinc-400" />
              Verificar Certificado Oficial
            </Link>
                    Feature Cards Grid (Black/White/Neutral) */}
          </div>
        </div>


        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-20">
          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-black border border-zinc-800 flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5 text-zinc-300" />
            </div>
            <h3 className="font-bold text-sm text-white">Administrador</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Programación de actividades (Cursos, Talleres, Demostrativos), asignación de cupos a comerciales y aprobación de visitas técnicas.
            </p>
            <Link href="/admin" className="text-xs font-bold text-zinc-300 hover:text-white inline-flex items-center gap-1 pt-1">
              Ir a Administración →
            </Link>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-black border border-zinc-800 flex items-center justify-center text-white">
              <Layers className="w-5 h-5 text-zinc-300" />
            </div>
            <h3 className="font-bold text-sm text-white">Coordinador</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Supervisión de cronogramas de los educadores de su marca en modo lectura, registro de asistencias e informes diarios de gestión.
            </p>
            <Link href="/coordinator" className="text-xs font-bold text-zinc-300 hover:text-white inline-flex items-center gap-1 pt-1">
              Portal Coordinación →
            </Link>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-black border border-zinc-800 flex items-center justify-center text-white">
              <Briefcase className="w-5 h-5 text-zinc-300" />
            </div>
            <h3 className="font-bold text-sm text-white">Comercial / Vendedor</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Consulta de cupos en su regional, transferencia de cupos a colegas, invitación de clientes con correo obligatorio y solicitud de visitas técnicas.
            </p>
            <Link href="/vendor" className="text-xs font-bold text-zinc-300 hover:text-white inline-flex items-center gap-1 pt-1">
              Portal Comercial →
            </Link>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-black border border-zinc-800 flex items-center justify-center text-white">
              <GraduationCap className="w-5 h-5 text-zinc-300" />
            </div>
            <h3 className="font-bold text-sm text-white">Educador Técnico</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Cronograma unificado de cursos, talleres, demostrativos y visitas técnicas aprobadas, escáner QR de asistencia e Informe Diario bloqueado.
            </p>
            <Link href="/educator" className="text-xs font-bold text-zinc-300 hover:text-white inline-flex items-center gap-1 pt-1">
              Portal Educador →
            </Link>
          </div>
        </div>

      
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 py-6 text-center text-xs text-zinc-500">
        <p>© 2026 LUIS MORENO · Portal de Capacitación, Asistencia 

        </p>
      </footer>
    </div>
  )
}
