import React, { useState } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ChevronDown, ChevronUp, Plus, Phone, MessageCircle, Calendar, FileText, Clock } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_PROCESSOS = [
  {
    id: '1', name: 'Maria Santos', property: 'Apartamento 3 quartos - Jardins', status: 'Em negociação', avatar: 'MS',
    lastContact: '09/01/2025', nextAction: 'Ligar amanhã', activitiesCount: 3,
    activities: [
      { type: 'call', text: 'Primeira ligação de contato', date: '07/01/2025' },
      { type: 'whatsapp', text: 'Enviado detalhes do imóvel', date: '08/01/2025' },
      { type: 'visit', text: 'Visita agendada para 15/01', date: '09/01/2025' },
    ]
  },
  {
    id: '2', name: 'Pedro Oliveira', property: 'Casa com piscina - Alphaville', status: 'Visita agendada', avatar: 'PO',
    lastContact: '08/01/2025', nextAction: 'Visita dia 12/01 às 14h', activitiesCount: 2,
    activities: [
      { type: 'whatsapp', text: 'Contato inicial via WhatsApp', date: '07/01/2025' },
      { type: 'visit', text: 'Visita agendada para 12/01', date: '08/01/2025' },
    ]
  },
  {
    id: '3', name: 'Ana Costa', property: 'Cobertura - Moema', status: 'Proposta enviada', avatar: 'AC',
    lastContact: '10/01/2025', nextAction: 'Aguardar retorno da proposta', activitiesCount: 4,
    activities: [
      { type: 'call', text: 'Ligação de apresentação', date: '05/01/2025' },
      { type: 'visit', text: 'Visita realizada', date: '07/01/2025' },
      { type: 'whatsapp', text: 'Envio de proposta por WhatsApp', date: '09/01/2025' },
      { type: 'note', text: 'Cliente pediu 5% de desconto', date: '10/01/2025' },
    ]
  },
];

const statusColors = {
  'Em negociação': 'bg-amber-100 text-amber-700',
  'Visita agendada': 'bg-purple-100 text-purple-700',
  'Proposta enviada': 'bg-blue-100 text-blue-700',
};

const activityIcons = {
  call: Phone,
  whatsapp: MessageCircle,
  visit: Calendar,
  note: FileText,
};

const Processos = ({ user, onLogout }) => {
  const [expandedId, setExpandedId] = useState(null);
  const [newActivity, setNewActivity] = useState({ type: 'call', description: '' });

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleAddActivity = () => {
    if (!newActivity.description) {
      toast.error('Descreva a atividade');
      return;
    }
    toast.success('Atividade adicionada!');
    setNewActivity({ type: 'call', description: '' });
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="processos-title">Processos</h1>
          <p className="text-sm text-slate-500 mt-0.5">Acompanhe o andamento de cada cliente</p>
        </div>

        <div className="space-y-3">
          {MOCK_PROCESSOS.map((processo) => (
            <Card key={processo.id} className="border border-slate-200 shadow-sm overflow-hidden" data-testid={`processo-${processo.id}`}>
              {/* Header Row (always visible) */}
              <div
                className="flex items-center gap-4 p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                onClick={() => toggleExpand(processo.id)}
              >
                <Avatar className="w-10 h-10 flex-shrink-0">
                  <AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">{processo.avatar}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{processo.name}</p>
                  <p className="text-xs text-slate-500 truncate">{processo.property}</p>
                </div>
                <Badge className={`${statusColors[processo.status]} text-xs px-2 py-0.5 font-medium hidden sm:inline-flex`}>
                  {processo.status}
                </Badge>
                {expandedId === processo.id
                  ? <ChevronUp className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  : <ChevronDown className="w-5 h-5 text-slate-400 flex-shrink-0" />
                }
              </div>

              {/* Expanded Content */}
              {expandedId === processo.id && (
                <div className="border-t border-slate-200 bg-slate-50/50">
                  {/* Info Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4">
                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Último Contato</p>
                      <p className="text-sm font-semibold text-slate-900">{processo.lastContact}</p>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Próxima Ação</p>
                      <p className="text-sm font-semibold text-slate-900">{processo.nextAction}</p>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Atividades</p>
                      <p className="text-sm font-semibold text-slate-900">{processo.activitiesCount} registradas</p>
                    </div>
                  </div>

                  {/* Activities Timeline */}
                  <div className="px-4 pb-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-slate-900">Histórico de Atividades</h4>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" className="bg-blue-600 hover:bg-blue-700 gap-1.5 text-white h-8" data-testid={`add-activity-${processo.id}`}>
                            <Plus className="w-3.5 h-3.5" /> Adicionar
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Nova Atividade</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 pt-2">
                            <div className="space-y-2">
                              <Label>Tipo</Label>
                              <select
                                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                                value={newActivity.type}
                                onChange={(e) => setNewActivity({ ...newActivity, type: e.target.value })}
                              >
                                <option value="call">Ligação</option>
                                <option value="whatsapp">WhatsApp</option>
                                <option value="visit">Visita</option>
                                <option value="note">Observação</option>
                              </select>
                            </div>
                            <div className="space-y-2">
                              <Label>Descrição</Label>
                              <Textarea
                                placeholder="Descreva a atividade..."
                                value={newActivity.description}
                                onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
                                rows={3}
                              />
                            </div>
                            <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleAddActivity}>Salvar</Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>

                    <div className="space-y-2">
                      {processo.activities.map((activity, idx) => {
                        const Icon = activityIcons[activity.type] || FileText;
                        return (
                          <div key={idx} className="flex items-start gap-3 p-3 bg-white rounded-lg border border-slate-200">
                            <div className="p-2 bg-slate-100 rounded-full flex-shrink-0">
                              <Icon className="w-3.5 h-3.5 text-slate-600" strokeWidth={1.8} />
                            </div>
                            <div>
                              <p className="text-sm text-slate-900">{activity.text}</p>
                              <p className="text-xs text-slate-500 mt-0.5">{activity.date}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default Processos;
