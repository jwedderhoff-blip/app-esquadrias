import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, EllipsisVerticalIcon, PencilSquareIcon, TrashIcon, XMarkIcon, PlusIcon, BanknotesIcon, CheckCircleIcon, ChevronDownIcon, ChevronUpIcon, PaperClipIcon, ClockIcon, TableCellsIcon } from '@heroicons/react/24/outline'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { ETAPAS, ETAPA_INDEX } from '../lib/constants'
import EtapaBadge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import ChecklistTab from '../components/projeto/ChecklistTab'
import RelatorioTab from '../components/projeto/RelatorioTab'
import LogTab from '../components/projeto/LogTab'
import toast from 'react-hot-toast'

function ModalEditarProjeto({ project, usuarios, onClose, onSaved, session, isSuperAdmin, companies }) {
  const [form, setForm] = useState({
    numero_orcamento: project.numero_orcamento ?? '',
    numero_pedido: project.numero_pedido ?? '',
    titulo: project.titulo ?? '',
    cliente: project.cliente ?? '',
    cliente_cpf_cnpj: project.cliente_cpf_cnpj ?? '',
    cliente_fone: project.cliente_fone ?? '',
    cliente_email: project.cliente_email ?? '',
    criado_por: project.criado_por ?? '',
    company_id: project.company_id ?? '',
    observacoes: project.observacoes ?? '',
  })
  const [confirmando, setConfirmando] = useState(false)
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const LABELS = {
    numero_orcamento: 'Nº orçamento', numero_pedido: 'Nº pedido',
    titulo: 'Título', cliente: 'Cliente',
    cliente_cpf_cnpj: 'CPF/CNPJ',
    cliente_fone: 'Telefone', cliente_email: 'Email cliente',
    criado_por: 'Responsável',
    company_id: 'Empresa responsável',
    observacoes: 'Observações',
  }

  function buildDiff() {
    return Object.entries(form)
      .filter(([k, v]) => String(v ?? '') !== String(project[k] ?? ''))
      .map(([k]) => LABELS[k] ?? k)
  }

  function resolveValor(k, val) {
    if (!val) return '—'
    if (k === 'criado_por') return usuarios.find((u) => u.id === val)?.nome ?? val
    if (k === 'company_id') return (companies || []).find((c) => c.id === val)?.nome ?? val
    return String(val).trim() || '—'
  }

  function buildDiffDetalhe() {
    const changed = Object.entries(form)
      .filter(([k, v]) => String(v ?? '') !== String(project[k] ?? ''))
    const linhas = changed.map(([k, v]) => {
      const label = LABELS[k] ?? k
      const anterior = resolveValor(k, project[k])
      const novo = resolveValor(k, v)
      if (k === 'observacoes') return `${label}: "${anterior}" → "${novo}"`
      return `${label}: ${anterior} → ${novo}`
    })
    return linhas.join(' | ')
  }

  async function handleSave() {
    setLoading(true)
    const { error } = await supabase.from('projects')
      .update({ ...form, atualizado_em: new Date().toISOString() })
      .eq('id', project.id)

    if (error) { toast.error('Erro ao salvar: ' + error.message); setLoading(false); return }

    // Se mudou empresa, migra pagamentos para a nova company
    if (form.company_id && form.company_id !== project.company_id) {
      await supabase.from('pagamentos')
        .update({ company_id: form.company_id })
        .eq('project_id', project.id)
    }

    await supabase.rpc('insert_activity_log', { p_project_id: project.id, p_acao: 'projeto_editado', p_detalhe: buildDiffDetalhe() })

    toast.success('Projeto atualizado!')
    setLoading(false)
    onSaved()
    onClose()
  }

  const diff = buildDiff()

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-lg my-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Editar projeto</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><XMarkIcon className="w-5 h-5" /></button>
        </div>

        {!confirmando ? (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nº orçamento</label>
                <input value={form.numero_orcamento} onChange={set('numero_orcamento')} placeholder="ORC-2024-001"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nº pedido / contrato</label>
                <input value={form.numero_pedido} onChange={set('numero_pedido')} placeholder="PED-2024-001"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Título *</label>
              <input value={form.titulo} onChange={set('titulo')} required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nome do cliente *</label>
              <input value={form.cliente} onChange={set('cliente')} required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">CPF / CNPJ</label>
              <input value={form.cliente_cpf_cnpj} onChange={set('cliente_cpf_cnpj')} placeholder="000.000.000-00 ou 00.000.000/0001-00"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Telefone / WhatsApp</label>
                <input type="tel" value={form.cliente_fone} onChange={set('cliente_fone')} placeholder="(11) 99999-9999"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Email do cliente</label>
                <input type="email" value={form.cliente_email} onChange={set('cliente_email')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Responsável</label>
              <select value={form.criado_por} onChange={set('criado_por')}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
              </select>
            </div>
            {isSuperAdmin && companies?.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Empresa responsável</label>
                <select value={form.company_id} onChange={set('company_id')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">— sem empresa —</option>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Observações</label>
              <textarea value={form.observacoes} onChange={set('observacoes')} rows={3}
                placeholder="Ex: conferir com cliente a data de entrega de acordo com a finalização da obra"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={onClose} className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">Cancelar</button>
              <button onClick={() => setConfirmando(true)} disabled={diff.length === 0}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
                Revisar alterações
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Confirme as alterações nos campos:</p>
            <ul className="mb-5 space-y-1">
              {diff.map((campo) => (
                <li key={campo} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                  {campo}
                </li>
              ))}
            </ul>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-5">Esta ação será registrada no log do projeto.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmando(false)} className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">Voltar</button>
              <button onClick={handleSave} disabled={loading}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition">
                {loading ? 'Salvando...' : 'Confirmar e salvar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ModalConfirmarExclusao({ project, onClose, onConfirm, loading }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
            <TrashIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">Excluir projeto</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Esta ação não pode ser desfeita.</p>
          </div>
        </div>
        <p className="text-sm text-gray-700 dark:text-gray-300 mb-1">Você está prestes a excluir:</p>
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-5">"{project.titulo}"</p>
        <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-2 mb-5">
          Todos os dados, checklist e documentos deste projeto serão removidos permanentemente.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">Cancelar</button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition">
            {loading ? 'Excluindo...' : 'Excluir projeto'}
          </button>
        </div>
      </div>
    </div>
  )
}

const TABS = [
  { key: 'etapas', label: 'Etapas & Checklist' },
  { key: 'relatorio', label: 'Relatório' },
  { key: 'log', label: 'Log' },
]

export default function ProjetoDetalhe() {
  const { id } = useParams()
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [checklistItems, setChecklistItems] = useState([])
  const [selectedEtapa, setSelectedEtapa] = useState(null)
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [advancing, setAdvancing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [tab, setTab] = useState('etapas')
  const [editModal, setEditModal] = useState(false)
  const [deleteModal, setDeleteModal] = useState(false)
  const [actionMenu, setActionMenu] = useState(false)
  const [advanceModal, setAdvanceModal] = useState(false)
  const [stageStats, setStageStats] = useState({})
  const [pagamentos, setPagamentos] = useState([])
  const [editandoValor, setEditandoValor] = useState(false)
  const [valorInput, setValorInput] = useState('')
  const [valorChecklist, setValorChecklist] = useState(null)
  const [modalPagamento, setModalPagamento] = useState(false)
  const [formPagamento, setFormPagamento] = useState({ descricao: '', valor: '', data_pagamento: '', forma_recebimento: '', destino: '' })
  const [comprovanteFile, setComprovanteFile] = useState(null)
  const [savingPagamento, setSavingPagamento] = useState(false)
  const [editandoPagamento, setEditandoPagamento] = useState(null)
  const [formEditPagamento, setFormEditPagamento] = useState({ descricao: '', valor: '', data_pagamento: '', forma_recebimento: '', destino: '' })
  const [comprovanteEditFile, setComprovanteEditFile] = useState(null)
  const [savingEditPagamento, setSavingEditPagamento] = useState(false)
  const [modalParcelamento, setModalParcelamento] = useState(false)
  const [formParcelamento, setFormParcelamento] = useState({ descricao: '', valorParcela: '', numParcelas: '', primeiroVencimento: '', forma_recebimento: '' })
  const [savingParcelamento, setSavingParcelamento] = useState(false)
  const [modalBaixa, setModalBaixa] = useState(null)
  const [formBaixa, setFormBaixa] = useState({ data_pagamento: '', forma_recebimento: '' })
  const [savingBaixa, setSavingBaixa] = useState(false)
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)
  const [gruposAbertos, setGruposAbertos] = useState({ producao: false, posvenda: false })
  const [financeiroAberto, setFinanceiroAberto] = useState(() => {
    try { return localStorage.getItem('financeiro_aberto') !== 'false' } catch { return true }
  })

  const _perfil = profile?.perfil
  const isSuperAdmin = _perfil === 'super_admin'
  const canEditComercial = ['administrador', 'comercial', 'super_admin'].includes(_perfil)
  const canEditFinanceiro = ['administrador', 'financeiro', 'super_admin'].includes(_perfil)
  const canEditCompras = ['administrador', 'compras', 'super_admin'].includes(_perfil)
  const canEdit = canEditComercial || canEditFinanceiro || canEditCompras
  const canDelete = ['administrador', 'super_admin'].includes(_perfil)
  const isOperacional = _perfil === 'operacional'
  const [companies, setCompanies] = useState([])

  async function fetchProject() {
    const { data } = await supabase
      .from('projects')
      .select('*, users!criado_por(nome)')
      .eq('id', id)
      .single()
    setProject(data)
    return data
  }

  async function loadStageChecklist(etapa) {
    setSelectedEtapa(etapa)
    const { data: existing } = await supabase
      .from('checklist_items')
      .select('*')
      .eq('project_id', id)
      .eq('etapa', etapa)
      .order('ordem')

    if (existing?.length) {
      setChecklistItems(existing)
      return
    }

    // Etapa ainda não iniciada — cria itens a partir dos templates
    const { data: templates } = await supabase
      .from('checklist_templates')
      .select('*')
      .eq('etapa', etapa)
      .order('ordem')

    if (templates?.length) {
      const { data: inserted } = await supabase
        .from('checklist_items')
        .insert(templates.map((t) => ({
          project_id: id,
          etapa,
          descricao: t.descricao,
          requer_documento: t.requer_documento ?? false,
          ordem: t.ordem,
        })))
        .select()
      setChecklistItems((inserted || []).sort((a, b) => a.ordem - b.ordem))
    } else {
      setChecklistItems([])
    }
  }

  async function loadAllStageStats() {
    const { data } = await supabase
      .from('checklist_items')
      .select('etapa, concluido')
      .eq('project_id', id)
    const stats = {}
    for (const item of data || []) {
      if (!stats[item.etapa]) stats[item.etapa] = { total: 0, done: 0 }
      stats[item.etapa].total++
      if (item.concluido) stats[item.etapa].done++
    }
    setStageStats(stats)
  }

  async function fetchPagamentos() {
    const { data } = await supabase
      .from('pagamentos')
      .select('*')
      .eq('project_id', id)
      .order('pago', { ascending: true })
      .order('data_vencimento', { ascending: true, nullsFirst: false })
      .order('data_pagamento', { ascending: true, nullsFirst: false })
    setPagamentos(data || [])
  }

  async function syncValorContrato(projectData) {
    const { data } = await supabase
      .from('checklist_items')
      .select('dados')
      .eq('project_id', id)
      .eq('etapa', 'contrato')
      .eq('descricao', 'Valor contratual registrado')
      .eq('concluido', true)
      .maybeSingle()
    const raw = data?.dados?.valor
    if (!raw) return
    const valor = parseFloat(String(raw).replace(',', '.'))
    if (isNaN(valor) || valor <= 0) return
    setValorChecklist(valor)
    if (projectData?.valor_contrato == null) {
      await supabase.from('projects').update({ valor_contrato: valor }).eq('id', id)
      setProject((p) => ({ ...p, valor_contrato: valor }))
    }
  }

  async function sincronizarComChecklist() {
    if (valorChecklist == null) return
    const { error } = await supabase.from('projects').update({ valor_contrato: valorChecklist }).eq('id', id)
    if (error) { toast.error('Erro ao sincronizar'); return }
    setProject((p) => ({ ...p, valor_contrato: valorChecklist }))
    toast.success('Valor sincronizado com o contrato')
  }

  async function salvarValorContrato() {
    const valor = parseFloat(valorInput.replace(',', '.'))
    if (isNaN(valor) || valor < 0) { toast.error('Valor inválido'); return }
    const anterior = project.valor_contrato
    const { error } = await supabase.from('projects').update({ valor_contrato: valor }).eq('id', id)
    if (error) { toast.error('Erro ao salvar'); return }
    setProject((p) => ({ ...p, valor_contrato: valor }))
    setEditandoValor(false)
    const fmtV = (v) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '—'
    await supabase.rpc('insert_activity_log', { p_project_id: id, p_acao: 'projeto_editado', p_detalhe: `Valor do contrato: ${fmtV(anterior)} → ${fmtV(valor)}` })
    toast.success('Valor do contrato atualizado')
  }

  async function adicionarPagamento() {
    const valor = parseFloat(formPagamento.valor.replace(',', '.'))
    if (isNaN(valor) || valor <= 0) { toast.error('Valor inválido'); return }
    if (!formPagamento.descricao.trim()) { toast.error('Informe uma descrição'); return }
    setSavingPagamento(true)
    const { data: pag, error } = await supabase.from('pagamentos').insert({
      project_id: id,
      company_id: project.company_id,
      descricao: formPagamento.descricao.trim(),
      valor,
      data_pagamento: formPagamento.data_pagamento || null,
      forma_recebimento: formPagamento.forma_recebimento || null,
      destino: formPagamento.destino.trim() || null,
      criado_por: session.user.id,
    }).select().single()
    if (error) { setSavingPagamento(false); toast.error('Erro: ' + error.message); return }

    if (comprovanteFile && pag) {
      const ext = comprovanteFile.name.split('.').pop()
      const path = `comprovantes/${project.company_id}/${pag.id}.${ext}`
      const { data: up } = await supabase.storage.from('documents').upload(path, comprovanteFile, { upsert: true })
      if (up) {
        const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(path)
        await supabase.from('pagamentos').update({ comprovante_url: publicUrl }).eq('id', pag.id)
      }
    }

    setSavingPagamento(false)
    setFormPagamento({ descricao: '', valor: '', data_pagamento: '', forma_recebimento: '', destino: '' })
    setComprovanteFile(null)
    setModalPagamento(false)
    fetchPagamentos()
    const fmtBRLLog = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
    await supabase.rpc('insert_activity_log', { p_project_id: id, p_acao: 'pagamento_adicionado', p_detalhe: `${formPagamento.descricao.trim()} — ${fmtBRLLog(valor)}${formPagamento.forma_recebimento ? ` via ${formPagamento.forma_recebimento}` : ''}` })
    toast.success('Pagamento registrado')
  }

  function abrirEditarPagamento(pag) {
    setFormEditPagamento({
      descricao: pag.descricao || '',
      valor: String(pag.valor).replace('.', ','),
      data_pagamento: pag.data_pagamento || '',
      forma_recebimento: pag.forma_recebimento || '',
      destino: pag.destino || '',
    })
    setComprovanteEditFile(null)
    setEditandoPagamento(pag)
  }

  async function salvarEditPagamento() {
    const valor = parseFloat(formEditPagamento.valor.replace(',', '.'))
    if (isNaN(valor) || valor <= 0) { toast.error('Valor inválido'); return }
    if (!formEditPagamento.descricao.trim()) { toast.error('Informe uma descrição'); return }
    setSavingEditPagamento(true)

    let comprovante_url = editandoPagamento.comprovante_url ?? null
    if (comprovanteEditFile) {
      const ext = comprovanteEditFile.name.split('.').pop()
      const path = `comprovantes/${editandoPagamento.project_id ?? id}/${editandoPagamento.id}.${ext}`
      const { data: up } = await supabase.storage.from('documents').upload(path, comprovanteEditFile, { upsert: true })
      if (up) {
        const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(path)
        comprovante_url = publicUrl
      }
    }

    const { error } = await supabase.from('pagamentos').update({
      descricao: formEditPagamento.descricao.trim(),
      valor,
      data_pagamento: formEditPagamento.data_pagamento || null,
      forma_recebimento: formEditPagamento.forma_recebimento || null,
      destino: formEditPagamento.destino.trim() || null,
      comprovante_url,
    }).eq('id', editandoPagamento.id)
    setSavingEditPagamento(false)
    if (error) { toast.error('Erro: ' + error.message); return }
    const fmtBRLLog = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
    const anterior = editandoPagamento
    const partes = []
    if (formEditPagamento.descricao.trim() !== (anterior.descricao || '')) partes.push(`descrição: "${anterior.descricao}" → "${formEditPagamento.descricao.trim()}"`)
    if (valor !== Number(anterior.valor)) partes.push(`valor: ${fmtBRLLog(anterior.valor)} → ${fmtBRLLog(valor)}`)
    if ((formEditPagamento.forma_recebimento || '') !== (anterior.forma_recebimento || '')) partes.push(`forma: ${anterior.forma_recebimento || '—'} → ${formEditPagamento.forma_recebimento || '—'}`)
    if (comprovanteEditFile) partes.push('comprovante atualizado')
    await supabase.rpc('insert_activity_log', { p_project_id: id, p_acao: 'pagamento_editado', p_detalhe: `${anterior.descricao} — ${partes.length ? partes.join(' | ') : 'sem alterações detectadas'}` })
    setComprovanteEditFile(null)
    setEditandoPagamento(null)
    setConfirmandoExclusao(false)
    fetchPagamentos()
    toast.success('Pagamento atualizado')
  }

  async function lancarParcelamento() {
    const valorParcela = parseFloat(formParcelamento.valorParcela.replace(',', '.'))
    const numParcelas = parseInt(formParcelamento.numParcelas, 10)
    if (isNaN(valorParcela) || valorParcela <= 0) { toast.error('Valor inválido'); return }
    if (isNaN(numParcelas) || numParcelas < 1 || numParcelas > 60) { toast.error('Número de parcelas inválido (1–60)'); return }
    if (!formParcelamento.primeiroVencimento) { toast.error('Informe a data do 1º vencimento'); return }
    if (!formParcelamento.descricao.trim()) { toast.error('Informe uma descrição base'); return }
    setSavingParcelamento(true)
    const rows = []
    const [ano, mes, dia] = formParcelamento.primeiroVencimento.split('-').map(Number)
    for (let i = 0; i < numParcelas; i++) {
      const d = new Date(ano, mes - 1 + i, dia)
      const yyyy = d.getFullYear()
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      rows.push({
        project_id: id,
        company_id: project.company_id,
        descricao: `${formParcelamento.descricao.trim()} ${i + 1}/${numParcelas}`,
        valor: valorParcela,
        data_vencimento: `${yyyy}-${mm}-${dd}`,
        data_pagamento: null,
        pago: false,
        forma_recebimento: formParcelamento.forma_recebimento || null,
        criado_por: session.user.id,
      })
    }
    const { error } = await supabase.from('pagamentos').insert(rows)
    setSavingParcelamento(false)
    if (error) { toast.error('Erro: ' + error.message); return }
    const fmtBRLLog = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
    const totalParcelas = valorParcela * numParcelas
    await supabase.rpc('insert_activity_log', { p_project_id: id, p_acao: 'pagamento_adicionado', p_detalhe: `Parcelamento "${formParcelamento.descricao.trim()}" — ${numParcelas}x ${fmtBRLLog(valorParcela)} = ${fmtBRLLog(totalParcelas)}${formParcelamento.forma_recebimento ? ` via ${formParcelamento.forma_recebimento}` : ''}` })
    setFormParcelamento({ descricao: '', valorParcela: '', numParcelas: '', primeiroVencimento: '', forma_recebimento: '' })
    setModalParcelamento(false)
    fetchPagamentos()
    toast.success(`${numParcelas} parcela${numParcelas > 1 ? 's' : ''} lançada${numParcelas > 1 ? 's' : ''}`)
  }

  async function excluirPagamento() {
    const pag = editandoPagamento
    const { error } = await supabase.from('pagamentos').delete().eq('id', pag.id)
    if (error) { toast.error('Erro ao excluir: ' + error.message); return }
    const fmtBRLLog = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
    await supabase.rpc('insert_activity_log', { p_project_id: id, p_acao: 'pagamento_excluido', p_detalhe: `${pag.descricao} — ${fmtBRLLog(pag.valor)}${pag.pago ? ' (já pago)' : ''}` })
    setEditandoPagamento(null)
    setComprovanteEditFile(null)
    fetchPagamentos()
    toast.success('Lançamento excluído')
  }

  async function darBaixa() {
    if (!formBaixa.data_pagamento) { toast.error('Informe a data do recebimento'); return }
    setSavingBaixa(true)
    const forma = formBaixa.forma_recebimento || modalBaixa.forma_recebimento || null
    const { error } = await supabase.from('pagamentos').update({
      pago: true,
      data_pagamento: formBaixa.data_pagamento,
      forma_recebimento: forma,
    }).eq('id', modalBaixa.id)
    setSavingBaixa(false)
    if (error) { toast.error('Erro: ' + error.message); return }
    const fmtBRLLog = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
    const [a, m, d] = formBaixa.data_pagamento.split('-')
    await supabase.rpc('insert_activity_log', { p_project_id: id, p_acao: 'pagamento_recebido', p_detalhe: `${modalBaixa.descricao} — ${fmtBRLLog(modalBaixa.valor)} recebido em ${d}/${m}/${a}${forma ? ` via ${forma}` : ''}` })
    setModalBaixa(null)
    fetchPagamentos()
    toast.success('Baixa registrada')
  }


  async function fetchChecklist() {
    const etapa = selectedEtapa ?? project?.etapa_atual
    if (!etapa) return
    const { data } = await supabase
      .from('checklist_items')
      .select('*')
      .eq('project_id', id)
      .eq('etapa', etapa)
      .order('ordem')
    setChecklistItems(data || [])
  }

  useEffect(() => {
    fetchProject().then((p) => {
      if (p) { loadStageChecklist(p.etapa_atual); syncValorContrato(p) }
      setLoading(false)
    })
    loadAllStageStats()
    fetchPagamentos()
    supabase.from('users').select('id, nome').eq('ativo', true).order('nome').then(({ data }) => setUsuarios(data || []))
    if (isSuperAdmin) {
      supabase.from('companies').select('id, nome').eq('ativo', true).order('nome').then(({ data }) => setCompanies(data || []))
    }
  }, [id])

  useEffect(() => {
    if (!project?.etapa_atual) return
    const producaoKeys = ['fabricacao', 'pronto_entrega', 'instalacao']
    const posvendaKeys = ['pos_obra', 'encerrado']
    setGruposAbertos({
      producao: producaoKeys.includes(project.etapa_atual),
      posvenda: posvendaKeys.includes(project.etapa_atual),
    })
  }, [project?.id])

  async function handleDelete() {
    setDeleting(true)
    try {
      const { data: { session: s } } = await supabase.auth.getSession()
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-project`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${s?.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ project_id: id }),
      })
      let result = {}
      try { result = await res.json() } catch (_) { /* resposta sem body */ }
      if (!res.ok) {
        toast.error('Erro ao excluir: ' + (result.error || res.statusText || `HTTP ${res.status}`))
        setDeleting(false)
        return
      }
      toast.success('Projeto excluído.')
      navigate('/')
    } catch (err) {
      toast.error('Erro de conexão ao excluir projeto.')
      console.error('handleDelete error:', err)
      setDeleting(false)
    }
  }

  function handleAdvanceClick() {
    const pending = checklistItems.filter((i) => !i.concluido).length
    if (pending > 0) {
      setAdvanceModal(true)
    } else {
      handleAdvance()
    }
  }

  async function handleAdvance() {
    setAdvanceModal(false)
    setAdvancing(true)
    const currentIdx = ETAPA_INDEX[project.etapa_atual]
    if (currentIdx >= ETAPAS.length - 1) {
      toast('Projeto já está na última etapa.')
      setAdvancing(false)
      return
    }

    const nextEtapa = ETAPAS[currentIdx + 1].key
    const now = new Date().toISOString()

    // Concluir etapa atual em project_stages
    const { data: stages } = await supabase
      .from('project_stages')
      .select('id')
      .eq('project_id', id)
      .eq('etapa', project.etapa_atual)
      .is('concluida_em', null)
    if (stages?.length) {
      await supabase
        .from('project_stages')
        .update({ concluida_em: now, concluida_por: session.user.id })
        .eq('id', stages[0].id)
    }

    // Atualizar etapa do projeto
    const { error: updateErr } = await supabase
      .from('projects')
      .update({ etapa_atual: nextEtapa, atualizado_em: now })
      .eq('id', id)

    if (updateErr) {
      toast.error('Erro ao avançar etapa: ' + updateErr.message)
      setAdvancing(false)
      return
    }

    // Iniciar nova etapa em project_stages
    await supabase.from('project_stages').insert({ project_id: id, etapa: nextEtapa })

    // Popular checklist da nova etapa (ignorar duplicatas)
    const { data: templates } = await supabase
      .from('checklist_templates')
      .select('*')
      .eq('etapa', nextEtapa)
      .order('ordem')

    if (templates?.length) {
      // Buscar itens já existentes para evitar duplicatas
      const { data: existing } = await supabase
        .from('checklist_items')
        .select('descricao')
        .eq('project_id', id)
        .eq('etapa', nextEtapa)

      const existingDescs = new Set((existing || []).map((i) => i.descricao))
      const toInsert = templates
        .filter((t) => !existingDescs.has(t.descricao))
        .map((t) => ({
          project_id: id,
          etapa: nextEtapa,
          descricao: t.descricao,
          requer_documento: t.requer_documento ?? false,
          ordem: t.ordem,
        }))

      if (toInsert.length) {
        await supabase.from('checklist_items').insert(toInsert)
      }
    }

    // Log
    await supabase.rpc('insert_activity_log', { p_project_id: id, p_acao: 'etapa_avancada', p_detalhe: `Etapa avançada de "${ETAPAS[currentIdx].label}" para "${ETAPAS[currentIdx + 1].label}"` })

    toast.success(`Avançado para: ${ETAPAS[currentIdx + 1].label}`)
    // Forçar reload completo para garantir que todos os estados atualizem
    navigate(0)
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (!project) return <div className="text-center py-20 text-gray-400">Projeto não encontrado.</div>

  const currentIdx = ETAPA_INDEX[project.etapa_atual]
  const isLast = currentIdx >= ETAPAS.length - 1
  const viewingCurrentEtapa = (selectedEtapa ?? project.etapa_atual) === project.etapa_atual
  const allDone = checklistItems.length > 0 && checklistItems.every((i) => i.concluido)

  const fmtBRL = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  const totalRecebido = pagamentos.filter((p) => p.pago).reduce((s, p) => s + Number(p.valor), 0)
  const totalPendente = pagamentos.filter((p) => !p.pago).reduce((s, p) => s + Number(p.valor), 0)
  const saldo = (project.valor_contrato ?? 0) - totalRecebido
  const temContrato = project.valor_contrato != null

  return (
    <div>
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-6 transition-colors"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        Voltar
      </button>

      {/* Header do projeto */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              {project.numero_orcamento && (
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                  ORC: {project.numero_orcamento}
                </span>
              )}
              {project.numero_pedido && (
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded">
                  PED: {project.numero_pedido}
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">{project.titulo}</h1>
            <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5 font-medium">{project.cliente}</p>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {project.cliente_cpf_cnpj && (
                <span className="text-xs text-gray-500 font-mono">{project.cliente_cpf_cnpj}</span>
              )}
              {project.cliente_fone && (
                <a href={`https://wa.me/55${project.cliente_fone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"
                  className="text-xs text-green-600 hover:underline">
                  📱 {project.cliente_fone}
                </a>
              )}
              {project.cliente_email && (
                <a href={`mailto:${project.cliente_email}`}
                  className="text-xs text-blue-600 hover:underline">
                  ✉ {project.cliente_email}
                </a>
              )}
              {project.drive_pasta_url && (
                <a href={project.drive_pasta_url} target="_blank" rel="noreferrer"
                  className="text-xs text-gray-600 hover:text-blue-600 hover:underline font-medium">
                  📁 Pasta Drive
                </a>
              )}
            </div>
            <div className="flex items-center gap-3 mt-2">
              <EtapaBadge etapa={project.etapa_atual} />
              <span className="text-xs text-gray-400 dark:text-gray-500">Responsável: {usuarios.find((u) => u.id === project.criado_por)?.nome ?? project.users?.nome ?? '—'}</span>
            </div>
            {project.observacoes && (
              <div className="mt-3 flex items-start gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/50 rounded-lg px-3 py-2">
                <span className="text-amber-500 mt-0.5 flex-shrink-0">📝</span>
                <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">{project.observacoes}</p>
              </div>
            )}
          </div>

          {/* Resumo financeiro */}
          {temContrato && !isOperacional && (
            <div className="flex flex-col justify-center gap-1.5 px-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50 min-w-[150px] self-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">A receber</p>
              <p className={`text-2xl font-extrabold leading-none ${saldo > 0.005 ? 'text-amber-500 dark:text-amber-400' : 'text-green-500 dark:text-green-400'}`}>
                {saldo > 0.005 ? fmtBRL(saldo) : 'Quitado ✓'}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                {fmtBRL(Number(project.valor_contrato))} total
              </p>
            </div>
          )}

          <div className="flex flex-col items-end gap-3 flex-shrink-0">
            {/* Círculo de progresso */}
            {(() => {
              const stageIdx = ETAPA_INDEX[project.etapa_atual] ?? 0
              const curStats = stageStats[project.etapa_atual]
              const partial = curStats?.total > 0 ? curStats.done / curStats.total : 0
              const pct = Math.min(100, Math.round(((stageIdx + partial) / ETAPAS.length) * 100))
              const color = pct === 100 ? '#22c55e' : pct >= 60 ? '#3b82f6' : pct >= 30 ? '#f59e0b' : '#94a3b8'
              const r = 30, circ = 2 * Math.PI * r
              const dash = (pct / 100) * circ
              return (
                <div className="flex flex-col items-center gap-1">
                  <div className="relative w-20 h-20">
                    <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
                      <circle cx="36" cy="36" r={r} fill="none" stroke="#f3f4f6" strokeWidth="8" />
                      <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="8"
                        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                        style={{ transition: 'stroke-dasharray 0.7s ease' }} />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-none">{pct}%</span>
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">Progresso</span>
                </div>
              )
            })()}
            <div className="flex items-center gap-2">
              {(canEditComercial || canDelete) && (
                <div className="relative">
                  <button
                    onClick={() => setActionMenu((v) => !v)}
                    className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                    title="Mais ações"
                  >
                    <EllipsisVerticalIcon className="w-5 h-5" />
                  </button>
                  {actionMenu && (
                    <>
                      {/* backdrop para fechar ao clicar fora */}
                      <div className="fixed inset-0 z-10" onClick={() => setActionMenu(false)} />
                      <div className="absolute right-0 top-full mt-1 z-20 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg py-1 min-w-[140px]">
                        {canEditComercial && (
                          <button
                            onClick={() => { setActionMenu(false); setEditModal(true) }}
                            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                          >
                            <PencilSquareIcon className="w-4 h-4" />
                            Editar
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => { setActionMenu(false); setDeleteModal(true) }}
                            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                          >
                            <TrashIcon className="w-4 h-4" />
                            Excluir
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
              {!isLast && (
                <button
                  onClick={handleAdvanceClick}
                  disabled={advancing}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {advancing ? 'Avançando...' : 'Avançar etapa →'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Seletor de etapas clicável */}
        {(() => {
          const PRODUCAO_KEYS = ['fabricacao', 'pronto_entrega', 'instalacao']
          const POSVENDA_KEYS = ['pos_obra', 'encerrado']
          const ETAPAS_OCULTAS_OPERACIONAL = ['pedido', 'contrato']
          const ETAPAS_SIMPLES = ETAPAS.filter((e) =>
            !PRODUCAO_KEYS.includes(e.key) &&
            !POSVENDA_KEYS.includes(e.key) &&
            !(isOperacional && ETAPAS_OCULTAS_OPERACIONAL.includes(e.key))
          )

          function etapaBtn(etapa) {
            const stats = stageStats[etapa.key]
            const isFullyDone = stats && stats.total > 0 && stats.done === stats.total
            const isPartial = stats && stats.done > 0 && stats.done < stats.total
            const active = etapa.key === project.etapa_atual
            const selected = etapa.key === selectedEtapa
            let cls = ''
            if (selected) {
              if (isFullyDone) cls = 'bg-green-600 text-white border-green-600'
              else if (isPartial) cls = 'bg-amber-500 text-white border-amber-500'
              else if (active) cls = 'bg-blue-600 text-white border-blue-600'
              else cls = 'bg-gray-700 text-white border-gray-700'
            } else {
              if (isFullyDone) cls = 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30'
              else if (isPartial) cls = 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/30'
              else if (active) cls = 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30'
              else cls = 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
            }
            const prefix = !selected && isFullyDone ? '✓ ' : !selected && isPartial ? '◐ ' : ''
            return (
              <button key={etapa.key} onClick={() => { setTab('etapas'); loadStageChecklist(etapa.key) }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${cls}`}>
                {prefix}{etapa.label}
              </button>
            )
          }

          function grupoBtn(nome, chave, keys) {
            const etapasGrupo = ETAPAS.filter((e) => keys.includes(e.key))
            const hasActive = keys.includes(project.etapa_atual)
            const hasSelected = keys.includes(selectedEtapa)
            const allDoneGrupo = etapasGrupo.every((e) => { const s = stageStats[e.key]; return s && s.total > 0 && s.done === s.total })
            const anyDoneGrupo = etapasGrupo.some((e) => { const s = stageStats[e.key]; return s && s.done > 0 })
            const aberto = gruposAbertos[chave]
            let cls = ''
            if (hasSelected && aberto) cls = 'bg-blue-600 text-white border-blue-600'
            else if (allDoneGrupo) cls = 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800'
            else if (anyDoneGrupo || hasActive) cls = 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
            else cls = 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
            const prefix = !aberto && allDoneGrupo ? '✓ ' : !aberto && anyDoneGrupo ? '◐ ' : ''
            return (
              <div key={chave} className="flex items-center gap-1">
                <button onClick={() => setGruposAbertos((g) => ({ ...g, [chave]: !g[chave] }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${cls}`}>
                  {prefix}{nome} {aberto ? '▲' : '▼'}
                </button>
                {aberto && (
                  <div className="flex items-center gap-1 pl-1 border-l border-gray-200 dark:border-gray-700 ml-0.5">
                    {etapasGrupo.map(etapaBtn)}
                  </div>
                )}
              </div>
            )
          }

          return (
            <div className="mt-5 overflow-x-auto">
              <div className="flex gap-1.5 min-w-max pb-1 items-center">
                {ETAPAS_SIMPLES.map(etapaBtn)}
                {grupoBtn('Produção', 'producao', PRODUCAO_KEYS)}
                {grupoBtn('Finalização obra', 'posvenda', POSVENDA_KEYS)}
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">
                Etapa atual: <strong>{ETAPAS[currentIdx]?.label}</strong> — toque em qualquer etapa para ver ou preencher
              </p>
            </div>
          )
        })()}
      </div>

      {/* Card financeiro */}
      {!isOperacional && (() => {
        return (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 mb-6">
            {/* Cabeçalho colapsável */}
            <button
              type="button"
              onClick={() => setFinanceiroAberto((v) => { const n = !v; try { localStorage.setItem('financeiro_aberto', String(n)) } catch {} return n })}
              className="w-full flex items-center justify-between px-5 py-4 text-left"
            >
              <div className="flex items-center gap-2">
                <BanknotesIcon className="w-4 h-4 text-green-500" />
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Financeiro</span>
                {!financeiroAberto && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                    {fmtBRL(totalRecebido)} recebido
                    {saldo > 0 ? ` · ${fmtBRL(saldo)} pendente` : ' · quitado'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {canEditFinanceiro && financeiroAberto && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setModalParcelamento(true) }}
                      className="flex items-center gap-1 text-xs text-purple-600 dark:text-purple-400 hover:underline"
                    >
                      <TableCellsIcon className="w-3.5 h-3.5" />
                      Parcelamento
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setModalPagamento(true) }}
                      className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      Lançamento
                    </button>
                  </div>
                )}
                {financeiroAberto
                  ? <ChevronUpIcon className="w-4 h-4 text-gray-400" />
                  : <ChevronDownIcon className="w-4 h-4 text-gray-400" />
                }
              </div>
            </button>

            {financeiroAberto && <div className="px-5 pb-5 border-t border-gray-100 dark:border-gray-800 pt-4">

            {/* Valor do contrato */}
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs text-gray-500 dark:text-gray-400 w-32 flex-shrink-0">Valor do contrato</span>
              {editandoValor ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={valorInput}
                    onChange={(e) => setValorInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') salvarValorContrato(); if (e.key === 'Escape') setEditandoValor(false) }}
                    placeholder="0,00"
                    autoFocus
                    className="w-32 px-2 py-1 text-sm border border-blue-400 rounded-lg dark:bg-gray-800 dark:text-gray-100 focus:outline-none"
                  />
                  <button onClick={salvarValorContrato} className="text-xs text-blue-600 font-medium hover:underline">Salvar</button>
                  <button onClick={() => setEditandoValor(false)} className="text-xs text-gray-400 hover:underline">Cancelar</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {project.valor_contrato != null ? fmtBRL(Number(project.valor_contrato)) : <span className="text-gray-400 font-normal">Não informado</span>}
                  </span>
                  {canEditFinanceiro && (
                    <button onClick={() => { setValorInput(project.valor_contrato != null ? String(project.valor_contrato).replace('.', ',') : ''); setEditandoValor(true) }}
                      className="text-gray-400 hover:text-blue-500 transition-colors">
                      <PencilSquareIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {/* Alerta de divergência com o contrato assinado */}
            {valorChecklist != null && project.valor_contrato != null &&
              Math.abs(valorChecklist - Number(project.valor_contrato)) > 0.01 && (
              <div className="mb-3 ml-[8.5rem] flex items-center gap-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 px-3 py-1.5">
                <span className="text-amber-600 dark:text-amber-400 text-xs font-medium">
                  Divergência: contrato assinado registra {fmtBRL(valorChecklist)}
                </span>
                {canEditFinanceiro && (
                  <button onClick={sincronizarComChecklist}
                    className="text-xs text-amber-700 dark:text-amber-300 font-semibold underline hover:no-underline flex-shrink-0">
                    Sincronizar
                  </button>
                )}
              </div>
            )}
            {!editandoValor && <div className="mb-3" />}

            {/* Lista de pagamentos */}
            {pagamentos.length > 0 && (
              <div className="space-y-1.5 mb-3">
                {pagamentos.map((pag) => {
                  const isPago = pag.pago
                  const dataLabel = isPago
                    ? pag.data_pagamento ? new Date(pag.data_pagamento + 'T12:00:00').toLocaleDateString('pt-BR') : null
                    : pag.data_vencimento ? 'vence ' + new Date(pag.data_vencimento + 'T12:00:00').toLocaleDateString('pt-BR') : null
                  return (
                    <div key={pag.id} className={`py-2 px-3 rounded-lg border ${isPago ? 'bg-green-50 dark:bg-green-900/10 border-green-100 dark:border-green-800/30' : 'bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/30'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {isPago
                            ? <CheckCircleIcon className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                            : <ClockIcon className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                          }
                          <span className="text-xs text-gray-700 dark:text-gray-300 truncate">{pag.descricao}</span>
                          {dataLabel && (
                            <span className="text-[11px] text-gray-400 flex-shrink-0">{dataLabel}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs font-semibold ${isPago ? 'text-green-700 dark:text-green-400' : 'text-amber-700 dark:text-amber-400'}`}>{fmtBRL(Number(pag.valor))}</span>
                          {canEditFinanceiro && !isPago && (
                            <button
                              onClick={() => { setModalBaixa(pag); setFormBaixa({ data_pagamento: new Date().toISOString().split('T')[0], forma_recebimento: pag.forma_recebimento || '' }) }}
                              title="Dar baixa"
                              className="px-1.5 py-0.5 text-[11px] font-medium rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800/40 transition-colors whitespace-nowrap"
                            >
                              Dar baixa
                            </button>
                          )}
                          {canEditFinanceiro && (
                            <button onClick={() => abrirEditarPagamento(pag)} title="Editar lançamento"
                              className="p-0.5 text-gray-400 hover:text-blue-500 transition-colors">
                              <PencilSquareIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      {(pag.forma_recebimento || pag.destino || pag.comprovante_url) && (
                        <div className="flex flex-wrap gap-3 mt-1 ml-5">
                          {pag.forma_recebimento && (
                            <span className="text-[11px] text-gray-400 capitalize">{pag.forma_recebimento.replace(/_/g, ' ')}</span>
                          )}
                          {pag.forma_recebimento && pag.destino && <span className="text-[11px] text-gray-300 dark:text-gray-600">·</span>}
                          {pag.destino && (
                            <span className="text-[11px] text-gray-400">{pag.destino}</span>
                          )}
                          {pag.comprovante_url && (
                            <>
                              {(pag.forma_recebimento || pag.destino) && <span className="text-[11px] text-gray-300 dark:text-gray-600">·</span>}
                              <a href={pag.comprovante_url} target="_blank" rel="noopener noreferrer"
                                className="text-[11px] text-blue-500 hover:underline flex items-center gap-0.5">
                                <PaperClipIcon className="w-3 h-3" />
                                comprovante
                              </a>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Totais */}
            {(project.valor_contrato != null || pagamentos.length > 0) && (
              <div className="border-t border-gray-100 dark:border-gray-700 pt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="text-center">
                  <p className="text-[11px] text-gray-400 mb-0.5">Recebido</p>
                  <p className="text-sm font-bold text-green-600 dark:text-green-400">{fmtBRL(totalRecebido)}</p>
                </div>
                <div className="text-center">
                  <p className="text-[11px] text-gray-400 mb-0.5">Lançado pendente</p>
                  <p className="text-sm font-bold text-amber-600 dark:text-amber-400">{fmtBRL(totalPendente)}</p>
                </div>
                {project.valor_contrato != null && (
                  <>
                    <div className="text-center">
                      <p className="text-[11px] text-gray-400 mb-0.5">A receber</p>
                      <p className={`text-sm font-bold ${saldo > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-green-600 dark:text-green-400'}`}>{fmtBRL(Math.max(0, saldo))}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[11px] text-gray-400 mb-0.5">Total contrato</p>
                      <p className="text-sm font-bold text-gray-700 dark:text-gray-300">{fmtBRL(Number(project.valor_contrato))}</p>
                    </div>
                  </>
                )}
              </div>
            )}

            {pagamentos.length === 0 && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Nenhum pagamento registrado ainda.</p>
            )}
            </div>}
          </div>
        )
      })()}

      {/* Modal adicionar pagamento */}
      {modalPagamento && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">Registrar pagamento</h2>
              <button onClick={() => setModalPagamento(false)}><XMarkIcon className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Descrição</label>
                <input
                  type="text"
                  value={formPagamento.descricao}
                  onChange={(e) => setFormPagamento((f) => ({ ...f, descricao: e.target.value }))}
                  placeholder="Ex: Sinal, Parcela 1, Quitação..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Valor (R$)</label>
                <input
                  type="text"
                  value={formPagamento.valor}
                  onChange={(e) => setFormPagamento((f) => ({ ...f, valor: e.target.value }))}
                  placeholder="0,00"
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Data do pagamento</label>
                <input
                  type="date"
                  value={formPagamento.data_pagamento}
                  onChange={(e) => setFormPagamento((f) => ({ ...f, data_pagamento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Forma de recebimento</label>
                <select
                  value={formPagamento.forma_recebimento}
                  onChange={(e) => setFormPagamento((f) => ({ ...f, forma_recebimento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione...</option>
                  <option value="dinheiro">Dinheiro</option>
                  <option value="pix">PIX</option>
                  <option value="transferencia">Transferência bancária</option>
                  <option value="cheque">Cheque</option>
                  <option value="boleto">Boleto</option>
                  <option value="cartao_credito">Cartão de crédito</option>
                  <option value="cartao_debito">Cartão de débito</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Destino / utilização do valor</label>
                <input
                  type="text"
                  value={formPagamento.destino}
                  onChange={(e) => setFormPagamento((f) => ({ ...f, destino: e.target.value }))}
                  placeholder="Ex: Caixa, Fornecedor, Materiais..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Comprovante <span className="text-gray-400 font-normal">(opcional)</span></label>
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 cursor-pointer hover:border-blue-400 transition-colors">
                  <PaperClipIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-sm text-gray-500 dark:text-gray-400 truncate">
                    {comprovanteFile ? comprovanteFile.name : 'Anexar arquivo...'}
                  </span>
                  <input type="file" accept="image/*,.pdf" className="hidden"
                    onChange={(e) => setComprovanteFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => { setModalPagamento(false); setComprovanteFile(null) }}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                Cancelar
              </button>
              <button onClick={adicionarPagamento} disabled={savingPagamento}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition">
                {savingPagamento ? 'Salvando...' : 'Registrar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal editar pagamento */}
      {editandoPagamento && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">Editar lançamento</h2>
              <button onClick={() => { setEditandoPagamento(null); setConfirmandoExclusao(false) }}><XMarkIcon className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Descrição</label>
                <input type="text" value={formEditPagamento.descricao}
                  onChange={(e) => setFormEditPagamento((f) => ({ ...f, descricao: e.target.value }))}
                  placeholder="Ex: Sinal, Parcela 1, Quitação..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Valor (R$)</label>
                <input type="text" value={formEditPagamento.valor}
                  onChange={(e) => setFormEditPagamento((f) => ({ ...f, valor: e.target.value }))}
                  placeholder="0,00"
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Data do pagamento</label>
                <input type="date" value={formEditPagamento.data_pagamento}
                  onChange={(e) => setFormEditPagamento((f) => ({ ...f, data_pagamento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Forma de recebimento</label>
                <select value={formEditPagamento.forma_recebimento}
                  onChange={(e) => setFormEditPagamento((f) => ({ ...f, forma_recebimento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Selecione...</option>
                  <option value="dinheiro">Dinheiro</option>
                  <option value="pix">PIX</option>
                  <option value="transferencia">Transferência bancária</option>
                  <option value="cheque">Cheque</option>
                  <option value="boleto">Boleto</option>
                  <option value="cartao_credito">Cartão de crédito</option>
                  <option value="cartao_debito">Cartão de débito</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Destino / utilização do valor</label>
                <input type="text" value={formEditPagamento.destino}
                  onChange={(e) => setFormEditPagamento((f) => ({ ...f, destino: e.target.value }))}
                  placeholder="Ex: Caixa, Fornecedor, Materiais..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Comprovante <span className="text-gray-400 font-normal">(opcional)</span></label>
                {editandoPagamento?.comprovante_url && !comprovanteEditFile && (
                  <a href={editandoPagamento.comprovante_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-blue-500 hover:underline mb-1.5">
                    <PaperClipIcon className="w-3.5 h-3.5" />
                    Ver comprovante atual
                  </a>
                )}
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 cursor-pointer hover:border-blue-400 transition-colors">
                  <PaperClipIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-sm text-gray-500 dark:text-gray-400 truncate">
                    {comprovanteEditFile ? comprovanteEditFile.name : 'Substituir / anexar arquivo...'}
                  </span>
                  <input type="file" accept="image/*,.pdf" className="hidden"
                    onChange={(e) => setComprovanteEditFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
            </div>
            {confirmandoExclusao ? (
              <div className="mt-6 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <p className="text-xs text-red-700 dark:text-red-300 mb-3 font-medium">Confirmar exclusão deste lançamento?</p>
                <div className="flex gap-2">
                  <button onClick={() => setConfirmandoExclusao(false)}
                    className="flex-1 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                    Não
                  </button>
                  <button onClick={excluirPagamento}
                    className="flex-1 py-2 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 transition">
                    Sim, excluir
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2 mt-6">
                <div className="flex gap-3">
                  <button onClick={() => { setEditandoPagamento(null); setComprovanteEditFile(null); setConfirmandoExclusao(false) }}
                    className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                    Cancelar
                  </button>
                  <button onClick={salvarEditPagamento} disabled={savingEditPagamento}
                    className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition">
                    {savingEditPagamento ? 'Salvando...' : 'Salvar'}
                  </button>
                </div>
                <button onClick={() => setConfirmandoExclusao(true)}
                  className="w-full py-2 text-xs font-medium text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition">
                  Excluir lançamento
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal parcelamento */}
      {modalParcelamento && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">Lançar parcelamento</h2>
              <button onClick={() => setModalParcelamento(false)}><XMarkIcon className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Descrição base</label>
                <input type="text" value={formParcelamento.descricao}
                  onChange={(e) => setFormParcelamento((f) => ({ ...f, descricao: e.target.value }))}
                  placeholder="Ex: Parcela, Boleto, Mensalidade..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Valor por parcela (R$)</label>
                  <input type="text" value={formParcelamento.valorParcela}
                    onChange={(e) => setFormParcelamento((f) => ({ ...f, valorParcela: e.target.value }))}
                    placeholder="0,00"
                    className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nº de parcelas</label>
                  <input type="number" min="1" max="60" value={formParcelamento.numParcelas}
                    onChange={(e) => setFormParcelamento((f) => ({ ...f, numParcelas: e.target.value }))}
                    placeholder="10"
                    className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
              </div>
              {formParcelamento.valorParcela && formParcelamento.numParcelas && (
                <p className="text-xs text-gray-500 dark:text-gray-400 -mt-1">
                  Total: {fmtBRL(parseFloat(formParcelamento.valorParcela.replace(',', '.') || 0) * parseInt(formParcelamento.numParcelas || 0))}
                </p>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">1º vencimento</label>
                <input type="date" value={formParcelamento.primeiroVencimento}
                  onChange={(e) => setFormParcelamento((f) => ({ ...f, primeiroVencimento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Forma de recebimento <span className="font-normal text-gray-400">(opcional)</span></label>
                <select value={formParcelamento.forma_recebimento}
                  onChange={(e) => setFormParcelamento((f) => ({ ...f, forma_recebimento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500">
                  <option value="">Selecione...</option>
                  <option value="dinheiro">Dinheiro</option>
                  <option value="pix">PIX</option>
                  <option value="transferencia">Transferência bancária</option>
                  <option value="cheque">Cheque</option>
                  <option value="boleto">Boleto</option>
                  <option value="cartao_credito">Cartão de crédito</option>
                  <option value="cartao_debito">Cartão de débito</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalParcelamento(false)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                Cancelar
              </button>
              <button onClick={lancarParcelamento} disabled={savingParcelamento}
                className="flex-1 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-60 transition">
                {savingParcelamento ? 'Lançando...' : 'Lançar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal dar baixa */}
      {modalBaixa && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">Dar baixa</h2>
              <button onClick={() => setModalBaixa(null)}><XMarkIcon className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 truncate">{modalBaixa.descricao} — {fmtBRL(Number(modalBaixa.valor))}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Data do recebimento</label>
                <input type="date" value={formBaixa.data_pagamento}
                  onChange={(e) => setFormBaixa((f) => ({ ...f, data_pagamento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Forma de recebimento</label>
                <select value={formBaixa.forma_recebimento}
                  onChange={(e) => setFormBaixa((f) => ({ ...f, forma_recebimento: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500">
                  <option value="">Selecione...</option>
                  <option value="dinheiro">Dinheiro</option>
                  <option value="pix">PIX</option>
                  <option value="transferencia">Transferência bancária</option>
                  <option value="cheque">Cheque</option>
                  <option value="boleto">Boleto</option>
                  <option value="cartao_credito">Cartão de crédito</option>
                  <option value="cartao_debito">Cartão de débito</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalBaixa(null)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                Cancelar
              </button>
              <button onClick={darBaixa} disabled={savingBaixa}
                className="flex-1 py-2.5 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition">
                {savingBaixa ? 'Salvando...' : 'Confirmar recebimento'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex gap-1 overflow-x-auto">
          {TABS.filter((t) => !isOperacional || t.key === 'etapas').map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                tab === t.key
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'etapas' && (
        <ChecklistTab
          projectId={id}
          etapa={selectedEtapa ?? project.etapa_atual}
          items={checklistItems}
          onUpdate={() => { fetchChecklist(); loadAllStageStats() }}
          project={project}
          isCurrentEtapa={(selectedEtapa ?? project.etapa_atual) === project.etapa_atual}
          canEdit={canEditComercial || canEditCompras}
        />
      )}
      {tab === 'relatorio' && <RelatorioTab projectId={id} project={project} />}
      {tab === 'log' && <LogTab projectId={id} />}

      {editModal && (
        <ModalEditarProjeto
          project={project}
          usuarios={usuarios}
          session={session}
          isSuperAdmin={isSuperAdmin}
          companies={companies}
          onClose={() => setEditModal(false)}
          onSaved={fetchProject}
        />
      )}
      {deleteModal && (
        <ModalConfirmarExclusao
          project={project}
          loading={deleting}
          onClose={() => setDeleteModal(false)}
          onConfirm={handleDelete}
        />
      )}
      {advanceModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-sm p-6">
            <h2 className="text-base font-bold text-gray-900 dark:text-gray-100 mb-2">Avançar etapa</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-5">
              Há {checklistItems.filter((i) => !i.concluido).length} item(ns) pendente(s) no checklist.
              Deseja avançar mesmo assim?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setAdvanceModal(false)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleAdvance}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
              >
                Avançar mesmo assim
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
