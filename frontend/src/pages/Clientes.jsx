import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageCircle, Phone, Mail, Plus } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_LEADS = [
  { id: '1', name: 'Maria Santos', phone: '+5511987654321', status: 'novo', budget: 'R$ 500k - 700k', property: 'Apartamento 3 quartos', stage: 'novo-lead', priority: 'high' },
  { id: '2', name: 'Pedro Oliveira', phone: '+5511976543210', status: 'contato', budget: 'R$ 800k - 1M', property: 'Casa com piscina', stage: 'contato', priority: 'medium' },
  { id: '3', name: 'Ana Costa', phone: '+5511965432109', status: 'visita', budget: 'R$ 600k - 800k', property: 'Cobertura', stage: 'visita', priority: 'high' },
  { id: '4', name: 'João Ferreira', phone: '+5511954321098', status: 'proposta', budget: 'R$ 1M - 1.5M', property: 'Casa de luxo', stage: 'proposta', priority: 'high' },
  { id: '5', name: 'Carla Lima', phone: '+5511943210987', status: 'novo', budget: 'R$ 400k - 600k', property: 'Apartamento 2 quartos', stage: 'novo-lead', priority: 'low' },
];

const STAGES = [
  { id: 'novo-lead', title: 'Novo Lead', color: 'bg-blue-500' },
  { id: 'contato', title: 'Em Contato', color: 'bg-amber-500' },
  { id: 'visita', title: 'Visita Agendada', color: 'bg-purple-500' },
  { id: 'proposta', title: 'Proposta Enviada', color: 'bg-emerald-500' },
  { id: 'fechado', title: 'Fechado', color: 'bg-green-600' },
];

const LeadCard = ({ lead, index }) => {
  const priorityColors = {
    high: 'border-red-500',
    medium: 'border-amber-500',
    low: 'border-slate-300'
  };

  return (
    <Draggable draggableId={lead.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`mb-3 transition-all duration-200 ${
            snapshot.isDragging ? 'scale-95 shadow-lg' : ''
          }`}
        >
          <Card className={`border-l-4 ${priorityColors[lead.priority]} shadow-sm hover:shadow-md transition-all duration-200`} data-testid={`lead-card-${lead.id}`}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={`https://i.pravatar.cc/150?u=${lead.id}`} />
                    <AvatarFallback className="bg-emerald-600 text-white text-xs">{lead.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{lead.name}</p>
                    <p className="text-xs text-slate-500">{lead.phone}</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2 mb-3">
                <p className="text-xs text-slate-600">
                  <strong>Interesse:</strong> {lead.property}
                </p>
                <p className="text-xs text-slate-600">
                  <strong>Orçamento:</strong> {lead.budget}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:bg-emerald-50 hover:text-emerald-600" data-testid={`whatsapp-btn-${lead.id}`}>
                  <MessageCircle className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600" data-testid={`phone-btn-${lead.id}`}>
                  <Phone className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:bg-purple-50 hover:text-purple-600" data-testid={`email-btn-${lead.id}`}>
                  <Mail className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </Draggable>
  );
};

const KanbanColumn = ({ stage, leads }) => {
  return (
    <div className="flex-shrink-0 w-80" data-testid={`kanban-column-${stage.id}`}>
      <div className="bg-[#F8FAFC] rounded-lg p-3 h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${stage.color}`} />
            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-500">{stage.title}</h3>
          </div>
          <Badge variant="secondary" className="bg-white text-slate-600 text-xs">{leads.length}</Badge>
        </div>
        
        <Droppable droppableId={stage.id}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`min-h-[200px] ${
                snapshot.isDraggingOver ? 'bg-emerald-50 rounded-lg' : ''
              } transition-colors duration-200`}
            >
              {leads.map((lead, index) => (
                <LeadCard key={lead.id} lead={lead} index={index} />
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    </div>
  );
};

const Clientes = ({ user, onLogout }) => {
  const [leads, setLeads] = useState(MOCK_LEADS);

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const { source, destination, draggableId } = result;

    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const updatedLeads = leads.map(lead => 
      lead.id === draggableId 
        ? { ...lead, stage: destination.droppableId }
        : lead
    );

    setLeads(updatedLeads);
    toast.success('Lead movido com sucesso!');
  };

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-hidden flex flex-col">
        <div className="p-8 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="clientes-title">
                Pipeline de Leads
              </h1>
              <p className="text-sm text-slate-600">Gerencie seus leads no funil de vendas</p>
            </div>
            <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" data-testid="add-lead-button">
              <Plus className="w-4 h-4" />
              Novo Lead
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-x-auto px-8 pb-8 kanban-scrollbar" data-testid="kanban-board">
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="flex gap-4 h-full">
              {STAGES.map(stage => (
                <KanbanColumn
                  key={stage.id}
                  stage={stage}
                  leads={leads.filter(lead => lead.stage === stage.id)}
                />
              ))}
            </div>
          </DragDropContext>
        </div>
      </main>
    </div>
  );
};

export default Clientes;