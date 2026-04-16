import React, { useState } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Search, Plus, Filter } from 'lucide-react';

const MOCK_CLIENTS = [
  { id: '1', name: 'João Pereira', phone: '(11) 98765-4321', email: 'joao@email.com', origin: 'WhatsApp', status: 'novo-lead', property: 'Residencial Parque das Flores', broker: 'Ana Rodrigues', created: '2026-04-15' },
  { id: '2', name: 'Fernanda Costa', phone: '(11) 91234-5678', email: 'fernanda@email.com', origin: 'Site', status: 'novo-lead', property: 'Edifício Aurora', broker: 'Pedro Santos', created: '2026-04-14' },
  { id: '3', name: 'Roberto Lima', phone: '(21) 99876-5432', email: 'roberto@email.com', origin: 'Indicação', status: 'contato', property: '', broker: 'Ana Rodrigues', created: '2026-04-13' },
  { id: '4', name: 'Marcos Souza', phone: '(11) 93456-7890', email: 'marcos@email.com', origin: 'Portal', status: 'visita', property: 'Condomínio Vista Verde', broker: 'Pedro Santos', created: '2026-04-12' },
  { id: '5', name: 'Ricardo Mendes', phone: '(11) 92345-6789', email: 'ricardo@email.com', origin: 'Site', status: 'proposta', property: 'Edifício Aurora', broker: 'Maria Oliveira', created: '2026-04-10' },
  { id: '6', name: 'Luciana Ferreira', phone: '(21) 98765-1234', email: 'luciana@email.com', origin: 'WhatsApp', status: 'visita', property: '', broker: 'Ana Rodrigues', created: '2026-04-09' },
];

const statusMap = {
  'novo-lead': { label: 'Novo Lead', color: 'bg-blue-100 text-blue-700' },
  'contato': { label: 'Em Contato', color: 'bg-amber-100 text-amber-700' },
  'visita': { label: 'Visita', color: 'bg-orange-100 text-orange-700' },
  'proposta': { label: 'Proposta', color: 'bg-purple-100 text-purple-700' },
  'fechado': { label: 'Fechado', color: 'bg-emerald-100 text-emerald-700' },
};

const originMap = {
  'WhatsApp': 'bg-blue-100 text-blue-700',
  'Site': 'bg-purple-100 text-purple-700',
  'Indicação': 'bg-green-100 text-green-700',
  'Portal': 'bg-orange-100 text-orange-700',
};

const Clientes = ({ user, onLogout }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOrigin, setFilterOrigin] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const filtered = MOCK_CLIENTS.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone.includes(searchTerm);
    const matchesOrigin = filterOrigin === 'all' || c.origin === filterOrigin;
    const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
    return matchesSearch && matchesOrigin && matchesStatus;
  });

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="clientes-title">Clientes</h1>
            <p className="text-sm text-slate-500 mt-0.5">Lista completa de leads e clientes</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700 gap-2 text-white" data-testid="add-client-btn">
            <Plus className="w-4 h-4" /> Novo Cliente
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar por nome ou telefone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white border-slate-200"
              data-testid="search-clients"
            />
          </div>
          <select
            value={filterOrigin}
            onChange={(e) => setFilterOrigin(e.target.value)}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700"
            data-testid="filter-origin"
          >
            <option value="all">Todas Origens</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Site">Site</option>
            <option value="Indicação">Indicação</option>
            <option value="Portal">Portal</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700"
            data-testid="filter-status"
          >
            <option value="all">Todos Status</option>
            <option value="novo-lead">Novo Lead</option>
            <option value="contato">Em Contato</option>
            <option value="visita">Visita</option>
            <option value="proposta">Proposta</option>
            <option value="fechado">Fechado</option>
          </select>
          {user?.role === 'admin' && (
            <select className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-700" data-testid="filter-broker">
              <option value="all">Todos Corretores</option>
              <option value="Ana Rodrigues">Ana Rodrigues</option>
              <option value="Pedro Santos">Pedro Santos</option>
              <option value="Maria Oliveira">Maria Oliveira</option>
            </select>
          )}
        </div>

        {/* Client List */}
        <Card className="border border-slate-200 shadow-sm">
          <CardContent className="p-0">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Cliente</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Telefone</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Origem</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Status</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Imóvel</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Corretor</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((client) => (
                  <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer" data-testid={`client-row-${client.id}`}>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">{client.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{client.name}</p>
                          <p className="text-xs text-slate-500">{client.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-slate-600">{client.phone}</td>
                    <td className="py-3.5 px-4">
                      <Badge className={`text-[10px] px-2 py-0.5 font-medium ${originMap[client.origin]}`}>{client.origin}</Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge className={`text-[10px] px-2 py-0.5 font-medium ${statusMap[client.status]?.color}`}>{statusMap[client.status]?.label}</Badge>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-blue-600 font-medium">{client.property || '-'}</td>
                    <td className="py-3.5 px-4 text-sm text-slate-600">{client.broker}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Clientes;
