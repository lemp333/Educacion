'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { UserPlus, ArrowLeft, Send, Mail, Phone, MapPin, Hash, Search } from 'lucide-react'

export default function VendorClientsPage() {
  const [clients, setClients] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    async function fetchClients() {
      try {
        setLoading(true)
        const stored = typeof window !== 'undefined' ? localStorage.getItem('sabama_user') : null
        const u = stored ? JSON.parse(stored) : null
        const url = u?.id_usuario ? `/api/clientes?id_vendedor=${u.id_usuario}` : '/api/clientes'
        const res = await fetch(url)
        const data = await res.json()
        if (data.clientes) {
          setClients(data.clientes)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchClients()
  }, [])

  const filtered = clients.filter(c =>
    c.nombre_propietario?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.codigo_sap?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.correo?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <Link
            href="/vendor"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver a Mi Panel
          </Link>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
            <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
              Directorio Comercial
            </p>
          </div>
          <h1 className="text-2xl font-black text-black tracking-tight mt-0.5">
            Mis Clientes y Salones
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Cartera de clientes con registro de código SAP, zona comercial y correo electrónico.
          </p>
        </div>

        <Link
          href="/vendor/clients/new"
          className="inline-flex items-center justify-center gap-2 bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          Registrar Nuevo Cliente
        </Link>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          placeholder="Buscar por nombre, código SAP o correo..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:ring-1 focus:ring-black"
        />
      </div>

      {loading ? (
        <div className="p-12 text-center text-zinc-400 text-sm">Cargando clientes de la base de datos...</div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-white border border-zinc-200 rounded-2xl">
          <p className="font-bold text-zinc-900 text-sm">No se encontraron clientes</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(client => (
            <div
              key={client.id_cliente}
              className="bg-white rounded-2xl border border-zinc-200 p-5 flex flex-col justify-between hover:border-black transition shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-black text-zinc-800 bg-zinc-100 px-2.5 py-0.5 rounded-md flex items-center gap-1">
                    <Hash className="w-3 h-3" />
                    {client.codigo_sap || 'SIN SAP'}
                  </span>
                  <span className="text-[11px] text-zinc-400 flex items-center gap-1 font-medium">
                    <MapPin className="w-3 h-3 text-zinc-300" />
                    {client.ciudad || client.zona || 'General'}
                  </span>
                </div>

                <div>
                  <h3 className="font-black text-black text-base leading-snug">
                    {client.nombre_propietario}
                  </h3>
                  {client.clase_cliente && (
                    <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
                      Clase {client.clase_cliente} · {client.tipo_cliente || 'Salón'}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-xs text-zinc-600 pt-1">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate font-mono">{client.correo || 'Sin correo registrado'}</span>
                  </div>
                  {client.telefono && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span>{client.telefono}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-zinc-100">
                <Link
                  href={`/vendor/invitations/new?client=${client.id_cliente}`}
                  className="w-full inline-flex items-center justify-center gap-2 bg-black hover:bg-zinc-800 text-white text-xs font-bold py-2.5 px-3 rounded-xl transition uppercase tracking-wider"
                >
                  <Send className="w-3.5 h-3.5" />
                  Invitar a un Curso
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
