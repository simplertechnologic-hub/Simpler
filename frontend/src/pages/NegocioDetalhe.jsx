import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ArrowLeft, Phone, Mail, Clock, Plus, FileText, Calendar, MessageCircle, PhoneCall } from 'lucide-react';
import { leadsAPI, activitiesAPI } from '@/services/api';
import { toast } from 'sonner';

const STAGES = ['novo-lead', 'contato', 'visita', 'proposta', 'fechado'];
const STAGE_LABELS = { 'novo-lead': 'Novo Lead', 'contato': 'Em Contato', 'visita': 'Visita', 'proposta': 'Proposta', 'fechado': 'Fechado' };
const STAGE_COLORS = { 'novo-lead': 'bg-blue-500', 'contato': 'bg-amber-500', 'visita': 'bg-orange-500', 'proposta': 'bg-purple-500', 'fechado': 'bg-emerald-500' };

const actIcons = { call: PhoneCall, whatsapp: MessageCircle, visit: Calendar, note: FileText };

const NegocioDetalhe = ({ user, onLogout }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [actType, setActType] = useState('note');

  useEffect(() => {
    const fetch = async () => {
      try {
        const [lr, ar] = await Promise.all([leadsAPI.get(id), activitiesAPI.getByLead(id)]);
        setLead(lr.data);
        setActivities(ar.data);
      } catch (e) { console.error(e); }
    };
    fetch();
  }, [id]);

  const addActivity = async () => {
    if (!newNote.trim()) return;
    try {
      await activitiesAPI.create({ lead_id: id, activity_type: actType, description: newNote });
      const ar = await activitiesAPI.getByLead(id);
      setActivities(ar.data);
      setNewNote('');
      toast.success('Atividade registrada!');
    } catch (e) { toast.error('Erro ao salvar'); }
  };

  if (!lead) return <Layout user={user} onLogout={onLogout}><div className="p-8 text-center text-slate-500">Carregando...</div></Layout>;

  const currentIdx = STAGES.indexOf(lead.status);
  const createdDate = lead.created_at ? new Date(lead.created_at) : new Date();
  const daysSince = Math.floor((Date.now() - createdDate.getTime()) / 86400000);

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/negocios')} className="gap-1.5 text-slate-500 hover:text-slate-900" data-testid="back-btn">
            <ArrowLeft className="w-4 h-4" /> Voltar
          </Button>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1" data-testid="negocio-detail-title">Negócio {lead.name}</h1>

        {/* Progress Bar */}
        <div className="flex items-center gap-1 mb-6 p-4 bg-white rounded-xl border border-slate-200">
          {STAGES.map((stage, idx) => (
            <div key={stage} className="flex-1 flex flex-col items-center gap-1.5">
              <div className={`w-full h-2 rounded-full ${idx <= currentIdx ? STAGE_COLORS[stage] : 'bg-slate-200'} transition-colors`} />
              <span className={`text-[10px] font-medium ${idx <= currentIdx ? 'text-slate-900' : 'text-slate-400'}`}>{STAGE_LABELS[stage]}</span>
            </div>
          ))}
        </div>

        {/* Tempo de relacionamento */}
        <div className="mb-6 p-3 bg-blue-50 rounded-xl border border-blue-200 flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-blue-800 font-medium">Tempo de relacionamento: {daysSince} dia(s)</span>
        </div>

        {/* 3-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Client Data */}
          <div className="lg:col-span-3 space-y-4">
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-slate-900">Dados do Cliente</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="w-14 h-14"><AvatarFallback className="bg-blue-600 text-white text-lg font-bold">{lead.name?.charAt(0)}</AvatarFallback></Avatar>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{lead.name}</p>
                    <Badge className={`text-[9px] mt-1 ${STAGE_COLORS[lead.status]?.replace('bg-', 'bg-').replace('500', '100')} text-slate-700`}>{STAGE_LABELS[lead.status]}</Badge>
                  </div>
                </div>
                {[
                  { label: 'Telefone', value: lead.phone, icon: Phone },
                  { label: 'Email', value: lead.email || '-', icon: Mail },
                  { label: 'CPF/CNPJ', value: lead.cpf_cnpj || '-' },
                  { label: 'Origem', value: lead.origin },
                  { label: 'Imóvel', value: lead.property_interest || '-' },
                ].map(item => (
                  <div key={item.label} className="py-2 border-b border-slate-100 last:border-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{item.label}</p>
                    <p className="text-sm text-slate-800 mt-0.5">{item.value}</p>
                  </div>
                ))}
                {lead.observations && (
                  <div className="py-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Observações</p>
                    <p className="text-sm text-slate-800 mt-0.5">{lead.observations}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Center: Actions & Notes */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-slate-900">Ações</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 mb-3">
                  {[
                    { val: 'note', label: 'Anotação', icon: FileText },
                    { val: 'call', label: 'Ligar', icon: PhoneCall },
                    { val: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
                    { val: 'visit', label: 'Visita', icon: Calendar },
                  ].map(a => (
                    <button key={a.val} onClick={() => setActType(a.val)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${actType === a.val ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      data-testid={`action-${a.val}`}
                    >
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
          <div className="lg:col-span-4 space-y-4">
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-slate-900">Histórico</CardTitle></CardHeader>
              <CardContent>
                {activities.length === 0 && <p className="text-xs text-slate-400 text-center py-6">Nenhuma atividade registrada</p>}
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
