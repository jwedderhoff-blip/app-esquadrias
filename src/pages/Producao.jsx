import { useState } from 'react'
import { MagnifyingGlassIcon, DocumentIcon } from '@heroicons/react/24/outline'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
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
    const { data, error } = await supabase
      .from('projects')
      .select(`
        id, numero, nome_cliente, etapa,
        checklist_items!inner(id, etapa, dados)
      `)
      .eq('company_id', companyId)
      .eq('checklist_items.etapa', 'compra_material')
      .or(`numero.ilike.%${q}%,nome_cliente.ilike.%${q}%`)
      .order('numero', { ascending: false })
      .limit(30)

    if (!error) setResults(data || [])
    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Produção</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Consulte croqui e listas de materiais por projeto
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Número ou nome do cliente..."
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
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-10">
          Nenhum projeto encontrado para "{query}"
        </p>
      )}

      <div className="space-y-4">
        {results.map((project) => {
          const item = project.checklist_items?.[0]
          const dados = item?.dados ?? {}
          const docs = [
            { label: 'Croqui do projeto', url: dados.croqui_url, nome: dados.croqui_nome },
            { label: 'Lista de Acessórios', url: dados.lista_acessorios_url, nome: dados.lista_acessorios_nome },
            { label: 'Lista de Barras', url: dados.lista_barras_url, nome: dados.lista_barras_nome },
            { label: 'Lista de Vidros', url: dados.lista_vidros_url, nome: dados.lista_vidros_nome },
          ].filter((d) => d.url)

          return (
            <div key={project.id}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    #{project.numero} — {project.nome_cliente}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 capitalize">
                    {project.etapa?.replace('_', ' ')}
                  </p>
                </div>
                {docs.length === 0 && (
                  <span className="text-xs text-gray-400 dark:text-gray-500 italic">Sem documentos</span>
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
                      className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors group"
                    >
                      <DocumentIcon className="w-4 h-4 text-gray-400 group-hover:text-blue-500 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide leading-none mb-0.5">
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
