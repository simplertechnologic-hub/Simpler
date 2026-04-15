import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Clock, Phone, MessageCircle, FileText, Plus, Calendar } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_PROCESSOS = [
  {
    id: '1',
    client: 'Maria Santos',
    property: 'Apartamento 3 quartos - Jardins',
    status: 'Em negociação',
    lastContact: '2025-01-10',
    nextAction: 'Ligar amanhã',
    activities: [
      { type: 'call', description: 'Primeira ligação de contato', date: '2025-01-08' },
      { type: 'whatsapp', description: 'Enviado detalhes do imóvel', date: '2025-01-09' },
      { type: 'visit', description: 'Visita agendada para 15/01', date: '2025-01-10' },
    ]
  },
  {
    id: '2',
    client: 'Pedro Oliveira',
    property: 'Casa com piscina - Alphaville',
    status: 'Visita agendada',
    lastContact: '2025-01-09',
    nextAction: 'Visita dia 12/01 às 14h',
    activities: [
      { type: 'whatsapp', description: 'Contato inicial', date: '2025-01-07' },
      { type: 'visit', description: 'Visita agendada', date: '2025-01-09' },
    ]
  },
];

const Processos = ({ user, onLogout }) => {
  const [processos, setProcessos] = useState(MOCK_PROCESSOS);
  const [selectedProcess, setSelectedProcess] = useState(null);
  const [newActivity, setNewActivity] = useState({ type: 'call', description: '' });

  const handleAddActivity = () => {
    if (!newActivity.description) {
      toast.error('Digite uma descrição para a atividade');
      return;
    }

    toast.success('Atividade adicionada!');
    setNewActivity({ type: 'call', description: '' });
  };

  const getStatusColor = (status) => {
    const colors = {
      'Em negociação': 'bg-amber-100 text-amber-700 border-amber-200',
      'Visita agendada': 'bg-purple-100 text-purple-700 border-purple-200',
      'Proposta enviada': 'bg-blue-100 text-blue-700 border-blue-200',
      'Fechado': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    };
    return colors[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getActivityIcon = (type) => {
    const icons = {
      call: Phone,
      whatsapp: MessageCircle,
      visit: Calendar,
      note: FileText,
    };
    return icons[type] || FileText;
  };

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="processos-title">
                Processos
              </h1>
              <p className="text-sm text-slate-600">Acompanhe o andamento de cada cliente</p>
            </div>
          </div>

          <div className="space-y-4">
            {processos.map((processo) => (
              <Card key={processo.id} className="border-slate-200 hover:border-slate-300 transition-all duration-200" data-testid={`processo-card-${processo.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={`https://i.pravatar.cc/150?u=${processo.id}`} />
                        <AvatarFallback className="bg-emerald-600 text-white">{processo.client.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg text-slate-900">{processo.client}</CardTitle>
                        <p className="text-sm text-slate-600 mt-1">{processo.property}</p>
                      </div>
                    </div>
                    <Badge className={`${getStatusColor(processo.status)} border`}>{processo.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Último Contato</p>
                      <p className="text-sm text-slate-900">{new Date(processo.lastContact).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Próxima Ação</p>
                      <p className="text-sm text-slate-900">{processo.nextAction}</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Atividades</p>
                      <p className="text-sm text-slate-900">{processo.activities.length} registradas</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium text-slate-900">Histórico de Atividades</h4>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline" className="gap-2" onClick={() => setSelectedProcess(processo)} data-testid={`add-activity-${processo.id}`}>
                            <Plus className="w-4 h-4" />
                            Adicionar
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Nova Atividade</DialogTitle>
                            <DialogDescription>Registre uma nova interação com o cliente</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label>Tipo de Atividade</Label>
                              <select
                                className="w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-sm"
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
                                rows={4}
                              />
                            </div>
                            <Button className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={handleAddActivity}>
                              Salvar Atividade
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                    
                    <div className="space-y-2">
                      {processo.activities.slice(0, 3).map((activity, idx) => {
                        const Icon = getActivityIcon(activity.type);
                        return (
                          <div key={idx} className="flex items-start gap-3 p-3 bg-white rounded-lg border border-slate-200">
                            <div className="p-2 bg-emerald-50 rounded-md">
                              <Icon className="w-4 h-4 text-emerald-600" strokeWidth={1.5} />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm text-slate-900">{activity.description}</p>
                              <p className="text-xs text-slate-500 mt-1">{new Date(activity.date).toLocaleDateString('pt-BR')}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Processos;