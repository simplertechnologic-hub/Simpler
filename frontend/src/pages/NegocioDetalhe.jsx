import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ArrowLeft, Phone, Mail, Clock, Plus, FileText, Calendar, MessageCircle, PhoneCall, Send, CheckCircle, XCircle, Lock, Trash2, Pencil, Upload, Download } from 'lucide-react';
import { leadsAPI, activitiesAPI, salesAPI, usersAPI, documentsAPI, tasksAPI } from '@/services/api';
import { formatBRL } from '@/lib/format';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

const STAGES = ['novo-lead', 'atendimento', 'visita', 'proposta', 'fechado', 'perdido'];
const STAGE_LABELS = { 'novo-lead': 'Lead Novo', 'atendimento': 'Em Atendimento', 'visita': 'Visita', 'proposta': 'Proposta', 'fechado': 'Fechado', 'perdido': 'Perdido' };
const STAGE_COLORS = { 'novo-lead': 'bg-blue-500', 'atendimento': 'bg-amber-500', 'visita': 'bg-orange-500', 'proposta': 'bg-purple-500', 'fechado': 'bg-emerald-500', 'perdido': 'bg-red-500' };
const ORIGIN_NEGOCIO_LABELS = { campanha: 'Campanha de Anúncio', carteira: 'Carteira Corretor', whatsapp: 'WhatsApp', site: 'Site', indicacao: 'Indicação', portal: 'Portal' };

// CPF mask (000.000.000-00, max 11 digits)
const maskCPF = (v = '') => {
  const d = (v || '').replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
};

const actIcons = { call: PhoneCall, whatsapp: MessageCircle, visit: Calendar, note: FileText, proposal: Send, closing: CheckCircle };

const NegocioDetalhe = ({ user, onLogout }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [actType, setActType] = useState('note');
  const [proposalOpen, setProposalOpen] = useState(false);
  const [closingOpen, setClosingOpen] = useState(false);
  const [lossOpen, setLossOpen] = useState(false);
  const [lossReason, setLossReason] = useState('');
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [brokers, setBrokers] = useState([]);
  const [visitDateOpen, setVisitDateOpen] = useState(false);
  const [visitDateInput, setVisitDateInput] = useState('');
  const [editSidebar, setEditSidebar] = useState(false);
  const [sidebarDraft, setSidebarDraft] = useState({});
  const [documents, setDocuments] = useState([]);
  const [proposal, setProposal] = useState({ date: '', payment_date: '', entry_value: '', type: 'financiado' });
  const [closing, setClosing] = useState({ property_name: '', signature_date: '', vgv: '', commission_rate: '', commission_receive_date: '', region: 'Zona Sul', developer: '' });

  const reload = async () => {
    try {
      const [lr, ar, dr] = await Promise.all([
        leadsAPI.get(id),
        activitiesAPI.getByLead(id),
        documentsAPI.list(id).catch(() => ({ data: [] })),
      ]);
      setLead(lr.data);
      setActivities(ar.data);
      setDocuments(dr.data || []);
      // Init inline edit draft
      setSidebarDraft({
        name: lr.data.name || '',
        phone: lr.data.phone || '',
        email: lr.data.email || '',
        cpf_cnpj: lr.data.cpf_cnpj || '',
        origin: lr.data.origin || '',
        property_interest: lr.data.property_interest || '',
        observations: lr.data.observations || '',
      });
      if (lr.data?.proposal_data) setProposal(prev => ({ ...prev, ...lr.data.proposal_data }));
      if (lr.data?.closing_data) setClosing(prev => ({ ...prev, ...lr.data.closing_data }));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { reload(); }, [id]);

  // Scroll to observations when URL has #observacoes
  useEffect(() => {
    if (lead && window.location.hash === '#observacoes') {
      setTimeout(() => {
        const el = document.getElementById('observacoes');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    }
  }, [lead]);

  // Load brokers (only for dono/gerente, for owner change dropdown)
  useEffect(() => {
    if (user?.role === 'dono' || user?.role === 'gerente') {
      usersAPI.getAll().then(r => setBrokers(r.data.filter(u => u.status === 'ativo'))).catch(() => {});
    }
  }, [user]);

  const handleChangeOwner = async () => {
    if (!newOwnerId) { toast.error('Selecione um corretor'); return; }
    try {
      await leadsAPI.changeOwner(id, newOwnerId);
      setOwnerOpen(false);
      setNewOwnerId('');
      toast.success('Proprietário alterado!');
      reload();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Erro ao trocar proprietário');
    }
  };

  const addActivity = async () => {
    if (!newNote.trim()) return;
    try {
      await activitiesAPI.create({ lead_id: id, activity_type: actType, description: newNote });
      setNewNote('');
      toast.success('Atividade registrada!');
      reload();
    } catch (e) { toast.error('Erro'); }
  };

  // GAMIFICATION: WhatsApp contact
  const handleWhatsAppContact = async () => {
    try {
      const updates = { whatsapp_contacted: true };
      // Only advance status forward; don't force backward
      if (lead.status === 'novo-lead') updates.status = 'atendimento';
      await leadsAPI.update(id, updates);
      await activitiesAPI.create({ lead_id: id, activity_type: 'whatsapp', description: 'Contato via WhatsApp realizado (validação da etapa Em Atendimento)' });
      toast.success('WhatsApp registrado! Etapa "Em Atendimento" validada!');
      reload();
    } catch (e) { toast.error('Erro'); }
  };

  // GAMIFICATION: Schedule visit (with date picker)
  const handleScheduleVisit = async (chosenDate) => {
    try {
      const dt = chosenDate || new Date().toISOString();
      const updates = { visit_scheduled: true, visit_date: dt };
      if (STAGES.indexOf(lead.status) < STAGES.indexOf('visita')) updates.status = 'visita';
      await leadsAPI.update(id, updates);
      await activitiesAPI.create({ lead_id: id, activity_type: 'visit', description: `Visita agendada para ${new Date(dt).toLocaleDateString('pt-BR')}` });
      // Pipeline <-> Agenda integration: upsert visit task + notify managers
      try {
        await tasksAPI.scheduleVisit(id, {
          start_datetime: dt,
          property_name: lead.property_interest || '',
          description: `Visita agendada a partir do Pipeline`,
          priority: 'alta',
        });
      } catch (_) { /* non-blocking */ }
      toast.success('Visita agendada! Agenda e gestão notificadas.');
      setVisitDateOpen(false);
      setVisitDateInput('');
      reload();
    } catch (e) { toast.error('Erro'); }
  };

  // WhatsApp: auto-open wa.me with +55 prefix
  const handleWhatsAppClick = async () => {
    const digits = (lead.phone || '').replace(/\D/g, '');
    if (!digits) { toast.error('Número de telefone inválido'); return; }
    const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
    window.open(`https://wa.me/${withCountry}`, '_blank', 'noopener');
    try {
      await leadsAPI.update(id, { whatsapp_contacted: true, ...(lead.status === 'novo-lead' ? { status: 'atendimento' } : {}) });
      await activitiesAPI.create({ lead_id: id, activity_type: 'whatsapp', description: 'Contato via WhatsApp realizado (validação da etapa Em Atendimento)' });
      reload();
    } catch (e) { /* silent */ }
  };

  // GAMIFICATION: Submit proposal
  const handleProposal = async () => {
    if (!proposal.date || !proposal.entry_value) { toast.error('Preencha data e valor de entrada'); return; }
    try {
      const updates = { proposal_data: proposal, proposal_validated: true };
      if (STAGES.indexOf(lead.status) < STAGES.indexOf('proposta')) updates.status = 'proposta';
      await leadsAPI.update(id, updates);
      await activitiesAPI.create({ lead_id: id, activity_type: 'proposal', description: `Proposta registrada: R$ ${proposal.entry_value} (${proposal.type}) — etapa validada` });
      setProposalOpen(false);
      toast.success('Proposta registrada! Etapa "Proposta" validada!');
      reload();
    } catch (e) { toast.error('Erro'); }
  };

  // GAMIFICATION: Close deal
  const handleClosing = async () => {
    if (!closing.property_name || !closing.vgv || !closing.commission_rate) { toast.error('Preencha empreendimento, VGV e taxa'); return; }
    try {
      await leadsAPI.update(id, { closing_data: closing, closing_validated: true, status: 'fechado' });
      await salesAPI.create({
        lead_id: id, property_name: closing.property_name, vgv: parseFloat(closing.vgv),
        commission_rate: parseFloat(closing.commission_rate), region: closing.region,
        developer: closing.developer, client_name: lead.name, broker_name: user?.name,
        signature_date: closing.signature_date, commission_receive_date: closing.commission_receive_date,
      });
      await activitiesAPI.create({ lead_id: id, activity_type: 'closing', description: `Venda fechada! VGV: ${formatBRL(parseFloat(closing.vgv))} — etapa validada` });
      setClosingOpen(false);
      toast.success('Venda fechada com sucesso!');
      confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 }, colors: ['#3B82F6', '#10B981', '#F59E0B'] });
      setTimeout(() => confetti({ particleCount: 100, spread: 120, origin: { y: 0.4 } }), 400);
      reload();
    } catch (e) { toast.error('Erro ao fechar'); }
  };

  // Mark as lost
  const handleLost = async () => {
    try {
      await leadsAPI.update(id, { status: 'perdido', loss_reason: lossReason });
      await activitiesAPI.create({ lead_id: id, activity_type: 'note', description: `Lead perdido. Motivo: ${lossReason || 'Não informado'}` });
      setLossOpen(false);
      toast.info('Lead marcado como perdido');
      reload();
    } catch (e) { toast.error('Erro'); }
  };

  // Delete lead entirely (only from 'perdido' stage)
  const handleDeleteLead = async () => {
    if (!window.confirm('Excluir este lead permanentemente? Esta ação é irreversível e removerá histórico, documentos e atividades vinculadas.')) return;
    try {
      await leadsAPI.delete(id);
      toast.success('Lead excluído');
      navigate('/pipeline');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao excluir');
    }
  };

  // Inline edit sidebar
  const saveFieldInline = async (field, value) => {
    try {
      await leadsAPI.update(id, { [field]: value });
      toast.success('Atualizado!');
      reload();
    } catch (e) { toast.error('Erro ao salvar'); }
  };

  if (!lead) return <Layout user={user} onLogout={onLogout}><div className="p-8 text-center text-slate-500">Carregando...</div></Layout>;

  const currentIdx = STAGES.indexOf(lead.status);
  const daysSince = Math.floor((Date.now() - new Date(lead.created_at || Date.now()).getTime()) / 86400000);

  // Derived validation flags (with backward-compat)
  const proposalOk = lead.proposal_validated ?? !!lead.proposal_data;
  const closingOk = lead.closing_validated ?? !!lead.closing_data;

  // Current-stage revalidation check
  const currentStageNeedsRevalidation =
    (lead.status === 'atendimento' && !lead.whatsapp_contacted) ||
    (lead.status === 'visita' && !lead.visit_scheduled) ||
    (lead.status === 'proposta' && !proposalOk) ||
    (lead.status === 'fechado' && !closingOk);

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <Button variant="ghost" size="sm" onClick={() => navigate('/negocios')} className="gap-1.5 text-slate-500 hover:text-slate-900 mb-3" data-testid="back-btn">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Button>

        <div className="flex items-start justify-between gap-3 mb-1 flex-wrap">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="negocio-detail-title">Negócio {lead.name}</h1>
          {lead.status === 'perdido' && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleDeleteLead}
              className="h-8 gap-1.5 text-xs text-red-600 border-red-200 hover:bg-red-50"
              data-testid="delete-lead-btn"
            >
              <Trash2 className="w-3.5 h-3.5" /> Excluir Lead
            </Button>
          )}
        </div>

        {/* Owner & Follow */}
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          {lead.owner_name && (
            <span className="text-xs text-slate-500">Proprietário: <strong className="text-slate-700">{lead.owner_name}</strong></span>
          )}
          {(user?.role === 'dono' || user?.role === 'gerente') && (
            <Dialog open={ownerOpen} onOpenChange={setOwnerOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 border-slate-200 text-slate-600 hover:bg-slate-50" data-testid="change-owner-btn">Trocar</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Trocar Proprietário</DialogTitle></DialogHeader>
                <div className="space-y-3 pt-2">
                  <Label>Novo proprietário</Label>
                  <select
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                    value={newOwnerId}
                    onChange={e => setNewOwnerId(e.target.value)}
                    data-testid="new-owner-select"
                  >
                    <option value="">Selecione...</option>
                    {brokers.filter(b => b.id !== lead.owner_id).map(b => (
                      <option key={b.id} value={b.id}>{b.name} ({b.role})</option>
                    ))}
                  </select>
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleChangeOwner} data-testid="confirm-change-owner">Confirmar</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          {lead.followers && (
            <span className="text-xs text-slate-400">{lead.followers.length} seguindo</span>
          )}
          {user && lead.followers && !lead.followers.includes(user.id) && (
            <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 border-blue-200 text-blue-600 hover:bg-blue-50" onClick={async () => {
              try { await leadsAPI.follow(id); reload(); toast.success('Seguindo este lead!'); } catch(e) { toast.error('Erro'); }
            }} data-testid="follow-btn">Seguir</Button>
          )}
          {user && lead.followers && lead.followers.includes(user.id) && lead.owner_id !== user.id && (
            <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 border-slate-200 text-slate-500 hover:bg-slate-50" onClick={async () => {
              try { await leadsAPI.unfollow(id); reload(); toast.info('Deixou de seguir'); } catch(e) { toast.error('Erro'); }
            }} data-testid="unfollow-btn">Deixar de seguir</Button>
          )}
        </div>

        {/* Progress Bar — CLICKABLE */}
        <div className="flex items-center gap-1 mb-4 p-4 bg-white rounded-xl border border-slate-200">
          {STAGES.map((stage, idx) => {
            const isCurrent = stage === lead.status;
            const isDone = STAGES.indexOf(lead.status) >= idx && lead.status !== 'perdido';
            const isStale4 = (() => {
              const iso = lead.last_interaction_at || lead.created_at;
              if (!iso) return false;
              return (Date.now() - new Date(iso).getTime()) > 4 * 86400000;
            })();
            const barColor = stage === 'perdido'
              ? (lead.status === 'perdido' ? STAGE_COLORS.perdido : 'bg-slate-200')
              : (isDone ? (isStale4 ? 'bg-red-500' : STAGE_COLORS[stage]) : 'bg-slate-200');
            const handleClick = async () => {
              if (isCurrent) return;
              if (stage === 'perdido') { setLossOpen(true); return; }
              if (stage === 'fechado') { setClosingOpen(true); return; }
              const fromIdx = STAGES.indexOf(lead.status);
              const toIdx = STAGES.indexOf(stage);
              if (toIdx > fromIdx) {
                if (toIdx >= STAGES.indexOf('atendimento') && !lead.whatsapp_contacted) { toast.error('Contate via WhatsApp primeiro'); return; }
                if (toIdx >= STAGES.indexOf('visita') && !lead.visit_scheduled) { toast.error('Agende uma visita primeiro'); return; }
                if (toIdx >= STAGES.indexOf('proposta') && !proposalOk) { toast.error('Preencha/confirme a proposta primeiro'); return; }
              }
              try {
                await leadsAPI.update(id, { status: stage });
                await activitiesAPI.create({ lead_id: id, activity_type: 'note', description: `Status alterado de ${STAGE_LABELS[lead.status]} para ${STAGE_LABELS[stage]}` });
                toast.success(`Movido para ${STAGE_LABELS[stage]}!`);
                reload();
              } catch (e) { toast.error('Erro ao mover'); }
            };
            return (
              <button
                key={stage}
                onClick={handleClick}
                disabled={isCurrent}
                className={`flex-1 flex flex-col items-center gap-1.5 ${isCurrent ? 'cursor-default' : 'cursor-pointer hover:opacity-80'} transition-opacity`}
                data-testid={`stage-click-${stage}`}
                title={isCurrent ? 'Etapa atual' : `Clique para mover para ${STAGE_LABELS[stage]}`}
              >
                <div className={`w-full h-2.5 rounded-full transition-all duration-500 ${barColor} ${isCurrent ? 'ring-2 ring-offset-1 ring-slate-400' : ''}`} />
                <span className={`text-[10px] font-medium ${isCurrent ? 'text-slate-900' : isDone ? 'text-slate-700' : 'text-slate-400'}`}>{STAGE_LABELS[stage]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <span className="text-sm text-blue-800 font-medium">Relacionamento: {daysSince} dia(s)</span>
          </div>
          <Badge className={`${STAGE_COLORS[lead.status]?.replace('bg-', 'bg-').replace('500', '100')} text-slate-800 px-3 py-1`}>{STAGE_LABELS[lead.status]}</Badge>
          {currentStageNeedsRevalidation && (
            <div className="px-3 py-2 bg-amber-50 border border-amber-300 rounded-xl flex items-center gap-2" data-testid="revalidation-warning">
              <span className="text-sm text-amber-800 font-semibold">⚠️ Pendente de validação — conclua novamente as ações desta etapa para avançar</span>
            </div>
          )}
        </div>

        {/* Dialogs (hidden triggers — opened via progress bar or Ações box) */}
        {!proposalOk && (
          <Dialog open={proposalOpen} onOpenChange={setProposalOpen}>
            <DialogContent>
              <DialogHeader><DialogTitle>Proposta</DialogTitle></DialogHeader>
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Data da Proposta *</Label><Input type="date" value={proposal.date} onChange={e => setProposal(p => ({ ...p, date: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Pagamento do Ato</Label><Input type="date" value={proposal.payment_date} onChange={e => setProposal(p => ({ ...p, payment_date: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Valor Entrada (R$) *</Label><Input type="number" value={proposal.entry_value} onChange={e => setProposal(p => ({ ...p, entry_value: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Tipo *</Label>
                    <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={proposal.type} onChange={e => setProposal(p => ({ ...p, type: e.target.value }))}>
                      <option value="a_vista">À vista</option><option value="financiado">Financiado</option>
                    </select>
                  </div>
                </div>
                <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" onClick={handleProposal}>Registrar Proposta</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
        {!closingOk && (
          <Dialog open={closingOpen} onOpenChange={setClosingOpen}>
            <DialogContent>
              <DialogHeader><DialogTitle>Fechamento de Venda</DialogTitle></DialogHeader>
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Empreendimento *</Label><Input value={closing.property_name} onChange={e => setClosing(p => ({ ...p, property_name: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Data Assinatura</Label><Input type="date" value={closing.signature_date} onChange={e => setClosing(p => ({ ...p, signature_date: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>VGV (R$) *</Label><Input type="number" value={closing.vgv} onChange={e => setClosing(p => ({ ...p, vgv: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Taxa Comissão (%) *</Label><Input type="number" step="0.1" value={closing.commission_rate} onChange={e => setClosing(p => ({ ...p, commission_rate: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Receber Comissão em</Label><Input type="date" value={closing.commission_receive_date} onChange={e => setClosing(p => ({ ...p, commission_receive_date: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Incorporadora</Label><Input value={closing.developer} onChange={e => setClosing(p => ({ ...p, developer: e.target.value }))} /></div>
                </div>
                <div className="space-y-1"><Label>Região</Label>
                  <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={closing.region} onChange={e => setClosing(p => ({ ...p, region: e.target.value }))}>
                    <option>Zona Sul</option><option>Zona Oeste</option><option>Zona Norte</option><option>Centro</option>
                  </select>
                </div>
                <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white" onClick={handleClosing}>Fechar Venda</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
        <Dialog open={lossOpen} onOpenChange={setLossOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Motivo da Perda</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <Textarea placeholder="Descreva o motivo (opcional)..." value={lossReason} onChange={e => setLossReason(e.target.value)} rows={3} />
              <Button className="w-full bg-red-600 hover:bg-red-700 text-white" onClick={handleLost}>Confirmar Perda</Button>
            </div>
          </DialogContent>
        </Dialog>
        <Dialog open={visitDateOpen} onOpenChange={setVisitDateOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Agendar Visita</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <Label>Data da visita *</Label>
              <Input type="datetime-local" value={visitDateInput} onChange={e => setVisitDateInput(e.target.value)} data-testid="visit-date-input" />
              <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white" onClick={() => {
                if (!visitDateInput) { toast.error('Selecione uma data'); return; }
                handleScheduleVisit(new Date(visitDateInput).toISOString());
              }}>Confirmar</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 3-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Client Data (editable) */}
          <div className="lg:col-span-3">
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader className="pb-2 flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold text-slate-900">Dados do Cliente</CardTitle>
                <button onClick={() => setEditSidebar(v => !v)} className="text-slate-400 hover:text-slate-700" aria-label="Editar" data-testid="toggle-edit-sidebar">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="w-14 h-14"><AvatarFallback className="bg-blue-600 text-white text-lg font-bold">{lead.name?.charAt(0)}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0">
                    {editSidebar ? (
                      <Input value={sidebarDraft.name} onChange={e => setSidebarDraft(p => ({ ...p, name: e.target.value }))} onBlur={() => saveFieldInline('name', sidebarDraft.name)} className="h-8 text-sm" data-testid="edit-name" />
                    ) : (
                      <p className="text-sm font-bold text-slate-900 truncate">{lead.name}</p>
                    )}
                  </div>
                </div>
                {[
                  { field: 'phone', label: 'Telefone', value: lead.phone, type: 'text', mask: 'phone' },
                  { field: 'email', label: 'Email', value: lead.email || '', type: 'email' },
                  { field: 'cpf_cnpj', label: 'CPF/CNPJ', value: lead.cpf_cnpj || '', type: 'text', mask: 'cpf' },
                  { field: 'origin', label: 'Origem', value: lead.origin, type: 'select', options: [['campanha', 'Campanha de Anúncio'], ['carteira', 'Carteira Corretor'], ['whatsapp', 'WhatsApp'], ['site', 'Site'], ['indicacao', 'Indicação'], ['portal', 'Portal']] },
                  { field: 'property_interest', label: 'Imóvel', value: lead.property_interest || '', type: 'text' },
                ].map(item => (
                  <div key={item.label} className="py-2 border-b border-slate-100 last:border-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{item.label}</p>
                    {editSidebar ? (
                      item.type === 'select' ? (
                        <select className="w-full h-8 px-2 rounded border border-slate-200 bg-white text-sm mt-1" value={sidebarDraft[item.field] || ''} onChange={e => { setSidebarDraft(p => ({ ...p, [item.field]: e.target.value })); saveFieldInline(item.field, e.target.value); }} data-testid={`edit-${item.field}`}>
                          {item.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      ) : (
                        <Input
                          type={item.type}
                          value={sidebarDraft[item.field] || ''}
                          onChange={e => {
                            const raw = e.target.value;
                            const v = item.mask === 'cpf' ? maskCPF(raw) : raw;
                            setSidebarDraft(p => ({ ...p, [item.field]: v }));
                          }}
                          onBlur={() => saveFieldInline(item.field, sidebarDraft[item.field])}
                          maxLength={item.mask === 'cpf' ? 14 : undefined}
                          className="h-8 text-sm mt-1"
                          data-testid={`edit-${item.field}`}
                        />
                      )
                    ) : (
                      <p className="text-sm text-slate-800 mt-0.5">{item.label === 'Origem' ? (ORIGIN_NEGOCIO_LABELS[item.value] || item.value) : (item.value || '-')}</p>
                    )}
                  </div>
                ))}
                {/* Observations — scroll-target */}
                <div id="observacoes" className="py-2 border-b border-slate-100">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Observações</p>
                  {editSidebar ? (
                    <Textarea
                      value={sidebarDraft.observations || ''}
                      onChange={e => setSidebarDraft(p => ({ ...p, observations: e.target.value }))}
                      onBlur={() => saveFieldInline('observations', sidebarDraft.observations)}
                      rows={3}
                      className="mt-1 text-sm"
                      data-testid="edit-observations"
                    />
                  ) : (
                    <p className="text-sm text-slate-800 mt-0.5 whitespace-pre-wrap">{lead.observations || '—'}</p>
                  )}
                </div>
                {/* Gamification status */}
                <div className="pt-2 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Progresso</p>
                  {['WhatsApp', 'Visita', 'Proposta', 'Fechamento'].map((step, i) => {
                    const done = [lead.whatsapp_contacted, lead.visit_scheduled, proposalOk, closingOk][i];
                    return (
                      <div key={step} className="flex items-center gap-2">
                        {done ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <Lock className="w-4 h-4 text-slate-300" />}
                        <span className={`text-xs ${done ? 'text-emerald-700 font-medium' : 'text-slate-400'}`}>{step}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Center: Actions */}
          <div className="lg:col-span-5">
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-slate-900">Ações</CardTitle></CardHeader>
              <CardContent>
                {/* Quick-action shortcuts */}
                <div className="flex flex-wrap gap-2 mb-3">
                  <Button onClick={handleWhatsAppClick} size="sm" className="bg-green-600 hover:bg-green-700 text-white gap-1.5 h-8 text-xs" data-testid="whatsapp-action">
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </Button>
                  <Button onClick={() => setVisitDateOpen(true)} size="sm" className="bg-orange-600 hover:bg-orange-700 text-white gap-1.5 h-8 text-xs" data-testid="visit-action">
                    <Calendar className="w-3.5 h-3.5" /> Agendar Visita
                  </Button>
                  {!proposalOk && (
                    <Button onClick={() => setProposalOpen(true)} size="sm" className="bg-purple-600 hover:bg-purple-700 text-white gap-1.5 h-8 text-xs" data-testid="proposal-action">
                      <Send className="w-3.5 h-3.5" /> {lead.proposal_data ? 'Confirmar Proposta' : 'Proposta'}
                    </Button>
                  )}
                  {!closingOk && (
                    <Button onClick={() => setClosingOpen(true)} size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-8 text-xs" data-testid="closing-action">
                      <CheckCircle className="w-3.5 h-3.5" /> {lead.closing_data ? 'Confirmar Fechamento' : 'Fechamento'}
                    </Button>
                  )}
                </div>
                <div className="flex gap-2 mb-3 flex-wrap">
                  {[
                    { val: 'note', label: 'Anotação', icon: FileText },
                    { val: 'call', label: 'Ligar', icon: PhoneCall },
                    { val: 'whatsapp', label: 'Nota WhatsApp', icon: MessageCircle },
                  ].map(a => (
                    <button key={a.val} onClick={() => setActType(a.val)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${actType === a.val ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      <a.icon className="w-3.5 h-3.5" /> {a.label}
                    </button>
                  ))}
                </div>
                <Textarea placeholder="Crie uma nota..." value={newNote} onChange={e => setNewNote(e.target.value)} rows={3} className="mb-2" data-testid="note-input" />
                <Button onClick={addActivity} className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 w-full" data-testid="save-activity-btn">
                  <Plus className="w-4 h-4" /> Salvar Atividade
                </Button>
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card className="border border-slate-200 shadow-sm mt-4" data-testid="attachments-card">
              <CardHeader className="pb-2 flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2"><FileText className="w-3.5 h-3.5" /> Anexos ({documents.length})</CardTitle>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50" data-testid="attach-btn">
                  <Upload className="w-3 h-3" /> Anexar
                  <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" onChange={async (e) => {
                    const f = e.target.files[0]; if (!f) return;
                    try {
                      await documentsAPI.upload(id, 'Outro', f);
                      toast.success('Anexo enviado!');
                      reload();
                    } catch (err) { toast.error(err.response?.data?.detail || 'Erro ao enviar'); }
                    e.target.value = '';
                  }} />
                </label>
              </CardHeader>
              <CardContent>
                {documents.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">Nenhum anexo</p>
                ) : (
                  <div className="space-y-2">
                    {documents.map(d => (
                      <div key={d.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs" data-testid={`attach-${d.id}`}>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 truncate">{d.file_name}</p>
                          <p className="text-[10px] text-slate-400">{d.doc_type} · {Math.round((d.size || 0) / 1024)} KB · {d.uploader_name}</p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button className="p-1.5 hover:bg-blue-50 hover:text-blue-600 rounded" onClick={() => {
                            const token = localStorage.getItem('hauscrm_token');
                            fetch(documentsAPI.downloadUrl(d.id), { headers: { Authorization: `Bearer ${token}` } })
                              .then(r => r.blob()).then(b => { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = d.file_name; a.click(); URL.revokeObjectURL(u); })
                              .catch(() => toast.error('Erro ao baixar'));
                          }} data-testid={`attach-download-${d.id}`} aria-label="Baixar"><Download className="w-3.5 h-3.5" /></button>
                          <button className="p-1.5 text-red-600 hover:bg-red-50 rounded" onClick={async () => {
                            if (!window.confirm('Excluir anexo?')) return;
                            try { await documentsAPI.delete(d.id); toast.success('Excluído'); reload(); } catch (err) { toast.error('Erro'); }
                          }} data-testid={`attach-delete-${d.id}`} aria-label="Excluir"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Timeline */}
          <div className="lg:col-span-4">
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-slate-900">Histórico</CardTitle></CardHeader>
              <CardContent>
                {activities.length === 0 && <p className="text-xs text-slate-400 text-center py-6">Nenhuma atividade</p>}
                <div className="space-y-0">
                  {activities.map((act, idx) => {
                    const Icon = actIcons[act.activity_type] || FileText;
                    return (
                      <div key={act.id || idx} className="flex gap-3 py-3 border-b border-slate-100 last:border-0">
                        <div className="p-2 bg-slate-100 rounded-full h-fit"><Icon className="w-3.5 h-3.5 text-slate-600" /></div>
                        <div>
                          <p className="text-sm text-slate-900">{act.description}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{act.created_at ? new Date(act.created_at).toLocaleString('pt-BR') : ''}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default NegocioDetalhe;
