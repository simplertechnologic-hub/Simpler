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
import { ArrowLeft, Phone, Mail, Clock, Plus, FileText, Calendar, MessageCircle, PhoneCall, Send, CheckCircle, XCircle, Lock } from 'lucide-react';
import { leadsAPI, activitiesAPI, salesAPI, usersAPI } from '@/services/api';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

const STAGES = ['novo-lead', 'atendimento', 'visita', 'proposta', 'fechado', 'perdido'];
const STAGE_LABELS = { 'novo-lead': 'Lead Novo', 'atendimento': 'Em Atendimento', 'visita': 'Visita', 'proposta': 'Proposta', 'fechado': 'Fechado', 'perdido': 'Perdido' };
const STAGE_COLORS = { 'novo-lead': 'bg-blue-500', 'atendimento': 'bg-amber-500', 'visita': 'bg-orange-500', 'proposta': 'bg-purple-500', 'fechado': 'bg-emerald-500', 'perdido': 'bg-red-500' };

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
  const [proposal, setProposal] = useState({ date: '', payment_date: '', entry_value: '', type: 'financiado' });
  const [closing, setClosing] = useState({ property_name: '', signature_date: '', vgv: '', commission_rate: '', commission_receive_date: '', region: 'Zona Sul', developer: '' });

  const reload = async () => {
    try {
      const [lr, ar] = await Promise.all([leadsAPI.get(id), activitiesAPI.getByLead(id)]);
      setLead(lr.data);
      setActivities(ar.data);
      // Prefill proposal/closing forms with existing data (for revalidation)
      if (lr.data?.proposal_data) {
        setProposal(prev => ({ ...prev, ...lr.data.proposal_data }));
      }
      if (lr.data?.closing_data) {
        setClosing(prev => ({ ...prev, ...lr.data.closing_data }));
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => { reload(); }, [id]);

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

  // GAMIFICATION: Schedule visit
  const handleScheduleVisit = async () => {
    try {
      const updates = { visit_scheduled: true, visit_date: new Date().toISOString() };
      if (STAGES.indexOf(lead.status) < STAGES.indexOf('visita')) updates.status = 'visita';
      await leadsAPI.update(id, updates);
      await activitiesAPI.create({ lead_id: id, activity_type: 'visit', description: 'Visita agendada (validação da etapa Visita)' });
      toast.success('Visita agendada! Etapa "Visita" validada!');
      reload();
    } catch (e) { toast.error('Erro'); }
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
      await activitiesAPI.create({ lead_id: id, activity_type: 'closing', description: `Venda fechada! VGV: R$ ${parseFloat(closing.vgv).toLocaleString('pt-BR')} — etapa validada` });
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

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1" data-testid="negocio-detail-title">Negócio {lead.name}</h1>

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

        {/* Progress Bar */}
        <div className="flex items-center gap-1 mb-4 p-4 bg-white rounded-xl border border-slate-200">
          {STAGES.filter(s => s !== 'perdido').map((stage, idx) => (
            <div key={stage} className="flex-1 flex flex-col items-center gap-1.5">
              <div className={`w-full h-2.5 rounded-full transition-all duration-500 ${idx <= currentIdx ? STAGE_COLORS[stage] : 'bg-slate-200'}`} />
              <span className={`text-[10px] font-medium ${idx <= currentIdx ? 'text-slate-900' : 'text-slate-400'}`}>{STAGE_LABELS[stage]}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mb-4">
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

        {/* STAGE CHANGE + ACTION BUTTONS */}
        <div className="flex flex-wrap gap-2 mb-6">
          {/* Free stage selector */}
          <div className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200">
            <span className="text-xs font-medium text-slate-500 pl-1">Mover para:</span>
            {STAGES.filter(s => s !== lead.status).map(stage => (
              <Button
                key={stage}
                size="sm"
                variant="outline"
                className={`h-8 text-xs gap-1 ${
                  stage === 'fechado' ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50' :
                  stage === 'perdido' ? 'border-red-300 text-red-700 hover:bg-red-50' :
                  'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
                onClick={async () => {
                  if (stage === 'perdido') { setLossOpen(true); return; }
                  if (stage === 'fechado') { setClosingOpen(true); return; }
                  // Validate stage requirements ONLY for forward moves (STAGES order)
                  const fromIdx = STAGES.indexOf(lead.status);
                  const toIdx = STAGES.indexOf(stage);
                  if (toIdx > fromIdx) {
                    if (toIdx >= STAGES.indexOf('atendimento') && !lead.whatsapp_contacted) { toast.error('Contate via WhatsApp primeiro'); return; }
                    if (toIdx >= STAGES.indexOf('visita') && !lead.visit_scheduled) { toast.error('Agende uma visita primeiro'); return; }
                    if (toIdx >= STAGES.indexOf('proposta') && !proposalOk) { toast.error('Preencha/confirme a proposta primeiro'); return; }
                  }
                  const fromLabel = STAGE_LABELS[lead.status];
                  const toLabel = STAGE_LABELS[stage];
                  try {
                    await leadsAPI.update(id, { status: stage });
                    await activitiesAPI.create({ lead_id: id, activity_type: 'note', description: `Status alterado de ${fromLabel} para ${toLabel}` });
                    toast.success(`Movido para ${toLabel}!`);
                    reload();
                  } catch (e) { toast.error('Erro ao mover'); }
                }}
                data-testid={`move-to-${stage}`}
              >
                <div className={`w-2 h-2 rounded-full ${STAGE_COLORS[stage]}`} />
                {STAGE_LABELS[stage]}
              </Button>
            ))}
          </div>
        </div>

        {/* Quick action buttons (shortcuts, non-blocking) */}
        <div className="flex flex-wrap gap-2 mb-6">
          {!lead.whatsapp_contacted && (
            <Button onClick={handleWhatsAppContact} className="bg-green-600 hover:bg-green-700 text-white gap-2" data-testid="whatsapp-action">
              <MessageCircle className="w-4 h-4" /> Contatar via WhatsApp
            </Button>
          )}
          {!lead.visit_scheduled && (
            <Button onClick={handleScheduleVisit} className="bg-orange-600 hover:bg-orange-700 text-white gap-2" data-testid="visit-action">
              <Calendar className="w-4 h-4" /> Agendar Visita
            </Button>
          )}
          {!proposalOk && (
            <Dialog open={proposalOpen} onOpenChange={setProposalOpen}>
              <DialogTrigger asChild>
                <Button className="bg-purple-600 hover:bg-purple-700 text-white gap-2" data-testid="proposal-action">
                  <Send className="w-4 h-4" /> {lead.proposal_data ? 'Confirmar Proposta' : 'Enviar Proposta'}
                </Button>
              </DialogTrigger>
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
              <DialogTrigger asChild>
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2" data-testid="closing-action">
                  <CheckCircle className="w-4 h-4" /> {lead.closing_data ? 'Confirmar Fechamento' : 'Fechamento'}
                </Button>
              </DialogTrigger>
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
          {lead.status !== 'fechado' && lead.status !== 'perdido' && (
            <Dialog open={lossOpen} onOpenChange={setLossOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 text-red-600 border-red-200 hover:bg-red-50" data-testid="loss-action"><XCircle className="w-4 h-4" /> Marcar como Perdido</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Motivo da Perda</DialogTitle></DialogHeader>
                <div className="space-y-3 pt-2">
                  <Textarea placeholder="Descreva o motivo (opcional)..." value={lossReason} onChange={e => setLossReason(e.target.value)} rows={3} />
                  <Button className="w-full bg-red-600 hover:bg-red-700 text-white" onClick={handleLost}>Confirmar Perda</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* 3-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Client Data */}
          <div className="lg:col-span-3">
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-slate-900">Dados do Cliente</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="w-14 h-14"><AvatarFallback className="bg-blue-600 text-white text-lg font-bold">{lead.name?.charAt(0)}</AvatarFallback></Avatar>
                  <div><p className="text-sm font-bold text-slate-900">{lead.name}</p></div>
                </div>
                {[
                  { label: 'Telefone', value: lead.phone },
                  { label: 'Email', value: lead.email || '-' },
                  { label: 'CPF/CNPJ', value: lead.cpf_cnpj || '-' },
                  { label: 'Origem', value: lead.origin },
                  { label: 'Imóvel', value: lead.property_interest || '-' },
                ].map(item => (
                  <div key={item.label} className="py-2 border-b border-slate-100 last:border-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{item.label}</p>
                    <p className="text-sm text-slate-800 mt-0.5">{item.value}</p>
                  </div>
                ))}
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
                <div className="flex gap-2 mb-3 flex-wrap">
                  {[
                    { val: 'note', label: 'Anotação', icon: FileText },
                    { val: 'call', label: 'Ligar', icon: PhoneCall },
                    { val: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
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
