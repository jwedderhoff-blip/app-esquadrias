import { useEffect, useState } from 'react'
import { PlusIcon, PencilSquareIcon } from '@heroicons/react/24/outline'
import { supabase } from '../lib/supabase'
import { PERFIL_LABEL } from '../lib/constants'
import { useAuth } from '../context/AuthContext'
import Spinner from '../components/ui/Spinner'
import toast from 'react-hot-toast'

const PERFIS = ['visualizador', 'operacional', 'comercial', 'financeiro', 'compras', 'administrador']

function ModalUsuario({ usuario, onClose, onSaved, defaultCompanyId, isSuperAdmin }) {
  const editing = !!usuario?.id
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [email, setEmail] = useState(usuario?.email ?? '')
  const [perfil, setPerfil] = useState(usuario?.perfil ?? 'operacional')
  const [ativo, setAtivo] = useState(usuario?.ativo ?? true)
  const [senha, setSenha] = useState('')
  const [selectedCompanyIds, setSelectedCompanyIds] = useState(
    usuario?.company_id ? [usuario.company_id] : (defaultCompanyId ? [defaultCompanyId] : [])
  )
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isSuperAdmin) {
      supabase.from('companies').select('id, nome').eq('ativo', true).order('nome')
        .then(({ data }) => setCompanies(data || []))
      if (editing && usuario?.id) {
        supabase.from('user_company_access').select('company_id').eq('user_id', usuario.id)
          .then(({ data }) => { if (data?.length) setSelectedCompanyIds(data.map(a => a.company_id)) })
      }
    }
  }, [])

  function toggleCompany(id) {
    setSelectedCompanyIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)

    try {
      if (editing) {
        const primaryId = selectedCompanyIds[0] || null
        const update = { nome, perfil, ativo }
        if (isSuperAdmin) {
          update.company_id = primaryId
          update.empresa_ativa_id = primaryId
        }
        const { error } = await supabase.from('users').update(update).eq('id', usuario.id)
        if (error) { toast.error('Erro ao atualizar usuário: ' + error.message); setLoading(false); return }

        if (isSuperAdmin) {
          const { data: existing } = await supabase.from('user_company_access')
            .select('company_id').eq('user_id', usuario.id)
          const existingIds = (existing || []).map(a => a.company_id)
          const toRemove = existingIds.filter(id => !selectedCompanyIds.includes(id))
          if (toRemove.length) {
            await supabase.from('user_company_access').delete()
              .eq('user_id', usuario.id).in('company_id', toRemove)
          }
          if (selectedCompanyIds.length) {
            await supabase.from('user_company_access').upsert(
              selectedCompanyIds.map(cid => ({ user_id: usuario.id, company_id: cid, perfil, ativo: true })),
              { onConflict: 'user_id,company_id' }
            )
          }
        }

        if (senha.trim()) {
          const { data: { session } } = await supabase.auth.getSession()
          const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/update-user-password`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session?.access_token}`,
              'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({ user_id: usuario.id, new_password: senha.trim() }),
          })
          const result = await res.json().catch(() => ({}))
          if (!res.ok) { toast.error('Senha não atualizada: ' + (result.error || res.statusText)); setLoading(false); return }
        }

        toast.success('Usuário atualizado!')
      } else {
        const primaryId = selectedCompanyIds[0] || null
        const { data: { session } } = await supabase.auth.getSession()
        const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-user`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ email, password: senha, nome, perfil, ativo, company_id: primaryId }),
        })
        const result = await res.json().catch(() => ({}))
        if (!res.ok) {
          const msg = result.error || res.statusText || 'Erro desconhecido'
          const friendly = msg.includes('already registered') || msg.includes('already been registered')
            ? 'Este e-mail já está cadastrado no sistema.'
            : msg
          toast.error('Erro ao criar usuário: ' + friendly)
          setLoading(false)
          return
        }
        if (result.id && selectedCompanyIds.length) {
          await supabase.from('user_company_access').insert(
            selectedCompanyIds.map(cid => ({ user_id: result.id, company_id: cid, perfil, ativo: true }))
          )
        }
        toast.success('Usuário criado!')
      }

      setLoading(false)
      onSaved()
      onClose()
    } catch (err) {
      toast.error('Erro inesperado: ' + err.message)
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-md p-6 my-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-5">{editing ? 'Editar usuário' : 'Novo usuário'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome *</label>
            <input value={nome} onChange={(e) => setNome(e.target.value)} required
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          {!editing ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email *</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Senha *</label>
                <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={6}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nova senha <span className="text-gray-400 font-normal">(opcional — deixe em branco para manter)</span>
              </label>
              <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} minLength={6}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Perfil *</label>
            <select value={perfil} onChange={(e) => setPerfil(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500">
              {PERFIS.map((p) => <option key={p} value={p}>{PERFIL_LABEL[p]}</option>)}
            </select>
          </div>
          {isSuperAdmin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Empresa(s) <span className="text-xs text-gray-400 font-normal">— pode selecionar mais de uma</span>
              </label>
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 space-y-1.5 max-h-40 overflow-y-auto">
                {companies.map((c) => (
                  <label key={c.id} className="flex items-center gap-2.5 cursor-pointer rounded px-1 py-0.5 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <input type="checkbox" checked={selectedCompanyIds.includes(c.id)} onChange={() => toggleCompany(c.id)}
                      className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{c.nome}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input type="checkbox" id="ativo" checked={ativo} onChange={(e) => setAtivo(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500" />
            <label htmlFor="ativo" className="text-sm text-gray-700 dark:text-gray-300">Usuário ativo</label>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
              Cancelar
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition">
              {loading ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Usuarios() {
  const { profile, effectiveCompanyId } = useAuth()
  const isSuperAdmin = profile?.perfil === 'super_admin'
  const canCreateUsers = isSuperAdmin || profile?.perfil === 'administrador'
  const companyId = effectiveCompanyId()
  const [users, setUsers] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  async function fetchUsers() {
    if (!companyId) {
      // super_admin: vê todos
      const { data } = await supabase.from('users').select('*, companies!users_company_id_fkey(nome)').order('nome')
      setUsers(data || [])
      setLoading(false)
      return
    }
    // Coleta IDs de usuários com acesso via user_company_access
    const { data: accessRows } = await supabase
      .from('user_company_access').select('user_id').eq('company_id', companyId)
    const accessIds = (accessRows || []).map((r) => r.user_id)
    // Busca usuários: company_id direto OU acesso multi-empresa
    let q = supabase.from('users').select('*, companies!users_company_id_fkey(nome)').order('nome')
    if (accessIds.length) {
      q = q.or(`company_id.eq.${companyId},id.in.(${accessIds.join(',')})`)
    } else {
      q = q.eq('company_id', companyId)
    }
    const { data } = await q
    setUsers(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchUsers() }, [companyId])

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Usuários</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{users.length} usuário{users.length !== 1 ? 's' : ''}</p>
        </div>
        {canCreateUsers && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
          >
            <PlusIcon className="w-4 h-4" />
            Novo usuário
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400">Nome</th>
              <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400 hidden sm:table-cell">Email</th>
              {isSuperAdmin && <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">Empresa</th>}
              <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400">Perfil</th>
              <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400">Status</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <td className="px-5 py-3.5 font-medium text-gray-800 dark:text-gray-200">{u.nome}</td>
                <td className="px-5 py-3.5 text-gray-500 dark:text-gray-400 hidden sm:table-cell">{u.email}</td>
                {isSuperAdmin && (
                  <td className="px-5 py-3.5 text-gray-500 dark:text-gray-400 text-xs hidden md:table-cell">
                    {u.companies?.nome ?? <span className="text-gray-300 dark:text-gray-600">—</span>}
                  </td>
                )}
                <td className="px-5 py-3.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    {PERFIL_LABEL[u.perfil] ?? u.perfil}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${u.ativo ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                    {u.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button onClick={() => setModal(u)} className="text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" title="Editar">
                    <PencilSquareIcon className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal !== null && canCreateUsers && (
        <ModalUsuario
          usuario={modal?.id ? modal : null}
          onClose={() => setModal(null)}
          onSaved={fetchUsers}
          defaultCompanyId={companyId}
          isSuperAdmin={isSuperAdmin}
        />
      )}
    </div>
  )
}
