'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { ArrowLeft, Users, Mail, Phone, MapPin, Hash, Search } from 'lucide-react'

export default function AdminClientsPage() {
  const [clients, setClients] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'clients' | 'leads'>('all')
  const [searchTerm, setSearchTerm] = useState('')

  const loadClients = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/clientes')
      const data = await res.json()
      if (data.clientes) {
        setClients(data.clientes)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadClients()
  }, [loadClients])

  const filtered = clients.filter(c => {
    if (filter === 'clients' && !c.es_cliente) return false
    if (filter === 'leads' && c.es_cliente) return false
    const term = searchTerm.toLowerCase()
    return (
      c.nombre_propietario?.toLowerCase().includes(term) ||
      c.correo?.toLowerCase().includes(term) ||
      c.codigo_sap?.toLowerCase().includes(term) ||
      c.ciudad?.toLowerCase().includes(term)
    )
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
            <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
              Directorio General
            </p>
          </div>
          <h1 className="text-2xl font-black text-black tracking-tight mt-1">
            Clientes & Solicitudes de Contacto
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Directorio consolidado de clientes con código SAP, correo electrónico obligatorio y estado de relación comercial.
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filter === 'all'
                ? 'bg-black text-white'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            Todos ({clients.length})
          </button>
          <button
            onClick={() => setFilter('clients')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filter === 'clients'
                ? 'bg-black text-white'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            Clientes Oficiales
          </button>
          <button
            onClick={() => setFilter('leads')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filter === 'leads'
                ? 'bg-black text-white'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            Prospectos / Leads
          </button>
        </div>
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
        <div className="p-12 text-center text-zinc-400 text-xs">Cargando directorio de clientes...</div>
      ) : (
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 font-bold uppercase tracking-wider border-b border-zinc-200">
                <tr>
                  <th className="px-5 py-3">Código SAP</th>
                  <th className="px-5 py-3">Nombre & Correo</th>
                  <th className="px-5 py-3">Ciudad & Zona</th>
                  <th className="px-5 py-3">Clase / Tipo</th>
                  <th className="px-5 py-3">Teléfono</th>
                  <th className="px-5 py-3 text-center">Estado Comercial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-800 font-medium">
                {filtered.map(c => (
                  <tr key={c.id_cliente} className="hover:bg-zinc-50 transition">
                    <td className="px-5 py-4 font-mono font-bold text-black">
                      {c.codigo_sap || '— SIN SAP —'}
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-bold text-black block">{c.nombre_propietario}</span>
                      <span className="text-[11px] text-zinc-500 font-mono">{c.correo || 'Sin correo'}</span>
                    </td>
                    <td className="px-5 py-4 text-zinc-600">
                      {c.ciudad || c.zona || 'Bogotá'}
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-semibold text-zinc-900 block">
                        Clase {c.clase_cliente || 'A'}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {c.tipo_cliente || 'Salón'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-zinc-600 font-mono">
                      {c.telefono || '—'}
                    </td>
                    <td className="px-5 py-4 text-center">
                      {c.es_cliente ? (
                        <span className="inline-flex px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-black text-white">
                          Cliente Oficial
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-zinc-200 text-zinc-800">
                          Prospecto / Lead
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
