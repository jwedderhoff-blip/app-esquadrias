import { useState } from 'react'
import { MagnifyingGlassIcon, DocumentIcon, FolderOpenIcon } from '@heroicons/react/24/outline'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { ETAPA_LABEL } from '../lib/constants'
import Spinner from '../components/ui/Spinner'

export default function Producao() {
  const { profile } = useAuth()
  const companyId = profile?.empresa_ativa_id || profile?.company_id

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  async function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setSearched(true)

    const q = query.trim()
    const isNumeric = /^\d+$/.test(q)

    // 1. Busca projetos por número (eq) ou nome do cliente (ilike)
    let projectQuery = supabase
      .from('projects')
      .select('id, numero, nome_cliente, etapa')
      .eq('company_id', companyId)
      .order('numero', { ascending: false })
      .limit(30)

    if (isNumeric) {
      projectQuery = projectQuery.or(`numero.eq.${q},nome_cliente.ilike.%${q}%`)
    } else {
      projectQuery = projectQuery.ilike('nome_cliente', `%${q}%`)
    }

    const { data: projects, error } = await projectQuery

    if (error || !projects?.length) {
      setResults([])
      setLoading(false)
      return
    }

    // 2. Busca checklist de compra_material para esses projetos
    const ids = projects.map((p) => p.id)
    const { data: items } = await supabase
      .from('checklist_items')
      .select('project_id, dados')
      .in('project_id', ids)
      .eq('etapa', 'compra_material')

    const itemByProject = Object.fromEntries((items || []).map((i) => [i.project_id, i.dados]))

    setResults(projects.map((p) => ({ ...p, dados: itemByProject[p.id] ?? null })))
    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Produção</h1>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Número do projeto ou nome do cliente..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-60 transition"
        >
          Buscar
        </button>
      </form>

      {loading && (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="text-center py-10">
          <FolderOpenIcon className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Nenhum projeto encontrado para "{query}"
          </p>
        </div>
      )}

      <div className="space-y-3">
        {results.map((project) => {
          const dados = project.dados ?? {}
          const docs = [
            { label: 'Croqui do projeto', url: dados.croqui_url, nome: dados.croqui_nome },
            { label: 'Acessórios', url: dados.lista_acessorios_url, nome: dados.lista_acessorios_nome },
            { label: 'Barras', url: dados.lista_barras_url, nome: dados.lista_barras_nome },
            { label: 'Vidros', url: dados.lista_vidros_url, nome: dados.lista_vidros_nome },
          ].filter((d) => d.url)

          return (
            <div key={project.id}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    #{project.numero} — {project.nome_cliente}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                    {ETAPA_LABEL[project.etapa] ?? project.etapa}
                  </p>
                </div>
                {docs.length === 0 && (
                  <span className="text-xs text-gray-400 dark:text-gray-500 italic mt-0.5">
                    Sem documentos cadastrados
                  </span>
                )}
              </div>

              {docs.length > 0 && (
                <div className="space-y-1.5">
                  {docs.map(({ label, url, nome }) => (
                    <a
                      key={label}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors group"
                    >
                      <DocumentIcon className="w-4 h-4 text-gray-400 group-hover:text-blue-500 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide leading-none mb-0.5">
                          {label}
                        </p>
                        <p className="text-xs text-gray-700 dark:text-gray-300 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                          {nome}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
