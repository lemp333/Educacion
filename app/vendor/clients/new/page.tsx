'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, UserPlus, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react'
import { saveClient } from '@/lib/data-service'

export default function NewClientPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [sapCode, setSapCode] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('Bogotá')
  const [zone, setZone] = useState('Zona Norte')
  const [claseCliente, setClaseCliente] = useState('A')
  const [tipoCliente, setTipoCliente] = useState('Distribuidor / Salón')
  const [isClient, setIsClient] = useState(true)
  const [wantsContact, setWantsContact] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  async function handleSAPBlur() {
    if (!sapCode.trim()) return
    try {
      const res = await fetch(`/api/clientes?search=${encodeURIComponent(sapCode.trim())}`)
      const data = await res.json()
      if (data.clientes && data.clientes.length > 0) {
        const existing = data.clientes.find(
          (c: any) => c.codigo_sap?.toLowerCase() === sapCode.trim().toLowerCase()
        )
        if (existing) {
          setFullName(existing.nombre_propietario)
          if (existing.correo) setEmail(existing.correo)
          if (existing.telefono) setPhone(existing.telefono)
          if (existing.direccion) setAddress(existing.direccion)
          if (existing.ciudad) setCity(existing.ciudad)
          setInfoMessage('Cliente existente recuperado por Código SAP. Datos completados automáticamente.')
        }
      }
    } catch {
      // ignore
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('El correo electrónico es estrictamente obligatorio para el registro del cliente y envío de invitaciones.')
      return
    }

    try {
      setLoading(true)

      const stored = typeof window !== 'undefined' ? localStorage.getItem('sabama_user') : null
      const u = stored ? JSON.parse(stored) : null

      const payload = {
        nombre_propietario: fullName.trim(),
        correo: email.trim().toLowerCase(),
        telefono: phone.trim(),
        direccion: address.trim(),
        codigo_sap: sapCode.trim() ? sapCode.trim().toUpperCase() : null,
        ciudad: city,
        zona: zone,
        clase_cliente: claseCliente,
        tipo_cliente: tipoCliente,
        es_cliente: isClient,
        desea_contacto: !isClient ? wantsContact : false,
        id_vendedor: u?.id_usuario || null,
      }

      // Save to PostgreSQL backend
      const res = await fetch('/api/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Error al guardar cliente en el servidor.')
      }

      // Sync local state as well
      saveClient({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        sap_code: sapCode.trim() ? sapCode.trim().toUpperCase() : null,
        is_client: isClient,
        wants_contact: !isClient ? wantsContact : false,
        city,
        zone,
        registered_by_vendor_id: 'vendedor-actual',
      })

      router.push('/vendor/clients')
    } catch (err: any) {
      setErrorMsg(err.message || 'Error guardando cliente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href="/vendor/clients"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-black font-semibold"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver a mis clientes
      </Link>

      <div className="bg-white rounded-2xl border border-zinc-200 p-8 shadow-sm space-y-6">
        <div>
          <span className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
            Ficha de Cliente Sabama
          </span>
          <h1 className="text-xl font-black text-black tracking-tight mt-0.5">
            Registrar Cliente o Salón Comercial
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Diligencia la información del cliente. El correo electrónico es requerido para la recepción de invitaciones y códigos QR de asistencia.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMessage && (
          <div className="p-3 bg-zinc-100 border border-zinc-200 rounded-xl text-zinc-800 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-black" />
            <span>{infoMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
              Código SAP (Si lo tiene)
            </label>
            <input
              type="text"
              value={sapCode}
              onChange={e => setSapCode(e.target.value)}
              onBlur={handleSAPBlur}
              placeholder="Ej. SAP-88019"
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
              Nombre del Dueño del Salón o Razón Social *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="Ej. Salón Imagen & Belleza (Patricia Restrepo)"
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Correo Electrónico * (Obligatorio)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="contacto@salonbelleza.com"
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Teléfono de Contacto *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+57 310 123 4567"
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
              Dirección Principal del Salón
            </label>
            <input
              type="text"
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="Calle 100 # 15-20, Local 3"
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Ciudad
              </label>
              <input
                type="text"
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="Bogotá, Medellín..."
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Zona Comercial
              </label>
              <input
                type="text"
                value={zone}
                onChange={e => setZone(e.target.value)}
                placeholder="Norte, Centro, Occidente..."
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Clase de Cliente
              </label>
              <select
                value={claseCliente}
                onChange={e => setClaseCliente(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="A">Clase A (Alto consumo)</option>
                <option value="B">Clase B (Medio)</option>
                <option value="C">Clase C (Estándar)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1">
                Tipo de Cliente
              </label>
              <select
                value={tipoCliente}
                onChange={e => setTipoCliente(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="Distribuidor / Salón">Distribuidor / Salón</option>
                <option value="Salón Exclusivo">Salón Exclusivo</option>
                <option value="Academia">Academia</option>
                <option value="Peluquería Independiente">Peluquería Independiente</option>
              </select>
            </div>
          </div>

          {/* Relación Comercial */}
          <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50 space-y-3">
            <span className="font-bold text-zinc-800 block text-xs">
              Estado Comercial de la Relación:
            </span>

            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="isClientRadio"
                  checked={isClient}
                  onChange={() => {
                    setIsClient(true)
                    setWantsContact(false)
                  }}
                  className="accent-black"
                />
                <span className="font-semibold text-zinc-800 text-xs">Ya es Cliente Oficial</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="isClientRadio"
                  checked={!isClient}
                  onChange={() => {
                    setIsClient(false)
                    setWantsContact(true)
                  }}
                  className="accent-black"
                />
                <span className="font-semibold text-zinc-800 text-xs">Aún NO es Cliente</span>
              </label>
            </div>

            {!isClient && (
              <div className="pt-2 border-t border-zinc-200">
                <label className="flex items-center gap-2 text-zinc-900 font-semibold text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wantsContact}
                    onChange={e => setWantsContact(e.target.checked)}
                    className="rounded accent-black"
                  />
                  <span>
                    Desea que el equipo comercial lo contacte para apertura de cuenta
                  </span>
                </label>
              </div>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-zinc-100">
            <Link
              href="/vendor/clients"
              className="font-bold text-xs text-zinc-500 hover:text-black px-3 py-2"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="bg-black hover:bg-zinc-800 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm transition disabled:opacity-50 uppercase tracking-wider"
            >
              {loading ? 'Guardando...' : 'Guardar Cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
