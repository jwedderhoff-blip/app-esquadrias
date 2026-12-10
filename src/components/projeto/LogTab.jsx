import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import Spinner from '../ui/Spinner'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const ACAO_META = {
  projeto_criado:      { label: 'Projeto criado',       cor: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' },
  projeto_editado:     { label: 'Projeto editado',       cor: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' },
  etapa_avancada:      { label: 'Etapa avançada',        cor: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400' },
  documento_adicionado:{ label: 'Documento adicionado',  cor: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300' },
  documento_excluido:  { label: 'Documento excluído',    cor: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' },
  checklist_atualizado:{ label: 'Checklist atualizado',  cor: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300' },
  pagamento_adicionado:{ label: 'Pagamento lançado',     cor: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' },
  pagamento_editado:   { label: 'Pagamento editado',     cor: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' },
  pagamento_excluido:  { label: 'Pagamento excluído',    cor: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' },
  pagamento_recebido:        { label: 'Baixa registrada',         cor: 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400' },
  orcamento_adicionado:      { label: 'Orçamento adicionado',     cor: 'bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-400' },
  orcamento_editado:         { label: 'Orçamento editado',        cor: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' },
  orcamento_removido:        { label: 'Orçamento removido',       cor: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' },
  orcamento_aprovado:        { label: 'Orçamento aprovado',       cor: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' },
  orcamento_desaprovado:     { label: 'Aprovação revertida',      cor: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400' },
  orcamento_arquivo_adicionado: { label: 'Anexo adicionado',      cor: 'bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-400' },
  orcamento_arquivo_removido:   { label: 'Anexo removido',        cor: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' },
  documento_substituido:     { label: 'Documento substituído',    cor: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' },
}

export default function LogTab({ projectId }) {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('activity_log')
      .select('*, users!usuario_id(nome)')
      .eq('project_id', projectId)
      .order('criado_em', { ascending: false })
      .then(({ data }) => { setLogs(data || []); setLoading(false) })
  }, [projectId])

  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>

  return (
    <div>
      <h2 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">Log de Atividades</h2>
      {logs.length === 0 ? (
        <p className="text-center text-gray-400 py-8 text-sm">Nenhuma atividade registrada.</p>
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400">Data</th>
                <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400">Usuário</th>
                <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400">Ação</th>
                <th className="text-left px-5 py-3 font-medium text-gray-600 dark:text-gray-400 hidden sm:table-cell">Detalhe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {format(new Date(log.criado_em), "dd/MM/yy HH:mm", { locale: ptBR })}
                  </td>
                  <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{log.users?.nome ?? '—'}</td>
                  <td className="px-5 py-3">
                    {(() => {
                      const meta = ACAO_META[log.acao]
                      return meta
                        ? <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${meta.cor}`}>{meta.label}</span>
                        : <span className="text-xs text-gray-500">{log.acao}</span>
                    })()}
                  </td>
                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400 hidden sm:table-cell">{log.detalhe}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
