import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Phone, Clock, Plus } from 'lucide-react';
import { leadsAPI, usersAPI, activitiesAPI } from '@/services/api';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

const STAGES = [
  { id: 'novo-lead', title: 'Lead Novo', dotColor: 'bg-blue-500' },
  { id: 'atendimento', title: 'Em Atendimento', dotColor: 'bg-amber-500' },
  { id: 'visita', title: 'Visita', dotColor: 'bg-orange-500' },
  { id: 'proposta', title: 'Proposta', dotColor: 'bg-purple-500' },
  { id: 'fechado', title: 'Fechado', dotColor: 'bg-emerald-500' },
  { id: 'perdido', title: 'Perdidos', dotColor: 'bg-red-500' },
];

const originColors = {
  'campanha': 'bg-blue-100 text-blue-700',
  'carteira': 'bg-emerald-100 text-emerald-700',
  'whatsapp': 'bg-blue-100 text-blue-700', 'site': 'bg-purple-100 text-purple-700',
  'indicacao': 'bg-green-100 text-green-700', 'portal': 'bg-orange-100 text-orange-700',
};

const ORIGIN_LABELS = {
  'campanha': 'Campanha de Anúncio',
  'carteira': 'Carteira Corretor',
  'whatsapp': 'WhatsApp',
  'site': 'Site',
  'indicacao': 'Indicação',
  'portal': 'Portal',
};

const STAGE_ORDER = ['novo-lead', 'atendimento', 'visita', 'proposta', 'fechado'];

const fireConfetti = () => {
  confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'] });
  setTimeout(() => confetti({ particleCount: 100, spread: 120, origin: { y: 0.5 } }), 300);
};

const isStale = (lead) => {
  const lastInteraction = lead.last_interaction_at || lead.created_at;
  if (!lastInteraction) return false;
  const diff = Date.now() - new Date(lastInteraction).getTime();
  return diff > 4 * 24 * 60 * 60 * 1000; // 4 days
};

const STAGE_INDEX = { 'novo-lead': 0, 'atendimento': 1, 'visita': 2, 'proposta': 3, 'fechado': 4, 'perdido': 5 };

const stageRequirements = (lead, targetStage) => {
  const currentIdx = STAGE_INDEX[lead.status] || 0;
  const targetIdx = STAGE_INDEX[targetStage] || 0;

  // RETROCESSO: sempre livre (backend reseta validações automaticamente)
  if (targetIdx <= currentIdx) return null;

  // Perdido: sempre permitido
  if (targetStage === 'perdido') return null;

  // Backward-compat: se validated flags não existem, derivar de *_data
  const proposalOk = lead.proposal_validated ?? !!lead.proposal_data;
  const closingOk = lead.closing_validated ?? !!lead.closing_data;

  // AVANÇO: exige revalidação de todas as etapas intermediárias
  if (targetIdx >= STAGE_INDEX['atendimento'] && !lead.whatsapp_contacted) return 'Contate o cliente via WhatsApp primeiro (página do Negócio)';
  if (targetIdx >= STAGE_INDEX['visita'] && !lead.visit_scheduled) return 'Agende uma visita primeiro (página do Negócio)';
  if (targetIdx >= STAGE_INDEX['proposta'] && !proposalOk) return 'Preencha/confirme a proposta primeiro (página do Negócio)';
  if (targetIdx >= STAGE_INDEX['fechado'] && !closingOk) return 'Preencha/confirme o fechamento primeiro (página do Negócio)';

  return null;
};

const needsRevalidation = (lead) => {
  if (lead.status === 'atendimento' && !lead.whatsapp_contacted) return true;
  if (lead.status === 'visita' && !lead.visit_scheduled) return true;
  if (lead.status === 'proposta' && !(lead.proposal_validated ?? !!lead.proposal_data)) return true;
  if (lead.status === 'fechado' && !(lead.closing_validated ?? !!lead.closing_data)) return true;
  return false;
};

const LeadCard = ({ lead, index }) => {
  const stale = isStale(lead);
  const revalidate = needsRevalidation(lead);
  const navigate = useNavigate();
  return (
    <Draggable draggableId={lead.id} index={index}>
      {(provided, snapshot) => (
        <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
          className={`mb-3 transition-all duration-300 ${snapshot.isDragging ? 'opacity-80 scale-[0.96] rotate-1' : ''}`}>
          <Card
            onClick={() => navigate(`/negocios/${lead.id}#observacoes`)}
            className={`border shadow-sm hover:shadow-md transition-all bg-white cursor-pointer ${stale ? 'border-red-400 border-2' : 'border-slate-200'}`}
            data-testid={`lead-card-${lead.id}`}
          >
            <CardContent className="p-4">
              {/* Owner name */}
              {lead.owner_name && (
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">{lead.owner_name}</p>
              )}
              <p className="text-sm font-semibold text-slate-900 mb-0.5">{lead.name}</p>
              {lead.property_interest && <p className="text-xs text-blue-600 font-medium mb-2">{lead.property_interest}</p>}
              <div className="flex items-center gap-1.5 text-slate-500 mb-2">
                <Phone className="w-3.5 h-3.5" /><span className="text-xs">{lead.phone}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-[10px] font-bold">
                  {lead.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex items-center gap-1 text-slate-400">
                  <Clock className="w-3 h-3" /><span className="text-[11px]">{lead.created_at ? new Date(lead.created_at).toLocaleDateString('pt-BR') : ''}</span>
                </div>
              </div>
              <div className="flex gap-1 mt-2">
                {lead.whatsapp_contacted && <div className="w-2 h-2 rounded-full bg-green-500" title="WhatsApp contactado" />}
                {lead.visit_scheduled && <div className="w-2 h-2 rounded-full bg-orange-500" title="Visita agendada" />}
                {lead.proposal_data && <div className="w-2 h-2 rounded-full bg-purple-500" title="Proposta enviada" />}
                {lead.closing_data && <div className="w-2 h-2 rounded-full bg-emerald-500" title="Fechado" />}
              </div>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <Badge className={`text-[10px] px-2 py-0.5 font-medium ${originColors[lead.origin] || 'bg-slate-100 text-slate-600'}`}>
                  {ORIGIN_LABELS[lead.origin] || ((lead.origin || '').charAt(0).toUpperCase() + (lead.origin || '').slice(1))}
                </Badge>
                {revalidate && (
                  <Badge className="text-[10px] px-2 py-0.5 font-medium bg-amber-100 text-amber-800 border border-amber-300" data-testid={`pending-validation-${lead.id}`}>
                    ⚠️ Pendente validação
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </Draggable>
  );
};

const Pipeline = ({ user, onLogout }) => {
  const [leads, setLeads] = useState([]);
  const [open, setOpen] = useState(false);
  const [brokers, setBrokers] = useState([]);
  const [form, setForm] = useState({
    name: '', phone: '', email: '', cpf_cnpj: '', property_interest: '',
    origin: 'campanha', assigned_broker_id: '', observations: '',
  });

  useEffect(() => {
    const fetch = async () => {
      try {
        const [lr, ur] = await Promise.all([leadsAPI.getAll(), usersAPI.getAll().catch(() => ({ data: [] }))]);
        setLeads(lr.data);
        setBrokers(ur.data.filter(u => u.role === 'corretor' && u.status === 'ativo'));
      } catch (e) { console.error(e); }
    };
    fetch();
  }, []);

  const STAGE_LABELS_MAP = { 'novo-lead': 'Lead Novo', 'atendimento': 'Em Atendimento', 'visita': 'Visita', 'proposta': 'Proposta', 'fechado': 'Fechado', 'perdido': 'Perdido' };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;
    const { destination, draggableId } = result;
    const lead = leads.find(l => l.id === draggableId);
    if (!lead) return;

    const targetStage = destination.droppableId;
    const fromStage = lead.status;
    if (fromStage === targetStage) return;

    // Validate stage requirements (free movement but with validation)
    const error = stageRequirements(lead, targetStage);
    if (error) {
      toast.error(error);
      return;
    }

    setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, status: targetStage } : l));

    try {
      await leadsAPI.update(draggableId, { status: targetStage });
      const fromLabel = STAGE_LABELS_MAP[fromStage] || fromStage;
      const toLabel = STAGE_LABELS_MAP[targetStage] || targetStage;
      await activitiesAPI.create({ lead_id: draggableId, activity_type: 'note', description: `Status alterado de ${fromLabel} para ${toLabel}` });
      if (targetStage === 'fechado') fireConfetti();
      toast.success(targetStage === 'perdido' ? 'Lead movido para Perdidos' : `Lead movido para ${toLabel}!`);
    } catch (e) { console.error(e); }
  };

  const handleCreateClient = async () => {
    if (!form.name || !form.phone) { toast.error('Nome e telefone são obrigatórios'); return; }
    try {
      const res = await leadsAPI.create({ ...form, status: 'novo-lead', priority: 'medium' });
      setLeads(prev => [...prev, res.data]);
      setForm({ name: '', phone: '', email: '', cpf_cnpj: '', property_interest: '', origin: 'campanha', assigned_broker_id: '', observations: '' });
      setOpen(false);
      toast.success('Cliente criado!');
    } catch (e) { toast.error('Erro ao criar'); }
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in h-full flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="pipeline-title">Pipeline de Vendas</h1>
            <p className="text-sm text-slate-500 mt-0.5">Arraste leads entre etapas. Etapas bloqueadas requerem ações na página do Negócio.</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2 text-white" data-testid="add-client-btn"><Plus className="w-4 h-4" /> Novo Cliente</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Novo Cliente</DialogTitle></DialogHeader>
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Nome do cliente" data-testid="client-name" /></div>
                  <div className="space-y-1"><Label>Telefone *</Label><Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="(11) 99999-9999" data-testid="client-phone" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Email</Label><Input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>CPF</Label><Input value={form.cpf_cnpj} onChange={e => {
                    const d = (e.target.value || '').replace(/\D/g, '').slice(0, 11);
                    let v = d;
                    if (d.length > 3) v = `${d.slice(0,3)}.${d.slice(3)}`;
                    if (d.length > 6) v = `${d.slice(0,3)}.${d.slice(3,6)}.${d.slice(6)}`;
                    if (d.length > 9) v = `${d.slice(0,3)}.${d.slice(3,6)}.${d.slice(6,9)}-${d.slice(9)}`;
                    setForm(p => ({ ...p, cpf_cnpj: v }));
                  }} maxLength={14} placeholder="000.000.000-00" data-testid="input-cpf" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Imóvel</Label><Input value={form.property_interest} onChange={e => setForm(p => ({ ...p, property_interest: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Origem</Label>
                    <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={form.origin} onChange={e => setForm(p => ({ ...p, origin: e.target.value }))}>
                      <option value="campanha">Campanha de Anúncio</option>
                      <option value="carteira">Carteira Corretor</option>
                    </select>
                  </div>
                </div>
                {brokers.length > 0 && (
                  <div className="space-y-1"><Label>Corretor</Label>
                    <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={form.assigned_broker_id} onChange={e => setForm(p => ({ ...p, assigned_broker_id: e.target.value }))}>
                      <option value="">Selecione o corretor</option>
                      {brokers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                )}
                <div className="space-y-1"><Label>Observações</Label><Textarea value={form.observations} onChange={e => setForm(p => ({ ...p, observations: e.target.value }))} rows={2} /></div>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleCreateClient} data-testid="save-client-btn">Salvar</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex-1 overflow-x-auto kanban-scrollbar" data-testid="kanban-board">
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="flex gap-4 h-full min-w-max pb-4">
              {STAGES.map(stage => {
                const stageLeads = leads.filter(l => l.status === stage.id);
                return (
                  <div key={stage.id} className="w-60 sm:w-64 lg:w-72 flex-shrink-0" data-testid={`column-${stage.id}`}>
                    <div className="flex items-center gap-2 mb-3 px-1">
                      <div className={`w-2.5 h-2.5 rounded-full ${stage.dotColor}`} />
                      <span className="text-sm font-semibold text-slate-700">{stage.title}</span>
                      <span className="text-xs font-medium text-slate-400 ml-1">{stageLeads.length}</span>
                    </div>
                    <Droppable droppableId={stage.id}>
                      {(provided, snapshot) => (
                        <div ref={provided.innerRef} {...provided.droppableProps}
                          className={`min-h-[200px] rounded-xl p-2 transition-colors duration-300 ${
                            snapshot.isDraggingOver ? (stage.id === 'perdido' ? 'bg-red-50' : stage.id === 'fechado' ? 'bg-emerald-50' : 'bg-blue-50') : 'bg-slate-50/50'
                          }`}>
                          {stageLeads.map((lead, index) => <LeadCard key={lead.id} lead={lead} index={index} />)}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </div>
                );
              })}
            </div>
          </DragDropContext>
        </div>
      </div>
    </Layout>
  );
};

export default Pipeline;
