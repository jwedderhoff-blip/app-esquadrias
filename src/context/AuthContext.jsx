import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [userCompany, setUserCompany] = useState(null)
  const [empresasAcesso, setEmpresasAcesso] = useState([]) // [{company, perfil}]
  const [viewingCompanyId, setViewingCompanyIdState] = useState(
    () => sessionStorage.getItem('viewingCompanyId') || null
  )
  const [viewingCompany, setViewingCompany] = useState(null)

  async function loadProfile(userId) {
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(userData)

    // Carregar todas as empresas que o usuário tem acesso
    const { data: acessos } = await supabase
      .from('user_company_access')
      .select('perfil, company:companies(id, nome, logo_url)')
      .eq('user_id', userId)
      .eq('ativo', true)
    setEmpresasAcesso(acessos || [])

    // Empresa ativa = empresa_ativa_id (ou fallback para company_id legado)
    const activeId = userData?.empresa_ativa_id || userData?.company_id
    if (activeId) {
      const { data: company } = await supabase
        .from('companies')
        .select('id, nome, logo_url')
        .eq('id', activeId)
        .single()
      setUserCompany(company)
    }
  }

  async function switchEmpresa(companyId) {
    if (!session?.user?.id) return
    await supabase
      .from('users')
      .update({ empresa_ativa_id: companyId })
      .eq('id', session.user.id)
    await loadProfile(session.user.id)
  }

  async function loadViewingCompany(id) {
    if (!id) { setViewingCompany(null); return }
    const { data } = await supabase.from('companies').select('id, nome, logo_url').eq('id', id).single()
    setViewingCompany(data)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else setSession(null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) loadProfile(session.user.id)
      else { setSession(null); setProfile(null); setEmpresasAcesso([]) }
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    loadViewingCompany(viewingCompanyId)
  }, [viewingCompanyId])

  function setViewingCompanyId(id) {
    if (id) sessionStorage.setItem('viewingCompanyId', id)
    else sessionStorage.removeItem('viewingCompanyId')
    setViewingCompanyIdState(id)
  }

  // Retorna o company_id efetivo para usar nas queries do frontend
  function effectiveCompanyId() {
    if (profile?.perfil === 'super_admin') return viewingCompanyId || null
    return profile?.empresa_ativa_id || profile?.company_id || null
  }

  async function signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error
  }

  async function signOut() {
    setViewingCompanyId(null)
    await supabase.auth.signOut()
  }

  const loading = session === undefined

  return (
    <AuthContext.Provider value={{
      session, profile, loading,
      viewingCompanyId, viewingCompany, setViewingCompanyId,
      userCompany,
      currentCompany: viewingCompany || userCompany,
      empresasAcesso,
      switchEmpresa,
      effectiveCompanyId,
      signIn, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
