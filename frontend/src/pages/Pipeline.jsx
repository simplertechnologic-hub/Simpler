import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Phone, Clock } from 'lucide-react';
import { leadsAPI } from '@/services/api';
import { toast } from 'sonner';

const STAGES = [
  { id: 'novo-lead', title: 'Novo Lead', color: '#3B82F6', dotColor: 'bg-blue-500' },
  { id: 'contato', title: 'Em Contato', color: '#F59E0B', dotColor: 'bg-amber-500' },
  { id: 'visita', title: 'Visita', color: '#F97316', dotColor: 'bg-orange-500' },
  { id: 'proposta', title: 'Proposta', color: '#8B5CF6', dotColor: 'bg-purple-500' },
  { id: 'fechado', title: 'Fechado', color: '#10B981', dotColor: 'bg-emerald-500' },
];

const MOCK_LEADS = [
  { id: '1', name: 'João Pereira', property: 'Residencial Parque das Flores', phone: '(11) 98765-4321', broker: 'Ana', brokerInitials: 'AR', brokerColor: '#3B82F6', time: '10h atrás', origin: 'WhatsApp', stage: 'novo-lead' },
  { id: '2', name: 'Fernanda Costa', property: 'Edifício Aurora', phone: '(11) 91234-5678', broker: 'Pedro', brokerInitials: 'PS', brokerColor: '#10B981', time: '11h atrás', origin: 'Site', stage: 'novo-lead' },
  { id: '3', name: 'André Barbosa', property: '', phone: '(11) 98765-6543', broker: 'Ana', brokerInitials: 'AR', brokerColor: '#3B82F6', time: '9h atrás', origin: 'WhatsApp', stage: 'novo-lead' },
  { id: '4', name: 'Roberto Lima', property: '', phone: '(21) 99876-5432', broker: 'Ana', brokerInitials: 'AR', brokerColor: '#3B82F6', time: '12h atrás', origin: 'Indicação', stage: 'contato' },
  { id: '5', name: 'Patrícia Almeida', property: '', phone: '(11) 97654-3210', broker: 'Maria', brokerInitials: 'MO', brokerColor: '#F59E0B', time: '1d atrás', origin: 'WhatsApp', stage: 'contato' },
  { id: '6', name: 'Marcos Souza', property: 'Condomínio Vista Verde', phone: '(11) 93456-7890', broker: 'Pedro', brokerInitials: 'PS', brokerColor: '#10B981', time: '1d atrás', origin: 'Portal', stage: 'visita' },
  { id: '7', name: 'Luciana Ferreira', property: '', phone: '(21) 98765-1234', broker: 'Ana', brokerInitials: 'AR', brokerColor: '#3B82F6', time: '2d atrás', origin: 'WhatsApp', stage: 'visita' },
  { id: '8', name: 'Ricardo Mendes', property: 'Edifício Aurora', phone: '(11) 92345-6789', broker: 'Maria', brokerInitials: 'MO', brokerColor: '#F59E0B', time: '3d atrás', origin: 'Site', stage: 'proposta' },
  { id: '9', name: 'Juliana Martins', property: '', phone: '(21) 93456-1234', broker: 'Ana', brokerInitials: 'AR', brokerColor: '#3B82F6', time: '4d atrás', origin: 'Portal', stage: 'proposta' },
];

const originColors = {
  'WhatsApp': 'bg-blue-100 text-blue-700',
  'Site': 'bg-purple-100 text-purple-700',
  'Indicação': 'bg-green-100 text-green-700',
  'Portal': 'bg-orange-100 text-orange-700',
};

const LeadCard = ({ lead, index }) => (
  <Draggable draggableId={lead.id} index={index}>
    {(provided, snapshot) => (
      <div
        ref={provided.innerRef}
        {...provided.draggableProps}
        {...provided.dragHandleProps}
        className={`mb-3 ${snapshot.isDragging ? 'opacity-90 scale-[0.98]' : ''}`}
      >
        <Card className="border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 bg-white" data-testid={`lead-card-${lead.id}`}>
          <CardContent className="p-4">
            <p className="text-sm font-semibold text-slate-900 mb-0.5">{lead.name}</p>
            {lead.property && (
              <p className="text-xs text-blue-600 font-medium mb-2 cursor-pointer hover:underline">{lead.property}</p>
            )}
            <div className="flex items-center gap-1.5 text-slate-500 mb-3">
              <Phone className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="text-xs">{lead.phone}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ backgroundColor: lead.brokerColor }}
                >
                  {lead.brokerInitials}
                </div>
                <span className="text-xs text-slate-600">{lead.broker}</span>
              </div>
              <div className="flex items-center gap-1 text-slate-400">
                <Clock className="w-3 h-3" />
                <span className="text-[11px]">{lead.time}</span>
              </div>
            </div>
            <div className="mt-2.5">
              <Badge className={`text-[10px] px-2 py-0.5 font-medium ${originColors[lead.origin] || 'bg-slate-100 text-slate-600'}`}>
                {lead.origin}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    )}
  </Draggable>
);

const Pipeline = ({ user, onLogout }) => {
  const [leads, setLeads] = useState([]);

  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const res = await leadsAPI.getAll();
        // Map API leads to pipeline card format
        const mapped = res.data.map(l => ({
          id: l.id,
          name: l.name,
          property: l.property_interest || '',
          phone: l.phone,
          broker: 'Corretor',
          brokerInitials: l.name.split(' ').map(n => n[0]).join('').slice(0, 2),
          brokerColor: '#3B82F6',
          time: l.created_at ? new Date(l.created_at).toLocaleDateString('pt-BR') : '',
          origin: (l.origin || 'outros').charAt(0).toUpperCase() + (l.origin || 'outros').slice(1),
          stage: l.status || 'novo-lead',
        }));
        setLeads(mapped);
      } catch (e) { console.error('Pipeline fetch error:', e); }
    };
    fetchLeads();
  }, []);

  const handleDragEnd = async (result) => {
    if (!result.destination) return;
    const { destination, draggableId } = result;
    setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, stage: destination.droppableId } : l));
    try {
      await leadsAPI.update(draggableId, { status: destination.droppableId });
      toast.success('Lead movido!');
    } catch (e) { console.error('Update error:', e); }
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in h-full flex flex-col">
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="pipeline-title">Pipeline de Vendas</h1>
          <p className="text-sm text-slate-500 mt-0.5">Gerencie seus leads arrastando entre as etapas</p>
        </div>

        <div className="flex-1 overflow-x-auto kanban-scrollbar" data-testid="kanban-board">
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="flex gap-4 h-full min-w-max pb-4">
              {STAGES.map(stage => {
                const stageLeads = leads.filter(l => l.stage === stage.id);
                return (
                  <div key={stage.id} className="w-72 flex-shrink-0" data-testid={`column-${stage.id}`}>
                    <div className="flex items-center gap-2 mb-3 px-1">
                      <div className={`w-2.5 h-2.5 rounded-full ${stage.dotColor}`} />
                      <span className="text-sm font-semibold text-slate-700">{stage.title}</span>
                      <span className="text-xs font-medium text-slate-400 ml-1">{stageLeads.length}</span>
                    </div>
                    <Droppable droppableId={stage.id}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className={`min-h-[200px] rounded-xl p-2 transition-colors ${snapshot.isDraggingOver ? 'bg-blue-50' : 'bg-slate-50/50'}`}
                        >
                          {stageLeads.map((lead, index) => (
                            <LeadCard key={lead.id} lead={lead} index={index} />
                          ))}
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
