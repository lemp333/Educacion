'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { UserCheck, Plus, CheckCircle2, XCircle, ShieldCheck, Tag, Phone, Mail, MapPin } from 'lucide-react'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [brands, setBrands] = useState<any[]>([])
  const [regionales, setRegionales] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Modal create user
  const [showUserModal, setShowUserModal] = useState(false)
  const [userForm, setUserForm] = useState({
    email: '',
    full_name: '',
    password: '',
    role: 'vendor',
    brand_id: '',
    id_regional: 1,
    phone: '',
  })

  // Modal create brand
  const [showBrandModal, setShowBrandModal] = useState(false)
  const [brandForm, setBrandForm] = useState({
    name: '',
    description: '',
  })

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const [resUsers, resBrands, resReg] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/marcas'),
        fetch('/api/regionales'),
      ])
      const dUsers = await resUsers.json()
      const dBrands = await resBrands.json()
      const dReg = await resReg.json()

      if (dUsers.users) setUsers(dUsers.users)
      if (dBrands.marcas) {
        setBrands(dBrands.marcas)
        if (dBrands.marcas.length > 0 && !userForm.brand_id) {
          setUserForm(f => ({ ...f, brand_id: String(dBrands.marcas[0].id_marca) }))
        }
      }
      if (dReg.regionales) setRegionales(dReg.regionales)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault()
    try {
      const roleIdMap: Record<string, number> = {
        admin: 1,
        vendor: 2,
        educator: 3,
        coordinator: 4,
      }

      const roleId = roleIdMap[userForm.role] || 2
      const payload: any = {
        nombre: userForm.full_name.trim(),
        correo: userForm.email.trim().toLowerCase(),
        password: userForm.password || 'sabama123',
        id_rol: roleId,
        id_regional: roleId === 2 ? userForm.id_regional : null,
        id_marca: (roleId === 2 || roleId === 4 || roleId === 3) && userForm.brand_id ? parseInt(userForm.brand_id, 10) : null,
      }

      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      setShowUserModal(false)
      setUserForm({
        email: '',
        full_name: '',
        password: '',
        role: 'vendor',
        brand_id: brands[0]?.id_marca ? String(brands[0].id_marca) : '',
        id_regional: 1,
        phone: '',
      })
      loadData()
    } catch (err) {
      console.error(err)
    }
  }

  async function handleCreateBrand(e: React.FormEvent) {
    e.preventDefault()
    try {
      await fetch('/api/marcas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: brandForm.name.trim(),
          descripcion: brandForm.description.trim(),
        }),
      })

      setShowBrandModal(false)
      setBrandForm({ name: '', description: '' })
      loadData()
    } catch (err) {
      console.error(err)
    }
  }

  async function handleToggle(userId: number) {
    try {
      await fetch(`/api/users/${userId}/toggle-active`, {
        method: 'PATCH',
      })
      loadData()
    } catch (err) {
      console.error(err)
    }
  }

  function getRoleBadge(roleName: string) {
    const r = roleName?.toLowerCase()
    if (r.includes('admin')) {
      return (
        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-black text-white">
          Administrador
        </span>
      )
    }
    if (r.includes('coordinador')) {
      return (
        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-800 text-white">
          Coordinador
        </span>
      )
    }
    if (r.includes('vendedor')) {
      return (
        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-200 text-zinc-900">
          Comercial
        </span>
      )
    }
    return (
      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-100 text-zinc-800 border border-zinc-200">
        Educador Técnico
      </span>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-black inline-block"></span>
            <p className="text-xs uppercase font-black tracking-widest text-zinc-500">
              Seguridad, Marcas & Roles
            </p>
          </div>
          <h1 className="text-2xl font-black text-black tracking-tight mt-1">
            Usuarios, Roles & Marcas
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Gestión de Administradores, Coordinadores, Vendedores Comerciales y Educadores Técnicos con segmentación regional.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowBrandModal(true)}
            className="inline-flex items-center gap-1.5 bg-white border border-zinc-300 text-zinc-800 font-bold text-xs uppercase tracking-wider px-3.5 py-2.5 rounded-xl hover:bg-zinc-50 transition"
          >
            <Tag className="w-4 h-4" />
            + Nueva Marca
          </button>
          <button
            onClick={() => setShowUserModal(true)}
            className="inline-flex items-center gap-1.5 bg-black hover:bg-zinc-800 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            + Nuevo Usuario
          </button>
        </div>
      </div>

      {/* Marcas Registradas */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-black text-black">
          Marcas Oficiales de la Empresa
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {brands.map(b => (
            <div key={b.id_marca} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 space-y-1">
              <span className="font-black text-black text-sm block">{b.nombre}</span>
              <p className="text-xs text-zinc-500 leading-relaxed">{b.descripcion || 'Línea profesional'}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Lista de Usuarios */}
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-black text-black text-base">Directorio Oficial de Usuarios & Roles</h2>
          <span className="text-xs text-zinc-400 font-mono">{users.length} usuarios registrados</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-zinc-400 text-xs">Cargando directorio de usuarios...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 font-bold uppercase tracking-wider border-b border-zinc-200">
                <tr>
                  <th className="px-5 py-3">Nombre & Correo</th>
                  <th className="px-5 py-3">Rol Asignado</th>
                  <th className="px-5 py-3">Regional</th>
                  <th className="px-5 py-3">Marca Asignada</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-800 font-medium">
                {users.map(u => (
                  <tr key={u.id_usuario} className="hover:bg-zinc-50 transition">
                    <td className="px-5 py-4">
                      <span className="font-bold text-black block">{u.nombre}</span>
                      <span className="text-[11px] text-zinc-500 font-mono">{u.correo}</span>
                    </td>
                    <td className="px-5 py-4">
                      {getRoleBadge(u.rol_nombre)}
                    </td>
                    <td className="px-5 py-4 text-zinc-600">
                      {u.regional_nombre || '—'}
                    </td>
                    <td className="px-5 py-4 font-semibold text-black">
                      {u.marca_nombre || '— (Nivel Empresa)'}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded ${
                          u.activo
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-zinc-100 text-zinc-500'
                        }`}
                      >
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleToggle(u.id_usuario)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition ${
                          u.activo
                            ? 'border-zinc-300 text-zinc-600 hover:text-red-600 hover:bg-zinc-100'
                            : 'border-emerald-200 text-emerald-800 bg-emerald-50'
                        }`}
                      >
                        {u.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL NUEVO USUARIO */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-zinc-200 p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                  Seguridad de Acceso
                </p>
                <h3 className="font-black text-lg text-black">
                  Registrar Nuevo Usuario
                </h3>
              </div>
              <button
                onClick={() => setShowUserModal(false)}
                className="text-zinc-400 hover:text-black font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Carlos Mendoza"
                  value={userForm.full_name}
                  onChange={e => setUserForm({ ...userForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Correo Electrónico (Usuario de Acceso) *
                </label>
                <input
                  type="email"
                  required
                  placeholder="carlos.mendoza@sabama.com"
                  value={userForm.email}
                  onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Contraseña Inicial *
                </label>
                <input
                  type="password"
                  placeholder="Dejar en blanco para: sabama123"
                  value={userForm.password}
                  onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Rol Único en el Sistema *
                  </label>
                  <select
                    value={userForm.role}
                    onChange={e => setUserForm({ ...userForm, role: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                  >
                    <option value="admin">Administrador General</option>
                    <option value="coordinator">Coordinador de Marca</option>
                    <option value="vendor">Vendedor Comercial</option>
                    <option value="educator">Educador Técnico</option>
                  </select>
                </div>

                {userForm.role === 'vendor' && (
                  <div>
                    <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                      Regional del Vendedor (Zona y Marca) *
                    </label>
                    <select
                      value={userForm.id_regional}
                      onChange={e => setUserForm({ ...userForm, id_regional: parseInt(e.target.value, 10) })}
                      className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-medium"
                    >
                      {regionales.map(r => (
                        <option key={r.id_regional} value={r.id_regional}>
                          {r.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {(userForm.role === 'vendor' || userForm.role === 'coordinator' || userForm.role === 'educator') && (
                <div>
                  <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                    Marca Asociada {userForm.role === 'educator' ? '(Marca Principal o Especialidad)' : '*'}
                  </label>
                  <select
                    required={userForm.role !== 'educator'}
                    value={userForm.brand_id}
                    onChange={e => setUserForm({ ...userForm, brand_id: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black font-semibold"
                  >
                    {userForm.role === 'educator' && <option value="">Todas las Marcas (Multimarca)</option>}
                    {brands.map(b => (
                      <option key={b.id_marca} value={b.id_marca}>
                        {b.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 font-bold text-zinc-600 hover:bg-zinc-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 font-bold uppercase tracking-wider bg-black text-white rounded-xl hover:bg-zinc-800 transition shadow-sm"
                >
                  Crear Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NUEVA MARCA */}
      {showBrandModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-zinc-200 p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <p className="text-[10px] uppercase font-black tracking-widest text-zinc-400">
                  Catálogo Sabama
                </p>
                <h3 className="font-black text-lg text-black">
                  Registrar Nueva Marca
                </h3>
              </div>
              <button
                onClick={() => setShowBrandModal(false)}
                className="text-zinc-400 hover:text-black font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBrand} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Nombre de la Marca *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Alfaparf Milano Professional"
                  value={brandForm.name}
                  onChange={e => setBrandForm({ ...brandForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 uppercase tracking-wider mb-1">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  placeholder="Línea capilar italiana de alto rendimiento..."
                  value={brandForm.description}
                  onChange={e => setBrandForm({ ...brandForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-xl focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setShowBrandModal(false)}
                  className="px-4 py-2 font-bold text-zinc-600 hover:bg-zinc-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 font-bold uppercase tracking-wider bg-black text-white rounded-xl hover:bg-zinc-800 transition"
                >
                  Guardar Marca
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
